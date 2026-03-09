const Datastore = require('nedb-promises');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
const usersDb = Datastore.create({ filename: path.join(dataDir, 'users.db'), autoload: true });
const feedsDb = Datastore.create({ filename: path.join(dataDir, 'feeds.db'), autoload: true });
const articlesDb = Datastore.create({ filename: path.join(dataDir, 'articles.db'), autoload: true });

usersDb.ensureIndex({ fieldName: 'username', unique: true });
usersDb.ensureIndex({ fieldName: '_id' });
feedsDb.ensureIndex({ fieldName: 'user_id' });
feedsDb.ensureIndex({ fieldName: 'url' });
articlesDb.ensureIndex({ fieldName: 'feed_id' });

function initDatabase() {
  return Promise.all([
    usersDb.findOne({ username: 'admin' }).then(user => {
      if (!user) {
        const bcrypt = require('bcryptjs');
        return usersDb.insert({
          username: 'admin',
          password: bcrypt.hashSync('admin123', 10),
          translate_enabled: 1,
          created_at: new Date()
        });
      }
    })
  ]);
}

function getUserByUsername(username) {
  return usersDb.findOne({ username });
}

function getUserById(id) {
  return usersDb.findOne({ _id: id });
}

function createUser(username, password) {
  return usersDb.insert({ username, password, translate_enabled: 1, created_at: new Date() });
}

function getUserTranslateEnabled(userId) {
  return usersDb.findOne({ _id: userId }).then(user => user ? user.translate_enabled === 1 : true);
}

function updateUserTranslateEnabled(userId, enabled) {
  return usersDb.update({ _id: userId }, { $set: { translate_enabled: enabled ? 1 : 0 } });
}

function getUserApiKey(userId) {
  return usersDb.findOne({ _id: userId }).then(user => user ? user.api_key || '' : '');
}

function updateUserApiKey(userId, apiKey) {
  return usersDb.update({ _id: userId }, { $set: { api_key: apiKey } });
}

function getUserTranslateService(userId) {
  return usersDb.findOne({ _id: userId }).then(user => user ? user.translate_service || 'google' : 'google');
}

function updateUserTranslateService(userId, service) {
  return usersDb.update({ _id: userId }, { $set: { translate_service: service } });
}

function getAllUsers() {
  return usersDb.find({});
}

function getFeedsByUserId(userId) {
  return feedsDb.find({ user_id: userId }).sort({ created_at: -1 });
}

function getFeedById(feedId) {
  return feedsDb.findOne({ _id: feedId });
}

function createFeed(userId, title, url, siteUrl, favicon) {
  return feedsDb.findOne({ user_id: userId, url }).then(existing => {
    if (existing) return { isDuplicate: true, ...existing };
    return feedsDb.insert({
      user_id: userId,
      title,
      url,
      site_url: siteUrl,
      favicon,
      created_at: new Date()
    });
  });
}

function deleteFeed(feedId, userId) {
  return feedsDb.remove({ _id: feedId, user_id: userId }, {}).then(() => {
    return articlesDb.remove({ feed_id: feedId }, { multi: true });
  });
}

function deleteAllFeeds(userId) {
  return feedsDb.find({ user_id: userId }).then(feeds => {
    const feedIds = feeds.map(f => f._id);
    return feedsDb.remove({ user_id: userId }, { multi: true }).then(() => {
      return articlesDb.remove({ feed_id: { $in: feedIds } }, { multi: true });
    });
  });
}

function getArticlesByFeedId(feedId, limit = 100) {
  return articlesDb.find({ feed_id: feedId }).then(articles => {
    articles.sort((a, b) => {
      const dateA = new Date(a.published_at || 0).getTime();
      const dateB = new Date(b.published_at || 0).getTime();
      return dateB - dateA;
    });
    return articles.slice(0, limit);
  });
}

