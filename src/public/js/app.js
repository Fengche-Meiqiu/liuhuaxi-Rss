let feeds = [];
let articles = [];
let currentFeedId = null;
let translateEnabled = true;

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(page => {
    page.style.display = 'none';
  });
  document.getElementById(pageId).style.display = 'block';
}

function showLogin() {
  showPage('login-page');
}

function showRegister() {
  showPage('register-page');
}

function showMainPage() {
  showPage('main-page');
}

async function login() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  if (!username || !password) {
    alert('请输入用户名和密码');
    return;
  }

  try {
    const data = await api.login(username, password);
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('username', currentUser.username);
    showMainPage();
    await initMainPage();
  } catch (error) {
    alert(error.message);
  }
}

async function register() {
  const username = document.getElementById('register-username').value.trim();
  const password = document.getElementById('register-password').value;

  if (!username || !password) {
    alert('请输入用户名和密码');
    return;
  }

  if (username.length < 3 || username.length > 20) {
    alert('用户名长度需要在3-20个字符之间');
    return;
  }

  if (password.length < 6) {
    alert('密码长度需要至少6个字符');
    return;
  }

  try {
    const data = await api.register(username, password);
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('username', currentUser.username);
    showMainPage();
    await initMainPage();
  } catch (error) {
    alert(error.message);
  }
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  showLogin();
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
}

async function initMainPage() {
  try {
    await Promise.all([
      loadFeeds(),
      loadArticles(),
      loadSettings()
    ]);
    
    setupScrollListener();
    setupSidebarResize();
  } catch (error) {
    console.error('初始化主页错误:', error);
    if (error.message.includes('登录') || error.message.includes('token')) {
      logout();
    }
  }
}

function setupSidebarResize() {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;
  
  const resizer = document.createElement('div');
  resizer.style.cssText = 'position:absolute;top:0;right:0;width:8px;bottom:0;cursor:ew-resize;z-index:10;';
  sidebar.appendChild(resizer);
  
  let isResizing = false;
  let startX, startWidth;
  
  resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    startX = e.pageX;
    startWidth = sidebar.offsetWidth;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const newWidth = startWidth + (e.pageX - startX);
    if (newWidth >= 200 && newWidth <= 500) {
      sidebar.style.width = newWidth + 'px';
      const content = document.querySelector('.content');
      if (content) content.style.marginLeft = newWidth + 'px';
    }
  });
  
  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  });
}

async function loadSettings() {
  try {
    const data = await api.getSettings();
    translateEnabled = data.translate_enabled !== false;
    document.getElementById('translate-switch').checked = translateEnabled;
    document.getElementById('api-key').value = data.api_key || '';
    document.getElementById('translate-service').value = data.translate_service || 'google';
    onServiceChange();
  } catch (error) {
    console.error('加载设置错误:', error);
  }
}

function onServiceChange() {
  const service = document.getElementById('translate-service').value;
  const apiKeyGroup = document.getElementById('api-key-group');
  const apiHint = document.getElementById('api-hint');
  
  if (service === 'google') {
    apiKeyGroup.style.display = 'none';
  } else {
    apiKeyGroup.style.display = 'block';
    const hints = {
      openai: '输入 OpenAI API Key，可在 https://platform.openai.com 获取',
      deepseek: '输入 DeepSeek API Key，可在 https://platform.deepseek.com 获取',
      qwen: '输入阿里云百炼 API Key，可在 https://dashscope.console.aliyun.com 获取'
    };
    apiHint.textContent = hints[service] || '';
  }
}

function showSettings() {
  loadSettings();
  document.getElementById('settings-modal').style.display = 'flex';
}

function closeSettingsModal() {
  document.getElementById('settings-modal').style.display = 'none';
}

async function saveSettings() {
  const apiKey = document.getElementById('api-key').value.trim();
  const translateService = document.getElementById('translate-service').value;
  
  try {
    await api.updateSettings({ api_key: apiKey, translate_service: translateService });
    closeSettingsModal();
    alert('设置已保存！');
  } catch (error) {
    alert('保存设置失败: ' + error.message);
  }
}

async function toggleTranslate() {
  translateEnabled = document.getElementById('translate-switch').checked;
  
  try {
    await api.updateSettings({ translate_enabled: translateEnabled });
    await loadArticles();
  } catch (error) {
    alert('更新设置失败: ' + error.message);
    document.getElementById('translate-switch').checked = !translateEnabled;
    translateEnabled = !translateEnabled;
  }
}

async function loadFeeds() {
  try {
    const data = await api.getFeeds();
    feeds = data.feeds || [];
    renderFeeds();
  } catch (error) {
    console.error('加载订阅列表错误:', error);
    throw error;
  }
}

