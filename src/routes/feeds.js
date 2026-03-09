const express = require('express');
const Parser = require('rss-parser');
const { authenticateToken } = require('./auth');
const { getFeedsByUserId, getFeedById, createFeed, deleteFeed, deleteAllFeeds, getArticlesByFeedId } = require('../database');
const { fetchFeed } = require('../rss');

const router = express.Router();
const parser = new Parser({
  timeout: 30000,
  headers: { 'User-Agent': 'Mozilla/5.0' },
  limit: 30
});

const customFeedNames = {
  '36kr.com': '36氪'
};

router.get('/:id/articles', authenticateToken, async (req, res) => {
  const feedId = req.params.id;
  const feed = await getFeedById(feedId);
  
  if (!feed || feed.user_id !== req.user.id) {
    return res.status(404).json({ error: '订阅不存在' });
  }
  
  const articles = await getArticlesByFeedId(feedId, 100);
  res.json({ articles: articles.map(a => ({ ...a, id: a._id, feed_title: feed.title })) });
});

router.get('/', authenticateToken, async (req, res) => {
  const feeds = await getFeedsByUserId(req.user.id);
  res.json({ feeds: feeds.map(f => ({ ...f, id: f._id })) });
});

router.post('/refresh-all', authenticateToken, async (req, res) => {
  console.log('\n========== 刷新全部订阅 ==========');
  const feeds = await getFeedsByUserId(req.user.id);
  let successCount = 0;
  let failCount = 0;
  
  for (const feed of feeds) {
    try {
      await fetchFeed(feed._id, feed.url);
      successCount++;
    } catch (e) {
      console.error(`刷新失败: ${feed.url}`, e.message);
      failCount++;
    }
  }
  
  console.log(`刷新完成: 成功 ${successCount}, 失败 ${failCount}`);
  res.json({ message: `刷新完成: 成功 ${successCount}, 失败 ${failCount}`, successCount, failCount });
});

router.post('/refresh/:id', authenticateToken, async (req, res) => {
  console.log('\n========== 刷新单个订阅 ==========');
  const feedId = req.params.id;
  const feed = await getFeedById(feedId);
  
  if (!feed) {
    return res.status(404).json({ error: '订阅不存在' });
  }
  
  if (feed.user_id !== req.user.id) {
    return res.status(403).json({ error: '无权访问' });
  }
  
  try {
    await fetchFeed(feed._id, feed.url);
    console.log(`刷新成功: ${feed.title}`);
    res.json({ message: `刷新成功: ${feed.title}`, success: true });
  } catch (e) {
    console.error(`刷新失败: ${feed.url}`, e.message);
    res.status(500).json({ error: `刷新失败: ${e.message}` });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  console.log('\n========== 添加订阅 ==========');
  const { url } = req.body;
  
  if (!url) {
    return res.status(400).json({ error: '请输入 RSS 地址' });
  }
  
  console.log('URL:', url);
  
  for (const [domain, feedName] of Object.entries(customFeedNames)) {
    if (url.includes(domain)) {
      console.log(`使用自定义解析: ${domain}`);
      const result = await createFeed(req.user.id, feedName, url, '', '');
      
      if (result.isDuplicate) {
        return res.json({ message: '该订阅源已存在', isDuplicate: true });
      }
      
      const feedId = result._id || result.id;
      try {
        await fetchFeed(feedId, url);
      } catch (e) {
        console.error('抓取失败:', e.message);
      }
      
      return res.json({ message: '订阅成功', feed: { id: feedId, title: feedName, url } });
    }
  }
  
  try {
    const feedData = await parser.parseURL(url);
    const title = feedData.title || '未命名订阅';
    
    const result = await createFeed(req.user.id, title, url, feedData.link || '', '');
    
    if (result.isDuplicate) {
      return res.json({ message: '该订阅源已存在', isDuplicate: true });
    }
    
    const feedId = result._id || result.id;
    try {
      await fetchFeed(feedId, url);
    } catch (e) {
      console.error('抓取失败:', e.message);
    }
    
    res.json({ message: '订阅成功', feed: { id: feedId, title, url } });
  } catch (error) {
    console.error('解析失败:', error.message);
    res.status(400).json({ error: '无法解析该 RSS 地址: ' + error.message });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  await deleteFeed(req.params.id, req.user.id);
  res.json({ message: '删除成功' });
});

router.delete('/', authenticateToken, async (req, res) => {
  await deleteAllFeeds(req.user.id);
  res.json({ message: '已清空全部订阅' });
});

module.exports = router;
