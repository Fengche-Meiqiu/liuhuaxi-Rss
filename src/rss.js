const Parser = require('rss-parser');
const axios = require('axios');
const { createArticle } = require('./database');

const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'Mozilla/5.0' },
  limit: 30
});

const customParsers = {
  'rsshub.app': async (url) => {
    try {
      const feed = await parser.parseURL(url);
      return { title: feed.title, items: feed.items || [], link: url };
    } catch (e) {
      console.error('rsshub 错误:', e.message);
      return { title: 'RSS', items: [], link: url };
    }
  }
};

async function fetchFeed(feedId, feedUrl) {
  console.log(`抓取: ${feedUrl}`);
  
  for (const [domain, customParser] of Object.entries(customParsers)) {
    if (feedUrl.includes(domain)) {
      const feedData = await customParser(feedUrl);
      console.log(`获取: ${feedData.items.length} 篇`);
      
      let count = 0;
      for (const item of feedData.items) {
        const guid = item.guid || item.link || item.title || String(Date.now());
        const result = await createArticle(
          feedId, guid, item.title || '无标题', item.link || '',
          item.content || item.description || '', 
          (item.content || item.description || '').replace(/<[^>]*>/g, '').substring(0, 5000),
          item.creator || '', item.pubDate || new Date().toISOString()
        );
        if (result.changes > 0) count++;
      }
      
      console.log(`新增: ${count}`);
      return { count };
    }
  }
  
  try {
    const feed = await parser.parseURL(feedUrl);
    console.log(`成功: ${feed.title}, ${feed.items?.length || 0} 篇`);
    
    if (!feed.items?.length) return { count: 0 };
    
    let count = 0;
    for (const item of feed.items) {
      const guid = item.guid || item.link || item.title || String(Date.now());
      const result = await createArticle(
        feedId, guid, item.title || '无标题', item.link || '',
        item.content || item.description || '',
        (item.content || item.description || '').replace(/<[^>]*>/g, '').substring(0, 5000),
        item.creator || '', item.pubDate || new Date().toISOString()
      );
      if (result.changes > 0) count++;
    }
    
    console.log(`新增: ${count}`);
    return { count };
  } catch (e) {
    console.error(`抓取错误: ${e.message}`);
    throw e;
  }
}

module.exports = { fetchFeed };
