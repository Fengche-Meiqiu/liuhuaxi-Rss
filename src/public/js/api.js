const API_BASE = '/api';

let token = localStorage.getItem('token');
let currentUser = null;

function getHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: getHeaders(),
    ...options
  };

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || '请求失败');
    }

    return data;
  } catch (error) {
    console.error('API请求错误:', error);
    throw error;
  }
}

const api = {
  // 认证
  register: (username, password) => 
    request('/auth/register', { method: 'POST', body: { username, password } }),
  
  login: (username, password) => 
    request('/auth/login', { method: 'POST', body: { username, password } }),
  
  getMe: () => 
    request('/auth/me'),
  
  // 订阅
  getFeeds: () => 
    request('/feeds'),
  
  addFeed: (url) => 
    request('/feeds', { method: 'POST', body: { url } }),
  
  deleteFeed: (id) => 
    request(`/feeds/${id}`, { method: 'DELETE' }),
  
  deleteAllFeeds: () => 
    request('/feeds', { method: 'DELETE' }),
  
  refreshAllFeeds: () =>
    request('/feeds/refresh-all', { method: 'POST' }),
  
  refreshFeed: (id) =>
    request(`/feeds/refresh/${id}`, { method: 'POST' }),
  
  getFeedArticles: (feedId) =>
    request(`/feeds/${feedId}/articles`),
  
  // 文章
  getArticles: (limit = 30, offset = 0) => 
    request(`/articles?limit=${limit}&offset=${offset}`),
  
  getFavorites: () =>
    request('/articles/favorites'),
  
  getArticle: (id) => 
    request(`/articles/${id}`),
  
  translateArticle: (id) => 
    request(`/articles/${id}/translate`),
  
  toggleFavorite: (id) =>
    request(`/articles/${id}/favorite`, { method: 'POST' }),
  
  markAsRead: (id) => 
    request(`/articles/${id}/read`, { method: 'POST' }),
  
  markAllAsRead: () => 
    request('/articles/read-all', { method: 'POST' }),
  
  // 设置
  getSettings: () => 
    request('/settings'),
  
  updateSettings: (settings) => 
    request('/settings', { method: 'PUT', body: settings }),
  
  // OPML
  importOPML: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${API_BASE}/opml/import`, {
      method: 'POST',
      headers: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      body: formData
    });
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || data.message || '导入失败');
    }
    return data;
  }
};

window.api = api;
