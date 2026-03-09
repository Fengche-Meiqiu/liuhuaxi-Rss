const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const http = require('http');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const { initDatabase } = require('./database');

initDatabase();
console.log('数据库就绪');

app.use(express.static(path.join(__dirname, 'public')));

const authRoutes = require('./routes/auth');
const feedsRoutes = require('./routes/feeds');
const articlesRoutes = require('./routes/articles');
const settingsRoutes = require('./routes/settings');
const opmlRoutes = require('./routes/opml');

app.use('/api/auth', authRoutes);
app.use('/api/feeds', feedsRoutes);
app.use('/api/articles', articlesRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/opml', opmlRoutes);

app.get('/api/test-translate', async (req, res) => {
  try {
    const { translateText } = require('./translate');
    const testText = 'Hello World, this is a test article title';
    const result = await translateText(testText, '', 'google');
    res.json({ original: testText, translated: result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`流花溪 RSS 阅读器运行在 http://localhost:${PORT}`);
  
  // 每小时自动更新所有订阅
  console.log('📅 启动定时任务：每小时自动更新订阅');
  setInterval(async () => {
    console.log('\n========== 自动更新所有订阅 ==========');
    const { getAllUsers } = require('./database');
    const { fetchFeed } = require('./rss');
    
    try {
      const users = await getAllUsers();
      console.log(`找到 ${users.length} 个用户`);
      
      for (const user of users) {
        const { getFeedsByUserId } = require('./database');
        const feeds = await getFeedsByUserId(user._id);
        console.log(`用户 ${user._id} 有 ${feeds.length} 个订阅`);
        
        for (const feed of feeds) {
          try {
            console.log(`  更新: ${feed.title}`);
            await fetchFeed(feed._id, feed.url);
          } catch (e) {
            console.error(`  失败: ${e.message}`);
          }
        }
      }
      console.log('========== 自动更新完成 ==========\n');
    } catch (e) {
      console.error('自动更新错误:', e.message);
    }
  }, 60 * 60 * 1000); // 1小时
});
