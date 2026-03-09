const express = require('express');
const multer = require('multer');
const xml2js = require('xml2js');
const { authenticateToken } = require('./auth');
const { getFeedsByUserId, createFeed } = require('../database');
const { fetchFeed } = require('../rss');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

function extractFeedsFromOutline(outline) {
  const feeds = [];
  
  if (!outline) return feeds;
  
  if (Array.isArray(outline)) {
    for (const item of outline) {
      feeds.push(...extractFeedsFromOutline(item));
    }
    return feeds;
  }
  
  if (outline.$ && (outline.$.xmlUrl || outline.$.url)) {
    feeds.push({
      url: outline.$.xmlUrl || outline.$.url,
      title: outline.$.text || outline.$.title || '未命名订阅'
    });
  }
  
  if (outline.outline) {
    feeds.push(...extractFeedsFromOutline(outline.outline));
  }
  
  return feeds;
}

router.post('/import', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要导入的文件' });
    }
    
    const xmlContent = req.file.buffer.toString('utf-8');
    
    const parser = new xml2js.Parser({ explicitArray: false });
    let opml;
    
    try {
      opml = await parser.parseStringPromise(xmlContent);
    } catch (parseError) {
      console.error('解析OPML错误:', parseError);
      return res.status(400).json({ error: '文件格式错误，无法解析' });
    }
    
    if (!opml.opml || !opml.opml.body) {
      return res.status(400).json({ error: 'OPML文件格式不正确' });
    }
    
    const allFeeds = extractFeedsFromOutline(opml.opml.body.outline);
    
    if (allFeeds.length === 0) {
      return res.status(400).json({ error: '未找到任何订阅源' });
    }
    
    const existingFeeds = await getFeedsByUserId(req.user.id);
    const existingUrls = new Set(existingFeeds.map(f => f.url));
    
    const feeds = [];
    const errors = [];
    const skipped = [];
    
    for (const feedInfo of allFeeds) {
      const url = feedInfo.url;
      const title = feedInfo.title;
      
      if (existingUrls.has(url)) {
        skipped.push(title);
        continue;
      }
      
      try {
        const result = await createFeed(req.user.id, title, url, '', '');
        const feedId = result._id || result.id;
        feeds.push({ id: feedId, title, url });
        existingUrls.add(url);
        
        try {
          await fetchFeed(feedId, url);
        } catch (fetchError) {
          console.error(`抓取订阅 ${title} 错误:`, fetchError.message);
        }
      } catch (createError) {
        console.error(`创建订阅 ${title} 错误:`, createError.message);
        errors.push(`${title}: ${createError.message}`);
      }
    }
    
    let message = `成功导入 ${feeds.length} 个订阅`;
    if (skipped.length > 0) {
      message += `，跳过 ${skipped.length} 个已存在的订阅`;
    }
    if (errors.length > 0) {
      message += `，${errors.length} 个订阅抓取失败`;
    }
    
    res.json({
      message,
      feeds,
      errorCount: errors.length,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('导入OPML错误:', error);
    res.status(500).json({ error: '导入失败: ' + error.message });
  }
});

module.exports = router;
