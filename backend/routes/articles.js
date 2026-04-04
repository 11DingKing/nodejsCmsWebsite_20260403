const express = require('express');
const router = express.Router();
const sanitizeHtml = require('sanitize-html');
const db = require('../db/database');
const logger = require('../utils/logger');
const { requireApiAuth } = require('../middleware/auth');

function isSafeImageUrl(url) {
  if (!url) return true;
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^\/uploads\/[A-Za-z0-9._~/%-]+$/.test(trimmed) || /^https?:\/\/[^\s"'<>]+$/i.test(trimmed);
}

function parseSortOrder(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  if (!Number.isInteger(num)) return null;
  return num;
}

function sanitizeArticleHtml(input) {
  if (typeof input !== 'string') {
    return '';
  }

  return sanitizeHtml(input, {
    allowedTags: [
      'h1',
      'h2',
      'h3',
      'h4',
      'p',
      'br',
      'blockquote',
      'ul',
      'ol',
      'li',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'a',
      'img',
      'pre',
      'code',
      'span'
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'title'],
      '*': ['class']
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https']
    },
    allowProtocolRelative: false
  }).trim();
}

function getBeijingTime() {
  const now = new Date();
  const offset = 8 * 60 * 60 * 1000;
  const beijingTime = new Date(now.getTime() + offset);
  return beijingTime.toISOString().replace('T', ' ').slice(0, 19);
}

router.get('/', (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const offset = (page - 1) * pageSize;

    const countStmt = db.prepare('SELECT COUNT(*) as total FROM articles');
    const countResult = countStmt.get();
    const total = countResult.total;

    const articles = db
      .prepare(
        'SELECT id, title, cover_image, content, sort_order, created_at, updated_at FROM articles ORDER BY sort_order ASC, id DESC LIMIT ? OFFSET ?'
      )
      .all(pageSize, offset);

    const totalPages = Math.ceil(total / pageSize);
    const hasMore = page < totalPages;

    res.json({
      success: true,
      data: {
        articles,
        pagination: {
          page,
          pageSize,
          total,
          totalPages,
          hasMore
        }
      }
    });
  } catch (err) {
    logger.error('获取文章列表失败:', err.message);
    res.status(500).json({ success: false, message: '获取数据失败' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const article = db.prepare('SELECT * FROM articles WHERE id = ?').get(req.params.id);
    if (!article) {
      return res.status(404).json({ success: false, message: '文章不存在' });
    }
    res.json({ success: true, data: article });
  } catch (err) {
    logger.error('获取文章详情失败:', err.message);
    res.status(500).json({ success: false, message: '获取数据失败' });
  }
});

router.post('/', requireApiAuth, (req, res) => {
  try {
    const { title, content, cover_image, sort_order } = req.body;
    const safeContent = sanitizeArticleHtml(content);
    
    if (!title || !safeContent) {
      return res.status(400).json({ success: false, message: '标题和内容为必填项' });
    }

    const parsedSortOrder = parseSortOrder(sort_order, 0);
    if (parsedSortOrder === null) {
      return res.status(400).json({ success: false, message: '排序值必须是整数' });
    }

    if (!isSafeImageUrl(cover_image)) {
      return res.status(400).json({ success: false, message: '封面图地址无效' });
    }

    const now = getBeijingTime();
    const stmt = db.prepare(`
      INSERT INTO articles (title, cover_image, content, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(title, (cover_image || '').trim(), safeContent, parsedSortOrder, now, now);
    
    logger.info('创建文章成功, ID:', result.lastInsertRowid);
    res.json({ success: true, data: { id: result.lastInsertRowid }, message: '创建成功' });
  } catch (err) {
    logger.error('创建文章失败:', err.message);
    res.status(500).json({ success: false, message: '创建失败' });
  }
});

router.put('/:id', requireApiAuth, (req, res) => {
  try {
    const { title, content, cover_image, sort_order } = req.body;
    const id = req.params.id;

    const existing = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: '文章不存在' });
    }

    const parsedSortOrder = parseSortOrder(sort_order, existing.sort_order);
    if (parsedSortOrder === null) {
      return res.status(400).json({ success: false, message: '排序值必须是整数' });
    }

    if (!isSafeImageUrl(cover_image)) {
      return res.status(400).json({ success: false, message: '封面图地址无效' });
    }

    const safeContent = sanitizeArticleHtml(content);
    if (content !== undefined && !safeContent) {
      return res.status(400).json({ success: false, message: '文章内容不能为空' });
    }

    const now = getBeijingTime();
    const stmt = db.prepare(`
      UPDATE articles 
      SET title = ?, content = ?, cover_image = ?, sort_order = ?, updated_at = ?
      WHERE id = ?
    `);
    stmt.run(
      title || existing.title,
      content !== undefined ? safeContent : existing.content,
      cover_image !== undefined ? String(cover_image).trim() : existing.cover_image,
      parsedSortOrder,
      now,
      id
    );
    
    logger.info('更新文章成功, ID:', id);
    res.json({ success: true, message: '更新成功' });
  } catch (err) {
    logger.error('更新文章失败:', err.message);
    res.status(500).json({ success: false, message: '更新失败' });
  }
});

router.delete('/:id', requireApiAuth, (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: '文章不存在' });
    }

    db.prepare('DELETE FROM articles WHERE id = ?').run(id);
    logger.info('删除文章成功, ID:', id);
    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    logger.error('删除文章失败:', err.message);
    res.status(500).json({ success: false, message: '删除失败' });
  }
});

module.exports = router;
