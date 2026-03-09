# 部署指南

本文档将一步步教你如何将流花溪 RSS 阅读器部署到腾讯云服务器上。

---

## 一、服务器准备

### 1.1 购买腾讯云轻量服务器

如果你还没有服务器，需要先购买：

| 配置项 | 推荐选择 |
|--------|---------|
| 产品 | 轻量应用服务器 |
| 系统 | Ubuntu 22.04 |
| 配置 | 2核2G 或更高 |
| 带宽 | 3M 或更高 |
| 地区 | 选择离你近的 |

### 1.2 记录服务器信息

购买后，在腾讯云控制台找到你的服务器，记录以下信息：
- **服务器IP地址**：例如 123.45.67.89
- **登录密码**：购买时设置的密码（或SSH密钥）

---

## 二、连接服务器

### 2.1 Windows 系统

1. 下载并安装 **PuTTY** 或 **Xshell**
2. 使用以下信息连接：
   - 主机：你的服务器IP
   - 端口：22
   - 用户名：root
   - 密码：你的服务器密码

### 2.2 Mac / Linux 系统

打开终端，输入：
```bash
ssh root@你的服务器IP
```

---

## 三、首次部署（全新安装）

### 步骤 1：安装 Docker

在服务器上运行以下命令：

```bash
# 更新系统
apt update && apt upgrade -y

# 安装 Docker
curl -fsSL https://get.docker.com | sh

# 启动 Docker
systemctl start docker

# 设置开机自启
systemctl enable docker
```

### 步骤 2：克隆项目

```bash
# 创建项目目录
mkdir -p /opt/rss-reader
cd /opt/rss-reader

# 克隆项目（需要先在GitHub创建仓库）
git clone <你的GitHub仓库地址> .
```

### 步骤 3：配置环境变量

```bash
# 复制环境变量示例文件
cp .env.example .env

# 编辑环境变量文件
nano .env
```

在 `.env` 文件中设置：
```
PORT=3000
```

按 `Ctrl + O` 保存，`Ctrl + X` 退出。

### 步骤 4：启动服务

```bash
# 构建并启动 Docker 容器
docker-compose up -d

# 查看运行状态
docker ps
```

### 步骤 5：测试访问

打开浏览器，访问：
```
http://你的服务器IP:3000
```

如果看到登录页面，说明部署成功！

---

## 四、日常运维命令

### 4.1 查看服务状态

```bash
# 查看容器运行状态
docker ps

# 查看日志
docker logs -f rss-reader
```

### 4.2 重启服务

```bash
cd /opt/rss-reader
docker-compose restart
```

### 4.3 停止服务

```bash
cd /opt/rss-reader
docker-compose down
```

### 4.4 更新部署

当有新版本需要更新时：

```bash
cd /opt/rss-reader

# 拉取最新代码
git pull

# 重新构建并启动
docker-compose up -d --build
```

### 4.5 版本回滚

如果更新后出现问题，想回到上一个版本：

```bash
cd /opt/rss-reader

# 查看版本列表
git log --oneline

# 回滚到上一个版本
git revert --no-commit HEAD~1..HEAD
git commit -m "Rollback to previous version"

# 重新部署
docker-compose up -d --build
```

或者使用简单方法：
```bash
# 查看之前的镜像
docker images

# 使用之前的镜像重启
docker-compose up -d
```

---

## 五、域名配置（可选）

如果你有域名，可以配置域名访问：

### 5.1 购买域名

在腾讯云或其他服务商购买域名。

### 5.2 配置域名解析

在域名控制台添加解析记录：
- 记录类型：A
- 主机记录：@ 或 www
- 记录值：你的服务器IP

### 5.3 配置 Nginx 反向代理（可选）

如果需要 HTTPS，可以配置 Nginx：

```bash
# 安装 Nginx
apt install nginx

# 创建配置文件
nano /etc/nginx/sites-available/rss-reader
```

写入以下内容：
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
}
```

启用配置：
```bash
ln -s /etc/nginx/sites-available/rss-reader /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

---

## 六、常见问题

### 6.1 无法访问网站

**检查步骤：**
```bash
# 1. 检查容器是否运行
docker ps

# 2. 查看日志
docker logs rss-reader

# 3. 检查端口是否开放
netstat -tlnp | grep 3000
```

**解决方法：**
- 确保容器正在运行
- 检查防火墙是否开放 3000 端口

### 6.2 开放端口

```bash
# 开放 3000 端口
ufw allow 3000/tcp

# 重启防火墙
ufw reload
```

### 6.3 数据库丢失

如果需要备份数据：
```bash
# 备份数据库文件
cp /opt/rss-reader/data/database.sqlite /backup/
```

---

## 七、安全建议

### 7.1 修改默认端口

如果想修改默认端口（3000），在 `docker-compose.yml` 中修改：
```yaml
ports:
  - "8080:3000"  # 外部访问8080，内部3000
```

### 7.2 定期备份

建议定期备份数据目录：
```bash
# 每天凌晨3点自动备份
crontab -e
0 3 * * * cp /opt/rss-reader/data/database.sqlite /backup/db-$(date +\%Y\%m\%d).sqlite
```

---

## 八、技术支持

如果在部署过程中遇到问题：
1. 查看日志：`docker logs -f rss-reader`
2. 检查 Docker 状态：`docker ps`
3. 搜索错误信息

---

*文档版本: v1.0*
*创建日期: 2026-03-04*
