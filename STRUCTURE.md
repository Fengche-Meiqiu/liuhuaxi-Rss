# 项目结构说明

本文档详细介绍流花溪 RSS 阅读器的项目结构，帮助你了解每个文件和文件夹的作用。

---

## 一、整体目录结构

```
rss-reader/
├── src/                      # 源代码目录
│   ├── app.js                # 主程序入口
│   ├── database.js           # 数据库操作
│   ├── rss.js               # RSS抓取服务
│   ├── translate.js          # 翻译服务
│   ├── routes/               # API路由
│   │   ├── auth.js          # 用户认证接口
│   │   ├── feeds.js         # 订阅管理接口
│   │   └── articles.js      # 文章接口
│   └── public/               # 前端静态文件
│       ├── index.html        # 主页面
│       ├── css/             # 样式文件
│       │   └── style.css
│       └── js/              # 前端脚本
│           ├── app.js       # 主逻辑
│           └── api.js       # API调用
├── data/                     # 数据目录（SQLite数据库）
├── docker/                   # Docker相关文件
│   └── Dockerfile
├── docker-compose.yml        # Docker编排配置
├── package.json             # 项目依赖
├── .env.example             # 环境变量示例
├── README.md                # 项目说明
├── SPEC.md                  # 需求规格
├── TEST.md                  # 测试文档
├── DEPLOY.md                # 部署指南
└── REQUIREMENTS.md          # 项目要求
```

---

## 二、核心文件说明

### 2.1 后端核心文件

| 文件 | 说明 |
|------|------|
| `src/app.js` | Express 服务器主文件，定义所有 API 路由 |
| `src/database.js` | SQLite 数据库操作，包括建表、增删改查 |
| `src/rss.js` | RSS 抓取逻辑，使用 rss-parser 库解析 |
| `src/translate.js` | 翻译服务，调用 Google Translate API |

### 2.2 API 路由文件

| 文件 | 说明 | 包含接口 |
|------|------|---------|
| `src/routes/auth.js` | 用户认证 | 注册、登录 |
| `src/routes/feeds.js` | 订阅管理 | 获取列表、添加、删除、OPML导入 |
| `src/routes/articles.js` | 文章管理 | 获取列表、获取详情、翻译 |

### 2.3 前端文件

| 文件 | 说明 |
|------|------|
| `src/public/index.html` | 主页面，包含登录、订阅列表、文章列表等 |
| `src/public/css/style.css` | 样式文件，定义页面外观 |
| `src/public/js/app.js` | 前端主逻辑，处理页面交互 |
| `src/public/js/api.js` | API 调用封装 |

### 2.4 配置文件

| 文件 | 说明 |
|------|------|
| `package.json` | Node.js 项目配置，定义依赖和脚本 |
| `docker-compose.yml` | Docker 容器编排配置 |
| `.env.example` | 环境变量示例 |

---

## 三、数据流程

### 3.1 用户访问流程

```
用户打开浏览器
    ↓
访问 http://服务器IP:3000
    ↓
请求 → Express 服务器 (app.js)
    ↓
返回静态文件 (public/index.html)
    ↓
用户看到登录页面
```

### 3.2 用户登录流程

```
用户输入用户名密码
    ↓
点击登录
    ↓
发送 POST /api/auth/login
    ↓
后端验证用户名密码
    ↓
返回 token/成功状态
    ↓
跳转主页
```

### 3.3 添加订阅流程

```
用户输入 RSS 地址
    ↓
点击添加
    ↓
发送 POST /api/feeds
    ↓
后端抓取 RSS 内容
    ↓
保存到数据库
    ↓
返回成功
    ↓
刷新订阅列表
```

### 3.4 阅读文章流程

```
用户点击文章
    ↓
发送 GET /api/articles/:id
    ↓
从数据库获取文章
    ↓
检查翻译开关
    ↓
返回文章内容（翻译或原文）
    ↓
显示文章详情
```

---

## 四、数据库表结构

### 4.1 users 表（用户）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| username | TEXT | 用户名，唯一 |
| password | TEXT | 密码（加密存储） |
| translate_enabled | INTEGER | 翻译开关（1开，0关） |
| created_at | DATETIME | 创建时间 |

### 4.2 feeds 表（订阅源）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| user_id | INTEGER | 外键，关联用户 |
| title | TEXT | 订阅源标题 |
| url | TEXT | RSS 地址 |
| site_url | TEXT | 网站地址 |
| favicon | TEXT | 图标 |
| created_at | DATETIME | 创建时间 |

### 4.3 articles 表（文章）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| feed_id | INTEGER | 外键，关联订阅源 |
| guid | TEXT | 唯一标识 |
| title | TEXT | 文章标题 |
| url | TEXT | 原文链接 |
| content | TEXT | 正文 HTML |
| content_text | TEXT | 正文纯文本 |
| author | TEXT | 作者 |
| published_at | DATETIME | 发布时间 |
| translated_title | TEXT | 翻译标题 |
| translated_content | TEXT | 翻译正文 |
| fetched_at | DATETIME | 抓取时间 |

---

## 五、环境变量

在 `.env` 文件中配置：

| 变量 | 说明 | 默认值 |
|------|------|-------|
| PORT | 服务器端口 | 3000 |
| DB_PATH | 数据库文件路径 | data/database.sqlite |

---

## 六、重要提示

### 6.1 不要修改的文件
- `data/` 目录下的数据库文件
- `node_modules/` 依赖目录

### 6.2 需要备份的文件
- `data/database.sqlite` - 数据库文件，包含所有数据

### 6.3 部署时确保存在的目录
- `data/` - 用于存储数据库
- `src/public/` - 前端静态文件

---

## 七、常见问题

**Q: 如何添加新的 API 路由？**
A: 在 `src/routes/` 目录下创建新的路由文件，然后在 `app.js` 中引入并使用。

**Q: 如何修改前端样式？**
A: 修改 `src/public/css/style.css` 文件。

**Q: 数据库在哪里？**
A: `data/database.sqlite`，这是一个 SQLite 数据库文件。

---

*文档版本: v1.0*
*创建日期: 2026-03-04*