function renderFeeds() {
  const feedsList = document.getElementById('feeds-list');
  const feedCountEl = document.getElementById('feed-count');
  
  if (feedCountEl) {
    feedCountEl.textContent = `(${feeds.length}个)`;
  }
  
  if (feeds.length === 0) {
    feedsList.innerHTML = '<div class="empty-state"><p>暂无订阅，快添加一个吧</p></div>';
    return;
  }
  
  let html = `
    <div class="feed-item ${currentFeedId === null ? 'active' : ''}" onclick="showAllArticles()">
      <span>📚</span>
      <span class="feed-title">全部文章</span>
    </div>
    <div class="feed-item ${currentFeedId === 'favorites' ? 'active' : ''}" onclick="showFavorites()">
      <span>⭐</span>
      <span class="feed-title">我的收藏</span>
    </div>
  `;
  
  feeds.forEach(feed => {
    const defaultIcon = '📰';
    html += `
      <div class="feed-item ${currentFeedId === feed.id ? 'active' : ''}" onclick="selectFeed('${feed.id}')">
        <span class="feed-icon-text">${defaultIcon}</span>
        <span class="feed-title">${escapeHtml(feed.title)}</span>
        <button class="delete-feed" onclick="event.stopPropagation();deleteFeed('${feed.id}')">删除</button>
      </div>
    `;
  });
  
  feedsList.innerHTML = html;
}

let articlesOffset = 0;
let articlesLoading = false;
let hasMoreArticles = true;

async function loadArticles() {
  try {
    articlesOffset = 0;
    let data;
    
    if (currentFeedId !== null && currentFeedId !== 'favorites') {
      data = await api.getFeedArticles(currentFeedId);
      hasMoreArticles = false;
    } else {
      data = await api.getArticles(100, 0);
      hasMoreArticles = data.articles && data.articles.length >= 100;
    }
    
    articles = data.articles || [];
    articlesOffset = articles.length;
    translateEnabled = data.translateEnabled !== false;
    renderArticles();
  } catch (error) {
    console.error('加载文章列表错误:', error);
    throw error;
  }
}

let scrollHandlerAdded = false;

function setupScrollListener() {
  if (scrollHandlerAdded) return;
  scrollHandlerAdded = true;
  
  window.addEventListener('scroll', () => {
    if (currentFeedId !== null && currentFeedId !== 'favorites') return;
    
    const scrollHeight = document.documentElement.scrollHeight;
    const scrollTop = window.scrollY;
    const clientHeight = window.innerHeight;
    
    if (scrollTop + clientHeight >= scrollHeight - 200) {
      loadMoreArticles();
    }
  });
}

async function loadMoreArticles() {
  if (articlesLoading || !hasMoreArticles) return;
  articlesLoading = true;
  
  try {
    let newArticles = [];
    if (currentView === 'favorites') {
      newArticles = [];
    } else {
      const data = await api.getArticles(30, articlesOffset);
      newArticles = data.articles || [];
    }
    
    if (newArticles.length > 0) {
      articles = [...articles, ...newArticles];
      articlesOffset += newArticles.length;
      hasMoreArticles = newArticles.length >= 30;
      renderArticles();
    } else {
      hasMoreArticles = false;
    }
  } catch (error) {
    console.error('加载更多文章错误:', error);
  } finally {
    articlesLoading = false;
  }
}

async function toggleFavorite(articleId) {
  try {
    const result = await api.toggleFavorite(articleId);
    const article = articles.find(a => a.id === articleId);
    if (article) {
      article.is_favorite = result.is_favorite;
    }
    renderArticles();
  } catch (error) {
    console.error('收藏失败:', error);
  }
}

