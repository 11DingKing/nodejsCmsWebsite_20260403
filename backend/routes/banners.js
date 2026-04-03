const express = require('express');
const router = express.Router();
const db = require('../db/database');
const logger = require('../utils/logger');
const { requireApiAuth } = require('../middleware/auth');

const POSITION_MODES = ['preset', 'custom'];
const PRESET_POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right'
];
const TEXT_ALIGNS = ['left', 'center', 'right'];

function parseEnabled(value) {
  if (value === true || value === 1 || value === '1') return 1;
  if (value === false || value === 0 || value === '0') return 0;
  return null;
}

function clampNumber(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(value, min), max);
}

function isValidImageUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();

  if (!trimmed) return false;

  const localUploadPattern = /^\/uploads\/[A-Za-z0-9._~/%-]+$/;
  const remotePattern = /^https?:\/\/[^\s"'<>]+$/i;

  return localUploadPattern.test(trimmed) || remotePattern.test(trimmed);
}

function sanitizeBannerInput(input, defaults = {}) {
  const errors = [];

  const imageRaw = input.image !== undefined ? input.image : defaults.image;
  if (typeof imageRaw !== 'string' || !imageRaw.trim()) {
    errors.push('图片为必填项');
  }
  const image = typeof imageRaw === 'string' ? imageRaw.trim() : '';
  if (image && !isValidImageUrl(image)) {
    errors.push('图片地址不合法，仅支持 /uploads/... 或 http(s) 地址');
  }

  const titleRaw = input.title !== undefined ? input.title : defaults.title;
  if (typeof titleRaw !== 'string' || !titleRaw.trim()) {
    errors.push('标题为必填项');
  }
  const title = typeof titleRaw === 'string' ? titleRaw.trim() : '';

  const subtitleRaw = input.subtitle !== undefined ? input.subtitle : defaults.subtitle;
  const subtitle = typeof subtitleRaw === 'string' ? subtitleRaw.trim() : '';

  const sortRaw = input.sort_order !== undefined ? input.sort_order : defaults.sort_order;
  const sortParsed = Number(sortRaw !== undefined ? sortRaw : 0);
  if (!Number.isInteger(sortParsed)) {
    errors.push('排序值必须是整数');
  }
  const sort_order = Number.isInteger(sortParsed) ? sortParsed : 0;

  const enabledRaw = input.enabled !== undefined ? input.enabled : defaults.enabled;
  const enabled = parseEnabled(enabledRaw !== undefined ? enabledRaw : 1);
  if (enabled === null) {
    errors.push('启用状态必须是 0 或 1');
  }

  const modeRaw = input.position_mode !== undefined ? input.position_mode : defaults.position_mode;
  const position_mode = typeof modeRaw === 'string' ? modeRaw : 'preset';
  if (!POSITION_MODES.includes(position_mode)) {
    errors.push('位置模式必须是 preset 或 custom');
  }

  const textAlignRaw = input.text_align !== undefined ? input.text_align : defaults.text_align;
  const text_align = typeof textAlignRaw === 'string' ? textAlignRaw : 'center';
  if (!TEXT_ALIGNS.includes(text_align)) {
    errors.push('文本对齐方式必须是 left、center 或 right');
  }

  const presetRaw = input.preset_position !== undefined ? input.preset_position : defaults.preset_position;
  const preset_position = typeof presetRaw === 'string' ? presetRaw : 'center';
  if (position_mode === 'preset' && !PRESET_POSITIONS.includes(preset_position)) {
    errors.push('预设位置不合法');
  }

  const customXRaw = input.custom_x !== undefined ? input.custom_x : defaults.custom_x;
  const customXParsed = Number(customXRaw !== undefined ? customXRaw : 50);
  if (position_mode === 'custom') {
    if (!Number.isFinite(customXParsed)) {
      errors.push('X 坐标必须是数字');
    } else if (customXParsed < 0 || customXParsed > 100) {
      errors.push('X 坐标必须在 0-100 之间');
    }
  }
  const custom_x = clampNumber(customXParsed, 0, 100, 50);

  const customYRaw = input.custom_y !== undefined ? input.custom_y : defaults.custom_y;
  const customYParsed = Number(customYRaw !== undefined ? customYRaw : 50);
  if (position_mode === 'custom') {
    if (!Number.isFinite(customYParsed)) {
      errors.push('Y 坐标必须是数字');
    } else if (customYParsed < 0 || customYParsed > 100) {
      errors.push('Y 坐标必须在 0-100 之间');
    }
  }
  const custom_y = clampNumber(customYParsed, 0, 100, 50);

  return {
    errors,
    data: {
      image,
      title,
      subtitle,
      sort_order,
      enabled: enabled === null ? 1 : enabled,
      position_mode,
      preset_position: PRESET_POSITIONS.includes(preset_position) ? preset_position : 'center',
      custom_x,
      custom_y,
      text_align
    }
  };
}