async function getFavoriteArticles(userId) {
  const feeds = await feedsDb.find({ user_id: userId });
  const feedIds = feeds.map(f => f._id);
  const feedMap = {};
  feeds.forEach(f => feedMap[f._id] = f.title);
  
  const articles = await articlesDb.find({ feed_id: { $in: feedIds }, is_favorite: true });
  
  articles.sort((a, b) => {
    const dateA = new Date(a.published_at || 0).getTime();
    const dateB = new Date(b.published_at || 0).getTime();
    return dateB - dateA;
  });
  
  return articles.map(a => ({
    ...a,
    feed_title: feedMap[a.feed_id] || '未知'
  }));
}

async function getArticlesByUserId(userId, limit = 100, offset = 0) {
  const feeds = await feedsDb.find({ user_id: userId });
  const feedIds = feeds.map(f => f._id);
  const feedMap = {};
  feeds.forEach(f => feedMap[f._id] = f.title);
  
  const articles = await articlesDb.find({ feed_id: { $in: feedIds } });
  
  articles.sort((a, b) => {
    const dateA = new Date(a.published_at || 0).getTime();
    const dateB = new Date(b.published_at || 0).getTime();
    return dateB - dateA;
  });
  
  const paginated = articles.slice(offset, offset + limit);
  
  return paginated.map(a => ({
    ...a,
    feed_title: feedMap[a.feed_id] || '未知'
  }));
}

async function getArticleById(articleId) {
  const article = await articlesDb.findOne({ _id: articleId });
  if (article) {
    const feed = await feedsDb.findOne({ _id: article.feed_id });
    return { ...article, user_id: feed ? feed.user_id : null };
  }
  return null;
}

function createArticle(feedId, guid, title, url, content, contentText, author, publishedAt) {
  return articlesDb.findOne({ feed_id: feedId, guid }).then(exists => {
    if (exists) return { changes: 0 };
    return articlesDb.insert({
      feed_id: feedId,
      guid,
      title,
      url,
      content,
      content_text: contentText,
      author,
      published_at: publishedAt,
      fetched_at: new Date(),
      is_read: false,
      is_favorite: false
    }).then(() => ({ changes: 1 }));
  });
}

function updateArticleTranslation(articleId, translatedTitle, translatedContent) {
  return articlesDb.update({ _id: articleId }, { $set: { translated_title: translatedTitle, translated_content: translatedContent } });
}

function clearOldArticles(feedId, keepCount = 200) {
  const count = articlesDb.count({ feed_id: feedId });
  return count.then(c => {
    if (c > keepCount) {
      return articlesDb.find({ feed_id: feedId }).sort({ published_at: 1 }).limit(c - keepCount).then(oldArticles => {
        const ids = oldArticles.map(a => a._id);
        return articlesDb.remove({ _id: { $in: ids } }, { multi: true });
      });
    }
    return Promise.resolve();
  });
}

function markArticleAsRead(articleId) {
  return articlesDb.update({ _id: articleId }, { $set: { is_read: true } });
}

function markAllAsRead(userId) {
  return feedsDb.find({ user_id: userId }).then(feeds => {
    const feedIds = feeds.map(f => f._id);
    return articlesDb.update({ feed_id: { $in: feedIds }, is_read: false }, { $set: { is_read: true } }, { multi: true });
  });
}

function toggleFavorite(articleId) {
  return articlesDb.findOne({ _id: articleId }).then(article => {
    if (!article) return null;
    const newValue = !article.is_favorite;
    return articlesDb.update({ _id: articleId }, { $set: { is_favorite: newValue } }).then(() => newValue);
  });
}

module.exports = {
  initDatabase,
  getUserByUsername,
  getUserById,
  createUser,
  getUserTranslateEnabled,
  updateUserTranslateEnabled,
  getFeedsByUserId,
  getFeedById,
  createFeed,
  deleteFeed,
  getArticlesByFeedId,
  getArticlesByUserId,
  getFavoriteArticles,
  getArticleById,
  createArticle,
  updateArticleTranslation,
  clearOldArticles,
  getUserApiKey,
  updateUserApiKey,
  getUserTranslateService,
  updateUserTranslateService,
  deleteAllFeeds,
  markArticleAsRead,
  markAllAsRead,
  getAllUsers,
  toggleFavorite
};
