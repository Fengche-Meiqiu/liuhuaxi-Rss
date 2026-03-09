# RSS阅读器开发规格说明

## Why
用户需要一个支持自动翻译的RSS阅读器，能够聚合阅读全球优质科技博客（特别是卡帕西的92个信息源），解决现有RSS工具收费、界面复杂等问题。

## What Changes
- 创建完整的Node.js + Express后端服务
- 创建SQLite数据库存储用户、订阅源、文章
- 实现用户注册登录功能
- 实现RSS订阅管理（添加、删除、OPML导入）
- 实现文章列表和详情阅读
- 实现自动翻译功能（带开关）
- 创建简洁的前端界面
- 配置Docker部署环境

## Impact
- 新增能力：RSS订阅管理、文章阅读、自动翻译
- 受影响文件：src/app.js, src/database.js, src/rss.js, src/translate.js, src/routes/*, src/public/*

---

## ADDED Requirements

### Requirement: 用户注册登录
系统应提供用户注册和登录功能，确保数据安全。

#### Scenario: 用户注册
- **WHEN** 用户输入用户名和密码并点击注册
- **THEN** 系统创建用户账户，返回成功消息

#### Scenario: 用户登录
- **WHEN** 用户输入正确的用户名和密码并点击登录
- **THEN** 系统验证成功，返回用户主页

### Requirement: RSS订阅管理
系统应提供RSS订阅的添加、删除和批量导入功能。

#### Scenario: 添加订阅
- **WHEN** 用户输入有效的RSS地址并点击添加
- **THEN** 系统抓取RSS内容，保存订阅源，返回成功消息

#### Scenario: OPML导入
- **WHEN** 用户上传OPML文件并点击导入
- **THEN** 系统解析文件，批量添加所有订阅源

### Requirement: 文章阅读
系统应展示订阅源的最新文章，并支持阅读详情。

#### Scenario: 查看文章列表
- **WHEN** 用户登录后进入主页
- **THEN** 系统显示所有订阅源的最新文章列表

#### Scenario: 阅读文章详情
- **WHEN** 用户点击文章标题
- **THEN** 系统显示文章详细内容

### Requirement: 自动翻译
系统应提供中英文翻译功能，用户可开关。

#### Scenario: 开启翻译
- **WHEN** 用户开启翻译开关并刷新文章
- **THEN** 系统将文章标题和正文翻译为中文显示

#### Scenario: 关闭翻译
- **WHEN** 用户关闭翻译开关并刷新文章
- **THEN** 系统显示原文内容

---

## MODIFIED Requirements

（无）

---

## REMOVED Requirements

（无）

---

## 技术规格

### 技术栈
- 后端：Node.js + Express
- 数据库：SQLite
- 前端：原生HTML + CSS + JavaScript
- 部署：Docker + 宝塔面板

### 数据库表
- users：用户表（id, username, password, translate_enabled, created_at）
- feeds：订阅源表（id, user_id, title, url, site_url, favicon, created_at）
- articles：文章表（id, feed_id, guid, title, url, content, content_text, author, published_at, translated_title, translated_content, fetched_at）

### API接口
- POST /api/auth/register - 用户注册
/auth/login - 用户- POST /api登录
- GET /api/feeds - 获取订阅列表
- POST /api/feeds - 添加订阅
- DELETE /api/feeds/:id - 删除订阅
- POST /api/opml/import - OPML导入
- GET /api/articles - 获取文章列表
- GET /api/articles/:id - 获取文章详情
- GET /api/articles/:id/translate - 翻译文章
- GET /api/settings - 获取设置
- PUT /api/settings - 更新设置（翻译开关）
