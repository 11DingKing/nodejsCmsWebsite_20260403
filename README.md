# 企业官网系统

基于 Node.js + Express + SQLite 的前后端一体官网系统，支持 Banner 管理和文章管理。

## 1. 如何启动

```bash
cp .env.example .env
docker compose up --build -d
```

启动完成后访问：http://localhost:8081

## 2. 使用说明

### 前台功能
- **首页**：展示 Banner 轮播图和文章列表
- **文章详情**：点击文章卡片查看完整内容

### 后台功能
- **后台登录鉴权**：基于 JWT 的管理员登录，未登录无法访问管理页和写接口
- **Banner 管理**：新增/编辑/删除 Banner，支持图片上传、大小标题、排序、启用控制
- **Banner 标题位置配置**：支持“预设方位（9宫格）+ 自定义坐标（X%、Y%）”双模式，并支持左/中/右文本对齐
- **文章管理**：新增/编辑/删除文章，支持富文本编辑、图片插入、排序

## 3. 服务列表及 API 说明

| 服务 | URL | 说明 |
|------|-----|------|
| 前台首页 | http://localhost:8081 | 用户访问入口 |
| 管理后台 | http://localhost:8081/admin | 后台管理入口 |
| 健康检查 | http://localhost:8081/health | 服务状态检测 |

### API 端点

**Banner API**
| 方法 | 端点 | 说明 |
|------|------|------|
| GET | /api/banners | 获取所有 Banner |
| GET | /api/banners/enabled | 获取已启用 Banner |
| GET | /api/banners/:id | 获取单个 Banner |
| POST | /api/banners | 创建 Banner（需管理员登录） |
| PUT | /api/banners/:id | 更新 Banner（需管理员登录） |
| DELETE | /api/banners/:id | 删除 Banner（需管理员登录） |

Banner 位置字段说明：
- `position_mode`: 位置模式，`preset`（预设方位）或 `custom`（自定义坐标）
- `preset_position`: 预设方位（9宫格）
  - `top-left`, `top-center`, `top-right`
  - `middle-left`, `center`, `middle-right`
  - `bottom-left`, `bottom-center`, `bottom-right`
- `custom_x`: 自定义 X 坐标（0-100，单位 %）
- `custom_y`: 自定义 Y 坐标（0-100，单位 %）
- `text_align`: 文本对齐方式，`left` / `center` / `right`

示例（预设方位）：
```json
{
  "image": "/uploads/banner-1.jpg",
  "title": "品牌活动",
  "subtitle": "春季新品发布",
  "sort_order": 1,
  "enabled": 1,
  "position_mode": "preset",
  "preset_position": "top-right",
  "custom_x": 50,
  "custom_y": 50,
  "text_align": "right"
}
```

示例（自定义坐标）：
```json
{
  "image": "/uploads/banner-2.jpg",
  "title": "门店促销",
  "subtitle": "限时优惠进行中",
  "sort_order": 2,
  "enabled": 1,
  "position_mode": "custom",
  "preset_position": "center",
  "custom_x": 22,
  "custom_y": 78,
  "text_align": "left"
}
```

**文章 API**
| 方法 | 端点 | 说明 |
|------|------|------|
| GET | /api/articles | 获取所有文章 |
| GET | /api/articles/:id | 获取单篇文章 |
| POST | /api/articles | 创建文章（需管理员登录） |
| PUT | /api/articles/:id | 更新文章（需管理员登录） |
| DELETE | /api/articles/:id | 删除文章（需管理员登录） |

**上传 API**
| 方法 | 端点 | 说明 |
|------|------|------|
| POST | /api/upload | 上传图片（需管理员登录，支持 jpg/png/gif/webp，最大 10MB） |

**后台鉴权 API**
| 方法 | 端点 | 说明 |
|------|------|------|
| POST | /api/admin/login | 管理员登录，返回 JWT 并写入 HttpOnly Cookie |
| POST | /api/admin/logout | 退出登录 |
| GET | /api/admin/me | 获取当前登录管理员信息 |

## 4. 测试账号

- 默认管理员账号：`admin`
- 默认管理员密码：`admin123456`
- 管理后台登录地址：`/admin/login.html`
- 必填环境变量：`ADMIN_JWT_SECRET`（至少 24 位随机字符串）
- 可选环境变量：`ADMIN_USERNAME`、`ADMIN_PASSWORD`

## 5. 题目内容

纯 JS 写一个前后端一体的官网项目，前端暂时要求只有一个首页，banner 图展示 + 文章列表，点击去看详情；后端就写一个 banner 管理的增删改查，支持上传图片，特定位置的大标题小标题，支持启用展示哪几张 banner 图，另外就是文章管理的增删改查。

加一个简单管理页（/admin）

Banner 和文章都支持定义排序，越小越排前面

文章内容支持富文本，内可插入图片

## 6. 项目结构

```
├── backend/
│   ├── server.js           # Express 主入口
│   ├── package.json         # 依赖配置
│   ├── Dockerfile           # Docker 镜像构建
│   ├── routes/
│   │   ├── banners.js       # Banner API 路由
│   │   ├── articles.js      # 文章 API 路由
│   │   └── upload.js        # 文件上传路由
│   ├── db/
│   │   └── database.js      # SQLite 数据库初始化
│   ├── utils/
│   │   └── logger.js        # 统一日志工具
│   ├── public/
│   │   ├── index.html       # 前台首页
│   │   ├── article.html     # 文章详情页
│   │   ├── admin/           # 管理后台页面
│   │   ├── css/             # 样式文件
│   │   └── js/              # JavaScript 文件
│   ├── uploads/             # 上传文件存储
│   └── data/                # SQLite 数据库存储
├── docker-compose.yml       # Docker Compose 配置
└── README.md
```

## 7. API 模拟与切换指南

本项目使用真实数据库（SQLite）存储数据，无需模拟数据。

### 数据持久化
- **数据库**：Docker Volume `sqlite_data`（容器内路径 `/app/data`）
- **上传文件**：存储在 `backend/uploads/`

### 数据迁移
如需备份数据，只需复制以下目录：
```bash
cp -r backend/uploads ./backup-uploads
docker run --rm -v label-03277_sqlite_data:/from -v "$PWD":/to alpine \
  sh -c "cp -r /from /to/backup-sqlite-data"
```

### 重置数据
删除数据目录后重启服务即可重置：
```bash
rm -rf backend/uploads
docker volume rm label-03277_sqlite_data
docker compose up --build -d
```