function renderArticles() {
  const articlesList = document.getElementById('articles-list');
  const titleEl = document.getElementById('content-title');
  
  if (currentFeedId === null) {
    titleEl.textContent = '全部文章';
  } else if (currentFeedId === 'favorites') {
    titleEl.textContent = '我的收藏';
  } else {
    const feed = feeds.find(f => String(f.id) === String(currentFeedId));
    titleEl.textContent = feed ? feed.title : '文章';
  }
  
  if (articles.length === 0) {
    articlesList.innerHTML = '<div class="empty-state"><h4>暂无文章</h4><p>尝试刷新或添加新的订阅源</p></div>';
    return;
  }
  
  let displayArticles = articles;
  if (currentFeedId !== null && currentFeedId !== 'favorites') {
    displayArticles = articles.filter(a => String(a.feed_id) === String(currentFeedId));
  }
  
  displayArticles.sort((a, b) => {
    const dateA = new Date(a.published_at || 0).getTime();
    const dateB = new Date(b.published_at || 0).getTime();
    return dateB - dateA;
  });
  
  if (displayArticles.length === 0) {
    articlesList.innerHTML = '<div class="empty-state"><h4>该订阅暂无文章</h4></div>';
    return;
  }
  
  let html = '';
  displayArticles.forEach(article => {
    const originalTitle = article.title || '';
    const translatedTitle = article.translated_title || '';
    const hasTranslation = translateEnabled && article.translated_title ? true : false;
    const isRead = article.is_read === true || article.is_read === 1;
    const timeAgo = getTimeAgo(article.published_at);
    const isFavorite = article.is_favorite === true || article.is_favorite === 1;
    const favoriteIcon = isFavorite ? '★' : '☆';
    
    let titleHtml = '';
    if (hasTranslation) {
      titleHtml = `
        <div class="article-title">${escapeHtml(originalTitle)}</div>
        <div class="article-title-translated">${escapeHtml(translatedTitle)}</div>
      `;
    } else {
      titleHtml = `<div class="article-title">${escapeHtml(originalTitle)}</div>`;
    }
    
    html += `
      <div class="article-card ${isRead ? 'read' : 'unread'}" onclick="viewArticle('${article.id}')">
        ${!isRead ? '<span class="unread-dot"></span>' : ''}
        <button class="favorite-btn ${isFavorite ? 'active' : ''}" onclick="event.stopPropagation();toggleFavorite('${article.id}')">${favoriteIcon}</button>
        <div class="feed-name">${escapeHtml(article.feed_title || '未知来源')}</div>
        ${titleHtml}
        <div class="article-meta">
          ${article.author ? escapeHtml(article.author) + ' · ' : ''}
          ${timeAgo}
        </div>
      </div>
    `;
  });
  
  const showLoadMore = (currentFeedId === null || currentFeedId === 'favorites') && hasMoreArticles;
  const loadMoreHtml = showLoadMore ? '<div id="load-more-container" style="text-align:center;padding:20px;"><button onclick="loadMoreArticles()" style="padding:10px 20px;cursor:pointer;">加载更多</button></div>' : '';
  articlesList.innerHTML = html + loadMoreHtml;
}

function getTimeAgo(dateString) {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  if (days < 30) return `${Math.floor(days / 7)}周前`;
  if (days < 365) return `${Math.floor(days / 30)}个月前`;
  return `${Math.floor(days / 365)}年前`;
}

function showAllArticles() {
  currentFeedId = null;
  currentView = 'all';
  renderFeeds();
  loadArticles();
}

let currentView = 'all';

async function showFavorites() {
  currentFeedId = 'favorites';
  currentView = 'favorites';
  renderFeeds();
  
  const articlesList = document.getElementById('articles-list');
  articlesList.innerHTML = '<div class="loading">加载收藏...</div>';
  
  try {
    const data = await api.getFavorites();
    articles = data.articles || [];
    translateEnabled = data.translateEnabled !== false;
    renderArticles();
  } catch (error) {
    console.error('加载收藏失败:', error);
    articlesList.innerHTML = '<div class="empty-state"><h4>加载失败</h4></div>';
  }
}

function selectFeed(feedId) {
  currentFeedId = feedId;
  renderFeeds();
  loadArticles();
}

async function refreshArticles() {
  const articlesList = document.getElementById('articles-list');
  articlesList.innerHTML = '<div class="loading">正在获取最新文章...</div>';
  
  try {
    let result;
    if (currentFeedId === null) {
      result = await api.refreshAllFeeds();
    } else if (currentFeedId === 'favorites') {
      result = { message: '收藏列表无需刷新' };
    } else {
      result = await api.refreshFeed(currentFeedId);
    }
    console.log('刷新结果:', result.message);
  } catch (error) {
    console.error('刷新失败:', error);
  }
  
  await loadArticles();
}

async function markAllAsRead() {
  if (!confirm('确定要将所有文章标记为已读吗？')) {
    return;
  }
  
  try {
    await api.markAllAsRead();
    await loadArticles();
    alert('已将所有文章标记为已读');
  } catch (error) {
    alert('操作失败: ' + error.message);
  }
}

function showAddFeed() {
  document.getElementById('feed-url').value = '';
  document.getElementById('feed-modal').style.display = 'flex';
}

function closeFeedModal() {
  document.getElementById('feed-modal').style.display = 'none';
}

async function addFeed() {
  const url = document.getElementById('feed-url').value.trim();
  
  if (!url) {
    alert('请输入RSS地址');
    return;
  }
  
  try {
    await api.addFeed(url);
    closeFeedModal();
    await loadFeeds();
    await loadArticles();
    alert('订阅成功！');
  } catch (error) {
    alert('添加订阅失败: ' + error.message);
  }
}

async function deleteFeed(feedId) {
  if (!confirm('确定要删除这个订阅吗？')) {
    return;
  }
  
  try {
    await api.deleteFeed(feedId);
    if (currentFeedId === feedId) {
      currentFeedId = null;
    }
    await loadFeeds();
    await loadArticles();
  } catch (error) {
    alert('删除订阅失败: ' + error.message);
  }
}

