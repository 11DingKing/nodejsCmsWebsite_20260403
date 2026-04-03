const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'website.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0,
    enabled INTEGER DEFAULT 1,
    position_mode TEXT DEFAULT 'preset',
    preset_position TEXT DEFAULT 'center',
    custom_x REAL DEFAULT 50,
    custom_y REAL DEFAULT 50,
    text_align TEXT DEFAULT 'center',
    created_at TEXT DEFAULT (datetime('now', '+8 hours'))
  )
`);

function ensureBannerColumns() {
  const existingColumns = db
    .prepare('PRAGMA table_info(banners)')
    .all()
    .map((column) => column.name);

  const migrations = [
    {
      name: 'position_mode',
      sql: "ALTER TABLE banners ADD COLUMN position_mode TEXT DEFAULT 'preset'"
    },
    {
      name: 'preset_position',
      sql: "ALTER TABLE banners ADD COLUMN preset_position TEXT DEFAULT 'center'"
    },
    {
      name: 'custom_x',
      sql: 'ALTER TABLE banners ADD COLUMN custom_x REAL DEFAULT 50'
    },
    {
      name: 'custom_y',
      sql: 'ALTER TABLE banners ADD COLUMN custom_y REAL DEFAULT 50'
    },
    {
      name: 'text_align',
      sql: "ALTER TABLE banners ADD COLUMN text_align TEXT DEFAULT 'center'"
    }
  ];

  migrations.forEach((migration) => {
    if (!existingColumns.includes(migration.name)) {
      db.exec(migration.sql);
    }
  });
}

ensureBannerColumns();

db.exec(`
  CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    cover_image TEXT DEFAULT '',
    content TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', '+8 hours')),
    updated_at TEXT DEFAULT (datetime('now', '+8 hours'))
  )
`);

function ensureArticleColumns() {
  const existingColumns = db
    .prepare('PRAGMA table_info(articles)')
    .all()
    .map((column) => column.name);

  const migrations = [
    {
      name: 'cover_image',
      sql: "ALTER TABLE articles ADD COLUMN cover_image TEXT DEFAULT ''"
    }
  ];

  migrations.forEach((migration) => {
    if (!existingColumns.includes(migration.name)) {
      db.exec(migration.sql);
    }
  });
}

function seedInitialData() {
  const insertBanner = db.prepare(`
    INSERT INTO banners (
      image, title, subtitle, sort_order, enabled,
      position_mode, preset_position, custom_x, custom_y, text_align
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const hasBannerByTitle = db.prepare('SELECT id FROM banners WHERE title = ? LIMIT 1');

  const bannerSeeds = [
    {
      image: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1600&q=80',
      title: '品牌故事，从这里开始',
      subtitle: '探索设计、技术与内容融合的现代官网体验',
      sort_order: 1,
      enabled: 1,
      position_mode: 'preset',
      preset_position: 'middle-left',
      custom_x: 50,
      custom_y: 50,
      text_align: 'left'
    },
    {
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80',
      title: '每一篇文章，都是一次沉浸式阅读',
      subtitle: '支持富文本排版与图文组合，聚焦内容表达',
      sort_order: 2,
      enabled: 1,
      position_mode: 'preset',
      preset_position: 'center',
      custom_x: 50,
      custom_y: 50,
      text_align: 'center'
    },
    {
      image: 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=1600&q=80',
      title: '后台管理，轻量但强大',
      subtitle: 'Banner 与文章统一管理，排序与状态控制更直观',
      sort_order: 3,
      enabled: 1,
      position_mode: 'preset',
      preset_position: 'bottom-right',
      custom_x: 50,
      custom_y: 50,
      text_align: 'right'
    }
  ];

  bannerSeeds.forEach((item) => {
    const exists = hasBannerByTitle.get(item.title);
    if (!exists) {
      insertBanner.run(
        item.image,
        item.title,
        item.subtitle,
        item.sort_order,
        item.enabled,
        item.position_mode,
        item.preset_position,
        item.custom_x,
        item.custom_y,
        item.text_align
      );
    }
  });

  const insertArticle = db.prepare(`
    INSERT INTO articles (title, cover_image, content, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, datetime('now', '+8 hours'), datetime('now', '+8 hours'))
  `);
  const hasArticleByTitle = db.prepare('SELECT id FROM articles WHERE title = ? LIMIT 1');

  const articleSeeds = [
    {
      title: '从 0 到 1 打造现代官网的设计思路',
      cover_image: 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=1200&q=80',
      sort_order: 1,
      content:
        '<p>一个优秀的官网不只是信息陈列，更是品牌气质的延伸。我们从视觉层次、留白节奏和内容结构出发，让用户在第一屏就理解你的价值。</p><p>通过 Banner、文章卡片和详情页的联动，形成完整的内容消费路径，提升停留时长与转化效率。</p>'
    },
    {
      title: '为什么内容管理要支持富文本与封面图',
      cover_image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
      sort_order: 2,
      content:
        '<p>封面图决定点击率，正文排版决定阅读完成率。支持本地上传封面图可以让运营同学快速发布内容，减少开发介入。</p><p>富文本编辑器则能覆盖大多数图文场景，让内容表达更自由。</p>'
    },
    {
      title: '后台管理体验优化清单',
      cover_image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
      sort_order: 3,
      content:
        '<p>好的后台体验强调“可见、可控、可回退”。列表结构清晰、空状态友好、错误提示准确，是提高效率的关键。</p><p>我们还建议对常用操作提供默认值和即时反馈，减少误操作成本。</p>'
    },
    {
      title: '前后端一体化项目的 Docker 交付实践',
      cover_image: 'https://picsum.photos/seed/docker-delivery-practice/1200/675',
      sort_order: 4,
      content:
        '<p>统一的 Docker 交付可以显著降低环境差异带来的问题。通过 volume 持久化上传目录和数据库文件，既保证数据安全，也便于迁移。</p><p>配合健康检查与日志策略，就能建立稳定的本地与测试运行环境。</p>'
    }
  ];

  articleSeeds.forEach((item) => {
    const exists = hasArticleByTitle.get(item.title);
    if (!exists) {
      insertArticle.run(item.title, item.cover_image, item.content, item.sort_order);
    }
  });

  // 定向修复历史 mock 图片失效问题，避免老库继续显示破图。
  db.prepare(
    `
      UPDATE articles
      SET cover_image = ?
      WHERE title = ?
    `
  ).run(
    'https://picsum.photos/seed/docker-delivery-practice/1200/675',
    '前后端一体化项目的 Docker 交付实践'
  );
}

ensureArticleColumns();
seedInitialData();

module.exports = db;
