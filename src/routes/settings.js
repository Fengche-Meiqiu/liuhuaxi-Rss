const express = require('express');
const { authenticateToken } = require('./auth');
const { getUserById, getUserTranslateEnabled, updateUserTranslateEnabled, getUserApiKey, updateUserApiKey, getUserTranslateService, updateUserTranslateService } = require('../database');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }
    
    const translateEnabled = await getUserTranslateEnabled(req.user.id);
    const apiKey = await getUserApiKey(req.user.id);
    const translateService = await getUserTranslateService(req.user.id);
    
    res.json({
      translate_enabled: translateEnabled,
      api_key: apiKey,
      translate_service: translateService
    });
  } catch (error) {
    console.error('获取设置错误:', error);
    res.status(500).json({ error: '获取设置失败' });
  }
});

router.put('/', authenticateToken, async (req, res) => {
  try {
    const { translate_enabled, api_key, translate_service } = req.body;
    
    if (translate_enabled !== undefined) {
      await updateUserTranslateEnabled(req.user.id, translate_enabled === true || translate_enabled === 1);
    }
    
    if (api_key !== undefined) {
      await updateUserApiKey(req.user.id, api_key);
    }
    
    if (translate_service !== undefined) {
      await updateUserTranslateService(req.user.id, translate_service);
    }
    
    res.json({ message: '设置更新成功' });
  } catch (error) {
    console.error('更新设置错误:', error);
    res.status(500).json({ error: '更新设置失败' });
  }
});

module.exports = router;
