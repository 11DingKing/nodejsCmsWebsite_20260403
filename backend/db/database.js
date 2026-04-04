const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "website.db");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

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
    .prepare("PRAGMA table_info(banners)")
    .all()
    .map((column) => column.name);

  const migrations = [
    {
      name: "position_mode",
      sql: "ALTER TABLE banners ADD COLUMN position_mode TEXT DEFAULT 'preset'",
    },
    {
      name: "preset_position",
      sql: "ALTER TABLE banners ADD COLUMN preset_position TEXT DEFAULT 'center'",
    },
    {
      name: "custom_x",
      sql: "ALTER TABLE banners ADD COLUMN custom_x REAL DEFAULT 50",
    },
    {
      name: "custom_y",
      sql: "ALTER TABLE banners ADD COLUMN custom_y REAL DEFAULT 50",
    },
    {
      name: "text_align",
      sql: "ALTER TABLE banners ADD COLUMN text_align TEXT DEFAULT 'center'",
    },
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
    .prepare("PRAGMA table_info(articles)")
    .all()
    .map((column) => column.name);

  const migrations = [
    {
      name: "cover_image",
      sql: "ALTER TABLE articles ADD COLUMN cover_image TEXT DEFAULT ''",
    },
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
  const hasBannerByTitle = db.prepare(
    "SELECT id FROM banners WHERE title = ? LIMIT 1",
  );

  const bannerSeeds = [
    {
      image:
        "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1600&q=80",
      title: "品牌故事，从这里开始",
      subtitle: "探索设计、技术与内容融合的现代官网体验",
      sort_order: 1,
      enabled: 1,
      position_mode: "preset",
      preset_position: "middle-left",
      custom_x: 50,
      custom_y: 50,
      text_align: "left",
    },
    {
      image:
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80",
      title: "每一篇文章，都是一次沉浸式阅读",
      subtitle: "支持富文本排版与图文组合，聚焦内容表达",
      sort_order: 2,
      enabled: 1,
      position_mode: "preset",
      preset_position: "center",
      custom_x: 50,
      custom_y: 50,
      text_align: "center",
    },
    {
      image:
        "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=1600&q=80",
      title: "后台管理，轻量但强大",
      subtitle: "Banner 与文章统一管理，排序与状态控制更直观",
      sort_order: 3,
      enabled: 1,
      position_mode: "preset",
      preset_position: "bottom-right",
      custom_x: 50,
      custom_y: 50,
      text_align: "right",
    },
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
        item.text_align,
      );
    }
  });

  const insertArticle = db.prepare(`
    INSERT INTO articles (title, cover_image, content, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, datetime('now', '+8 hours'), datetime('now', '+8 hours'))
  `);
  const hasArticleByTitle = db.prepare(
    "SELECT id FROM articles WHERE title = ? LIMIT 1",
  );

  const articleSeeds = [
    {
      title: "从 0 到 1 打造现代官网的设计思路",
      cover_image:
        "https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=1200&q=80",
      sort_order: 1,
      content:
        "<p>一个优秀的官网不只是信息陈列，更是品牌气质的延伸。我们从视觉层次、留白节奏和内容结构出发，让用户在第一屏就理解你的价值。</p><p>通过 Banner、文章卡片和详情页的联动，形成完整的内容消费路径，提升停留时长与转化效率。</p>",
    },
    {
      title: "为什么内容管理要支持富文本与封面图",
      cover_image:
        "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80",
      sort_order: 2,
      content:
        "<p>封面图决定点击率，正文排版决定阅读完成率。支持本地上传封面图可以让运营同学快速发布内容，减少开发介入。</p><p>富文本编辑器则能覆盖大多数图文场景，让内容表达更自由。</p>",
    },
    {
      title: "后台管理体验优化清单",
      cover_image:
        "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80",
      sort_order: 3,
      content:
        "<p>好的后台体验强调“可见、可控、可回退”。列表结构清晰、空状态友好、错误提示准确，是提高效率的关键。</p><p>我们还建议对常用操作提供默认值和即时反馈，减少误操作成本。</p>",
    },
    {
      title: "前后端一体化项目的 Docker 交付实践",
      cover_image:
        "https://picsum.photos/seed/docker-delivery-practice/1200/675",
      sort_order: 4,
      content:
        "<p>统一的 Docker 交付可以显著降低环境差异带来的问题。通过 volume 持久化上传目录和数据库文件，既保证数据安全，也便于迁移。</p><p>配合健康检查与日志策略，就能建立稳定的本地与测试运行环境。</p>",
    },
    {
      title: "Web 性能优化的 10 个实用技巧",
      cover_image: "https://picsum.photos/seed/web-performance/1200/675",
      sort_order: 5,
      content:
        "<p>性能优化是用户体验的关键。从图片压缩、代码分割到缓存策略，每一个细节都能带来显著的性能提升。</p><p>本文将分享 10 个经过验证的性能优化技巧，帮助你打造更快的网站。</p>",
    },
    {
      title: "响应式设计的最佳实践指南",
      cover_image: "https://picsum.photos/seed/responsive-design/1200/675",
      sort_order: 6,
      content:
        "<p>在移动优先的时代，响应式设计已经成为标配。从断点选择到流式布局，每一个决策都会影响用户体验。</p><p>本文将深入探讨响应式设计的最佳实践，帮助你创建适配各种设备的网站。</p>",
    },
    {
      title: "JavaScript 异步编程完全指南",
      cover_image: "https://picsum.photos/seed/js-async/1200/675",
      sort_order: 7,
      content:
        "<p>从回调函数到 Promise，再到 async/await，JavaScript 的异步编程方式不断演进。理解这些概念对于编写高效的前端代码至关重要。</p><p>本文将带你深入理解 JavaScript 异步编程的各种模式和最佳实践。</p>",
    },
    {
      title: "CSS Grid 布局实战教程",
      cover_image: "https://picsum.photos/seed/css-grid/1200/675",
      sort_order: 8,
      content:
        "<p>CSS Grid 是现代网页布局的强大工具。与 Flexbox 配合使用，可以创建几乎任何复杂的布局结构。</p><p>本文将通过实际案例，带你掌握 CSS Grid 的核心概念和高级技巧。</p>",
    },
    {
      title: "Node.js 中间件原理与实现",
      cover_image: "https://picsum.photos/seed/node-middleware/1200/675",
      sort_order: 9,
      content:
        "<p>中间件是 Express.js 的核心概念。理解中间件的工作原理，对于构建可维护的 Node.js 应用至关重要。</p><p>本文将深入探讨中间件的设计模式，并教你如何编写自定义中间件。</p>",
    },
    {
      title: "RESTful API 设计规范详解",
      cover_image: "https://picsum.photos/seed/rest-api/1200/675",
      sort_order: 10,
      content:
        "<p>设计良好的 API 可以大大降低前后端协作成本。RESTful 风格已经成为 API 设计的事实标准。</p><p>本文将详细介绍 RESTful API 的设计原则、命名规范和最佳实践。</p>",
    },
    {
      title: "TypeScript 类型系统深度解析",
      cover_image: "https://picsum.photos/seed/typescript/1200/675",
      sort_order: 11,
      content:
        "<p>TypeScript 的类型系统是其最强大的特性之一。从基础类型到高级类型，掌握类型系统可以让你的代码更加健壮。</p><p>本文将深入解析 TypeScript 的类型系统，包括泛型、条件类型、映射类型等高级概念。</p>",
    },
    {
      title: "React Hooks 最佳实践总结",
      cover_image: "https://picsum.photos/seed/react-hooks/1200/675",
      sort_order: 12,
      content:
        "<p>Hooks 彻底改变了 React 组件的编写方式。从 useState 到 useEffect，再到自定义 Hooks，掌握这些概念是现代 React 开发的必备技能。</p><p>本文将总结 React Hooks 的最佳实践，帮助你写出更优雅的组件代码。</p>",
    },
    {
      title: "Vue 3 Composition API 完全指南",
      cover_image: "https://picsum.photos/seed/vue3/1200/675",
      sort_order: 13,
      content:
        "<p>Vue 3 的 Composition API 提供了更灵活的代码组织方式。与 Options API 相比，Composition API 在逻辑复用和类型推断方面具有明显优势。</p><p>本文将带你全面了解 Composition API 的核心概念和使用技巧。</p>",
    },
    {
      title: "前端工程化实践：从 0 到 1 搭建项目",
      cover_image: "https://picsum.photos/seed/frontend-engineering/1200/675",
      sort_order: 14,
      content:
        "<p>现代前端开发离不开工程化工具。从 Webpack 到 Vite，从 ESLint 到 Prettier，合理的工程化配置可以大大提升开发效率。</p><p>本文将带你从零开始搭建一个完整的前端工程项目，包括构建工具、代码规范、测试框架等。</p>",
    },
    {
      title: "Git 工作流最佳实践",
      cover_image: "https://picsum.photos/seed/git-workflow/1200/675",
      sort_order: 15,
      content:
        "<p>Git 是团队协作的基础工具。选择合适的 Git 工作流可以让团队协作更加顺畅。从 Git Flow 到 GitHub Flow，各有各的适用场景。</p><p>本文将介绍常见的 Git 工作流，并分析它们的优缺点和适用场景。</p>",
    },
  ];

  articleSeeds.forEach((item) => {
    const exists = hasArticleByTitle.get(item.title);
    if (!exists) {
      insertArticle.run(
        item.title,
        item.cover_image,
        item.content,
        item.sort_order,
      );
    }
  });

  // 定向修复历史 mock 图片失效问题，避免老库继续显示破图。
  db.prepare(
    `
      UPDATE articles
      SET cover_image = ?
      WHERE title = ?
    `,
  ).run(
    "https://picsum.photos/seed/docker-delivery-practice/1200/675",
    "前后端一体化项目的 Docker 交付实践",
  );
}

ensureArticleColumns();
seedInitialData();

module.exports = db;
