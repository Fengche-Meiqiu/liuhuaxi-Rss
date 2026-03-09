# 验收检查清单

## 阶段1：项目基础结构

- [ ] package.json 文件创建正确，依赖完整
- [ ] src/app.js 主程序入口创建完成
- [ ] .env.example 环境变量示例创建完成
- [ ] docker-compose.yml Docker配置创建完成
- [ ] Dockerfile 创建完成
- [ ] src/database.js 数据库模块创建完成
- [ ] 数据库表结构正确（users, feeds, articles）

## 阶段2：后端API

- [ ] 用户注册接口 POST /api/auth/register 正常工作
- [ ] 用户登录接口 POST /api/auth/login 正常工作
- [ ] 获取订阅列表 GET /api/feeds 正常工作
- [ ] 添加订阅 POST /api/feeds 正常工作
- [ ] 删除订阅 DELETE /api/feeds/:id 正常工作
- [ ] 获取文章列表 GET /api/articles 正常工作
- [ ] 获取文章详情 GET /api/articles/:id 正常工作
- [ ] 获取设置 GET /api/settings 正常工作
- [ ] 更新设置 PUT /api/settings 正常工作
- [ ] OPML导入 POST /api/opml/import 正常工作

## 阶段3：RSS和翻译

- [ ] RSS抓取功能正常工作
- [ ] 翻译功能正常工作
- [ ] 文章翻译接口 GET /api/articles/:id/translate 正常工作

## 阶段4：前端界面

- [ ] 登录页面正常显示
- [ ] 注册页面正常显示
- [ ] 主页（订阅列表）正常显示
- [ ] 文章列表正常显示
- [ ] 文章详情页正常显示
- [ ] 翻译开关功能正常
- [ ] 响应式布局正常（手机/电脑）

## 阶段5：测试

- [ ] 本地运行测试通过
- [ ] 用户注册功能测试通过
- [ ] 用户登录功能测试通过
- [ ] 添加订阅功能测试通过
- [ ] OPML导入功能测试通过
- [ ] 删除订阅功能测试通过
- [ ] 文章列表显示测试通过
- [ ] 文章详情显示测试通过
- [ ] 翻译功能测试通过
- [ ] 翻译开关测试通过