async function deleteAllFeeds() {
  if (!confirm('确定要清空全部订阅吗？这将删除所有订阅和文章，且无法恢复！')) {
    return;
  }
  
  try {
    await api.deleteAllFeeds();
    currentFeedId = null;
    feeds = [];
    articles = [];
    renderFeeds();
    renderArticles();
    alert('已清空全部订阅');
  } catch (error) {
    alert('清空订阅失败: ' + error.message);
  }
}

function showImportOPML() {
  document.getElementById('opml-file').value = '';
  document.getElementById('opml-modal').style.display = 'flex';
}

function closeOPMLModal() {
  document.getElementById('opml-modal').style.display = 'none';
}

async function importOPML() {
  const fileInput = document.getElementById('opml-file');
  const file = fileInput.files[0];
  
  if (!file) {
    alert('请选择要导入的OPML文件');
    return;
  }
  
  try {
    const data = await api.importOPML(file);
    closeOPMLModal();
    await loadFeeds();
    await loadArticles();
    alert(data.message);
  } catch (error) {
    alert('导入失败: ' + error.message);
  }
}

async function viewArticle(articleId) {
  try {
    const data = await api.getArticle(articleId);
    const article = data.article;
    
    api.markAsRead(articleId).then(() => {
      const articleEl = document.querySelector(`.article-card[onclick="viewArticle('${articleId}')"]`);
      if (articleEl) {
        articleEl.classList.remove('unread');
        articleEl.classList.add('read');
        const dot = articleEl.querySelector('.unread-dot');
        if (dot) dot.remove();
      }
    });
    
    const isFavorite = article.is_favorite === true || article.is_favorite === 1;
    
    const titleEl = document.getElementById('article-title');
    const contentEl = document.getElementById('article-content');
    
    const favoriteBtn = document.createElement('button');
    favoriteBtn.className = 'favorite-btn-modal ' + (isFavorite ? 'active' : '');
    favoriteBtn.innerHTML = isFavorite ? '★ 已收藏' : '☆ 收藏';
    favoriteBtn.onclick = async () => {
      await api.toggleFavorite(articleId);
      const newIsFavorite = !isFavorite;
      favoriteBtn.innerHTML = newIsFavorite ? '★ 已收藏' : '☆ 收藏';
      favoriteBtn.className = 'favorite-btn-modal ' + (newIsFavorite ? 'active' : '');
      renderArticles();
    };
    titleEl.appendChild(favoriteBtn);
    
    if (translateEnabled && article.translated_title) {
      titleEl.innerHTML = `
        <div class="article-title">${escapeHtml(article.title)}</div>
        <div class="article-title-translated">${escapeHtml(article.translated_title)}</div>
      `;
      
      if (article.translated_content) {
        contentEl.innerHTML = `
          <div class="article-content-original">${escapeHtml(article.content)}</div>
          <hr>
          <div class="article-content-translated">${escapeHtml(article.translated_content)}</div>
        `;
      } else {
        contentEl.innerHTML = article.content || article.content_text || '暂无内容';
      }
    } else {
      titleEl.textContent = article.title;
      contentEl.innerHTML = article.content || article.content_text || '暂无内容';
    }
    
    document.getElementById('article-link').href = article.url || '#';
    
    document.getElementById('article-modal').style.display = 'flex';
  } catch (error) {
    alert('加载文章失败: ' + error.message);
  }
}

function closeArticle() {
  document.getElementById('article-modal').style.display = 'none';
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', function() {
  const savedToken = localStorage.getItem('token');
  if (savedToken) {
    token = savedToken;
    showMainPage();
    initMainPage().catch(() => {
      logout();
    });
  } else {
    showLogin();
  }
});

document.addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    if (document.getElementById('login-page').style.display !== 'none') {
      login();
    } else if (document.getElementById('register-page').style.display !== 'none') {
      register();
    }
  }
});

window.login = login;
window.register = register;
window.logout = logout;
window.showAllArticles = showAllArticles;
window.showFavorites = showFavorites;
window.selectFeed = selectFeed;
window.refreshArticles = refreshArticles;
window.markAllAsRead = markAllAsRead;
window.showAddFeed = showAddFeed;
window.closeFeedModal = closeFeedModal;
window.addFeed = addFeed;
window.deleteFeed = deleteFeed;
window.deleteAllFeeds = deleteAllFeeds;
window.showImportOPML = showImportOPML;
window.closeOPMLModal = closeOPMLModal;
window.importOPML = importOPML;
window.viewArticle = viewArticle;
window.closeArticle = closeArticle;
window.toggleTranslate = toggleTranslate;
window.showSettings = showSettings;
window.closeSettingsModal = closeSettingsModal;
window.saveSettings = saveSettings;
window.onServiceChange = onServiceChange;
window.toggleFavorite = toggleFavorite;
