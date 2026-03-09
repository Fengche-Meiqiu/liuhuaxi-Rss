const express = require('express');
const { authenticateToken } = require('./auth');
const { getArticlesByUserId, getArticleById, getUserTranslateEnabled, updateArticleTranslation, getUserApiKey, getUserTranslateService, markArticleAsRead, markAllAsRead, toggleFavorite, getFavoriteArticles } = require('../database');
const { translateText } = require('../translate');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;
    const articles = await getArticlesByUserId(req.user.id, limit, offset);
    const translateEnabled = await getUserTranslateEnabled(req.user.id);
    const apiKey = await getUserApiKey(req.user.id);
    const translateService = await getUserTranslateService(req.user.id);
    
    const articlesWithTranslation = await Promise.all(articles.map(async article => {
      let translatedTitle = article.translated_title;
      let translatedContent = article.translated_content;
      
      if (translateEnabled && (!translatedTitle || !translatedContent)) {
        try {
          if (article.title && !translatedTitle) {
            translatedTitle = await translateText(article.title, apiKey, translateService);
          }
          if (article.content_text && !translatedContent) {
            translatedContent = await translateText(article.content_text, apiKey, translateService);
          }
          if (translatedTitle || translatedContent) {
            await updateArticleTranslation(article._id, translatedTitle, translatedContent);
          }
        } catch (e) {
          console.error('翻译文章失败:', e.message);
        }
      }
      
      return {
        ...article,
        id: article._id,
        title: article.title,
        translated_title: translatedTitle,
        content: article.content_text,
        translated_content: translatedContent,
        has_translation: !!translatedTitle
      };
    }));
    
    res.json({ articles: articlesWithTranslation, translateEnabled });
  } catch (error) {
    console.error('获取文章列表错误:', error);
    res.status(500).json({ error: '获取文章列表失败' });
  }
});

router.get('/favorites', authenticateToken, async (req, res) => {
  try {
    const articles = await getFavoriteArticles(req.user.id);
    const translateEnabled = await getUserTranslateEnabled(req.user.id);
    const apiKey = await getUserApiKey(req.user.id);
    const translateService = await getUserTranslateService(req.user.id);
    
    const articlesWithTranslation = await Promise.all(articles.map(async article => {
      let translatedTitle = article.translated_title;
      let translatedContent = article.translated_content;
      
      if (translateEnabled && (!translatedTitle || !translatedContent)) {
        try {
          if (article.title && !translatedTitle) {
            translatedTitle = await translateText(article.title, apiKey, translateService);
          }
          if (article.content_text && !translatedContent) {
            translatedContent = await translateText(article.content_text, apiKey, translateService);
          }
          if (translatedTitle || translatedContent) {
            await updateArticleTranslation(article._id, translatedTitle, translatedContent);
          }
        } catch (e) {
          console.error('翻译文章失败:', e.message);
        }
      }
      
      return {
        ...article,
        translated_title: translatedTitle,
        translated_content: translatedContent,
        display_title: translatedTitle || article.title,
        has_translation: !!translatedTitle
      };
    }));
    
    res.json({ articles: articlesWithTranslation, translateEnabled });
  } catch (error) {
    console.error('获取收藏列表错误:', error);
    res.status(500).json({ error: '获取收藏列表失败' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const articleId = req.params.id;
    const article = await getArticleById(articleId);
    
    if (!article) {
      return res.status(404).json({ error: '文章不存在' });
    }
    
    if (article.user_id !== req.user.id) {
      return res.status(403).json({ error: '无权访问' });
    }
    
    const translateEnabled = await getUserTranslateEnabled(req.user.id);
    const apiKey = await getUserApiKey(req.user.id);
    const translateService = await getUserTranslateService(req.user.id);
    
    let translatedTitle = article.translated_title;
    let translatedContent = article.translated_content;
    
    if (translateEnabled && (!translatedTitle || !translatedContent)) {
      try {
        if (article.title && !translatedTitle) {
          translatedTitle = await translateText(article.title, apiKey, translateService);
        }
        if (article.content_text && !translatedContent) {
          translatedContent = await translateText(article.content_text, apiKey, translateService);
        }
        if (translatedTitle || translatedContent) {
          await updateArticleTranslation(articleId, translatedTitle, translatedContent);
        }
      } catch (e) {
        console.error('翻译文章失败:', e.message);
      }
    }
    
    const result = {
      ...article,
      id: article._id,
      title: article.title,
      translated_title: translatedTitle,
      display_title: translatedTitle || article.title,
      content: article.content_text,
      translated_content: translatedContent,
      display_content: translatedContent || article.content_text || article.content || '暂无内容',
      translate_enabled: translateEnabled,
      has_translation: !!translatedTitle
    };
    
    res.json({ article: result });
  } catch (error) {
    console.error('获取文章详情错误:', error);
    res.status(500).json({ error: '获取文章详情失败' });
  }
});

router.get('/:id/translate', authenticateToken, async (req, res) => {
  try {
    const articleId = req.params.id;
    const article = await getArticleById(articleId);
    
    if (!article) {
      return res.status(404).json({ error: '文章不存在' });
    }
    
    if (article.user_id !== req.user.id) {
      return res.status(403).json({ error: '无权访问' });
    }
    
    const apiKey = await getUserApiKey(req.user.id);
    const translateService = await getUserTranslateService(req.user.id);
    
    let translatedTitle = article.translated_title;
    let translatedContent = article.translated_content;
    
    if (!translatedTitle || !translatedContent) {
      try {
        if (article.title) {
          translatedTitle = await translateText(article.title, apiKey, translateService);
        }
        if (article.content_text) {
          translatedContent = await translateText(article.content_text, apiKey, translateService);
        }
        
        await updateArticleTranslation(articleId, translatedTitle, translatedContent);
      } catch (translateError) {
        console.error('翻译错误:', translateError);
        return res.status(500).json({ error: '翻译失败，请稍后重试' });
      }
    }
    
    res.json({
      translated_title: translatedTitle,
      translated_content: translatedContent
    });
  } catch (error) {
    console.error('翻译请求错误:', error);
    res.status(500).json({ error: '翻译请求失败' });
  }
});

router.post('/:id/read', authenticateToken, async (req, res) => {
  try {
    const articleId = req.params.id;
    const article = await getArticleById(articleId);
    
    if (!article) {
      return res.status(404).json({ error: '文章不存在' });
    }
    
    if (article.user_id !== req.user.id) {
      return res.status(403).json({ error: '无权访问' });
    }
    
    await markArticleAsRead(articleId);
    res.json({ message: '已标记为已读' });
  } catch (error) {
    console.error('标记已读错误:', error);
    res.status(500).json({ error: '标记已读失败' });
  }
});

router.post('/read-all', authenticateToken, async (req, res) => {
  try {
    await markAllAsRead(req.user.id);
    res.json({ message: '已全部标记为已读' });
  } catch (error) {
    console.error('标记全部已读错误:', error);
    res.status(500).json({ error: '标记全部已读失败' });
  }
});

router.post('/:id/favorite', authenticateToken, async (req, res) => {
  try {
    const articleId = req.params.id;
    const newValue = await toggleFavorite(articleId);
    if (newValue === null) {
      return res.status(404).json({ error: '文章不存在' });
    }
    res.json({ is_favorite: newValue });
  } catch (error) {
    console.error('收藏错误:', error);
    res.status(500).json({ error: '收藏失败' });
  }
});

module.exports = router;
