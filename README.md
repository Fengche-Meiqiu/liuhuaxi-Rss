# 流花溪 RSS 阅读器

## 简介

一个支持自动翻译的轻量级 RSS 阅读服务，专为技术从业者和 AI 爱好者设计，帮助你高效阅读全球优质科技博客。

## 功能特点

### 核心功能
- 📚 **RSS 订阅管理** - 添加、删除订阅源
- 📥 **OPML 导入** - 批量导入订阅源，支持卡帕西 92 个信息源
- 📖 **文章阅读** - 在应用内阅读文章，支持原文跳转
- 🌐 **自动翻译** - 英文文章自动翻译为中文，可开关

### 技术特点
- 🐳 **Docker 部署** - 一键部署，简单快捷
- 💾 **轻量级** - 使用 SQLite，无需额外部署数据库
- 📱 **响应式** - 电脑、手机都能用
- 🔄 **版本可控** - 支持一键回滚

## 技术栈

| 技术 | 说明 |
|------|------|
| 后端 | Node.js + Express |
| 数据库 | SQLite |
| 前端 | HTML + CSS + JavaScript |
| 部署 | Docker |

## 快速开始

### 本地运行

```bash
# 1. 克隆项目
git clone <项目地址>
cd rss-reader

# 2. 安装依赖
npm install

# 3. 启动服务
npm start
```

打开浏览器访问 http://localhost:3000

### 服务器部署

详见 [部署指南](./DEPLOY.md)

## 项目结构

```
rss-reader/
├── src/
│   ├── app.js              # 主程序
│   ├── database.js         # 数据库操作
│   ├── rss.js              # RSS 抓取
│   ├── translate.js        # 翻译服务
│   ├── routes/             # API 路由
│   │   ├── auth.js         # 认证
│   │   ├── feeds.js        # 订阅管理
│   │   └── articles.js     # 文章
│   └── public/              # 前端文件
├── data/                   # 数据目录
├── docker-compose.yml       # Docker 配置
└── README.md
```

## 界面预览

（开发完成后补充截图）

## 相关文档

- [需求规格说明书](./SPEC.md)
- [验收测试文档](./TEST.md)
- [项目要求文档](./REQUIREMENTS.md)
- [部署指南](./DEPLOY.md)

## 版本

当前版本：开发中

## 许可证

MIT License
