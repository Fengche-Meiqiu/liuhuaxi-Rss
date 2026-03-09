const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getUserByUsername, getUserById, createUser } = require('../database');

const router = express.Router();

const JWT_SECRET = 'liuhuaxi-rss-secret-key-2024';

function generateToken(user) {
  const userId = typeof user.id === 'object' ? user.id.lastInsertRowid : user.id;
  return jwt.sign({ id: userId, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: '请先登录' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.error('❌ Token 验证失败:', err.message);
      return res.status(403).json({ error: '登录已过期，请重新登录' });
    }
    const userId = typeof user.id === 'object' ? user.id.lastInsertRowid : user.id;
    req.user = { id: userId, username: user.username };
    console.log('✅ 认证通过，用户 ID:', req.user.id);
    next();
  });
}

router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: '请填写用户名和密码' });
    }
    
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: '用户名长度需要在3-20个字符之间' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: '密码长度需要至少6个字符' });
    }
    
    const existingUser = await getUserByUsername(username);
    if (existingUser) {
      return res.status(400).json({ error: '用户名已存在' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await createUser(username, hashedPassword);
    const userId = result._id || result.id;
    console.log('注册成功，用户ID:', userId);
    
    const token = generateToken({ id: userId, username });
    
    res.json({ 
      message: '注册成功',
      token,
      user: { id: userId, username }
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ error: '注册失败，请稍后重试' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: '请填写用户名和密码' });
    }
    
    const user = await getUserByUsername(username);
    if (!user) {
      return res.status(400).json({ error: '用户名或密码错误' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: '用户名或密码错误' });
    }
    
    const userId = user._id || user.id;
    const token = generateToken({ id: userId, username: user.username });
    
    res.json({ 
      message: '登录成功',
      token,
      user: { id: userId, username: user.username }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ error: '登录失败，请稍后重试' });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  const user = await getUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  res.json({ user: { id: user._id || user.id, username: user.username } });
});

module.exports = router;
module.exports.authenticateToken = authenticateToken;