router.get('/', (req, res) => {
  try {
    const banners = db.prepare('SELECT * FROM banners ORDER BY sort_order ASC, id DESC').all();
    res.json({ success: true, data: banners });
  } catch (err) {
    logger.error('获取 Banner 列表失败:', err.message);
    res.status(500).json({ success: false, message: '获取数据失败' });
  }
});

router.get('/enabled', (req, res) => {
  try {
    const banners = db.prepare('SELECT * FROM banners WHERE enabled = 1 ORDER BY sort_order ASC, id DESC').all();
    res.json({ success: true, data: banners });
  } catch (err) {
    logger.error('获取已启用 Banner 失败:', err.message);
    res.status(500).json({ success: false, message: '获取数据失败' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const banner = db.prepare('SELECT * FROM banners WHERE id = ?').get(req.params.id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Banner 不存在' });
    }
    res.json({ success: true, data: banner });
  } catch (err) {
    logger.error('获取 Banner 详情失败:', err.message);
    res.status(500).json({ success: false, message: '获取数据失败' });
  }
});

router.post('/', requireApiAuth, (req, res) => {
  try {
    const { errors, data } = sanitizeBannerInput(req.body);

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors[0] });
    }

    const stmt = db.prepare(`
      INSERT INTO banners (
        image, title, subtitle, sort_order, enabled,
        position_mode, preset_position, custom_x, custom_y, text_align
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.image,
      data.title,
      data.subtitle,
      data.sort_order,
      data.enabled,
      data.position_mode,
      data.preset_position,
      data.custom_x,
      data.custom_y,
      data.text_align
    );

    logger.info('创建 Banner 成功, ID:', result.lastInsertRowid);
    res.json({ success: true, data: { id: result.lastInsertRowid }, message: '创建成功' });
  } catch (err) {
    logger.error('创建 Banner 失败:', err.message);
    res.status(500).json({ success: false, message: '创建失败' });
  }
});

router.put('/:id', requireApiAuth, (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Banner 不存在' });
    }

    const { errors, data } = sanitizeBannerInput(req.body, existing);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors[0] });
    }

    const stmt = db.prepare(`
      UPDATE banners
      SET
        image = ?,
        title = ?,
        subtitle = ?,
        sort_order = ?,
        enabled = ?,
        position_mode = ?,
        preset_position = ?,
        custom_x = ?,
        custom_y = ?,
        text_align = ?
      WHERE id = ?
    `);

    stmt.run(
      data.image,
      data.title,
      data.subtitle,
      data.sort_order,
      data.enabled,
      data.position_mode,
      data.preset_position,
      data.custom_x,
      data.custom_y,
      data.text_align,
      id
    );

    logger.info('更新 Banner 成功, ID:', id);
    res.json({ success: true, message: '更新成功' });
  } catch (err) {
    logger.error('更新 Banner 失败:', err.message);
    res.status(500).json({ success: false, message: '更新失败' });
  }
});

router.delete('/:id', requireApiAuth, (req, res) => {
  try {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Banner 不存在' });
    }

    db.prepare('DELETE FROM banners WHERE id = ?').run(id);
    logger.info('删除 Banner 成功, ID:', id);
    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    logger.error('删除 Banner 失败:', err.message);
    res.status(500).json({ success: false, message: '删除失败' });
  }
});

module.exports = router;
