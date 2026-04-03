const express = require('express');
const jwt = require('jsonwebtoken');
const {
  ADMIN_TOKEN_COOKIE,
  getJwtSecret,
  requireApiAuth
} = require('../middleware/auth');

const router = express.Router();

function getAdminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123456'
  };
}

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const admin = getAdminCredentials();

  if (username !== admin.username || password !== admin.password) {
    return res.status(401).json({ success: false, message: '账号或密码错误' });
  }

  const token = jwt.sign(
    { username: admin.username, role: 'admin' },
    getJwtSecret(),
    { expiresIn: '8h' }
  );

  res.cookie(ADMIN_TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
    path: '/'
  });

  return res.json({
    success: true,
    data: { username: admin.username },
    message: '登录成功'
  });
});

router.post('/logout', (req, res) => {
  res.clearCookie(ADMIN_TOKEN_COOKIE, { path: '/' });
  return res.json({ success: true, message: '已退出登录' });
});

router.get('/me', requireApiAuth, (req, res) => {
  return res.json({
    success: true,
    data: { username: req.admin.username, role: req.admin.role }
  });
});

module.exports = router;
