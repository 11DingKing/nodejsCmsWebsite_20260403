const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const logger = require('./utils/logger');
const { requireAdminPageAuth } = require('./middleware/auth');

const bannersRouter = require('./routes/banners');
const articlesRouter = require('./routes/articles');
const uploadRouter = require('./routes/upload');
const adminAuthRouter = require('./routes/admin-auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/admin', (req, res, next) => {
  if (req.path === '/login.html') {
    return next();
  }
  return requireAdminPageAuth(req, res, next);
});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/banners', bannersRouter);
app.use('/api/articles', articlesRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/admin', adminAuthRouter);

app.get('/article', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'article.html'));
});

app.get('/admin', requireAdminPageAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

app.get('/admin/*', (req, res, next) => {
  const requestedPath = req.params[0];
  if (requestedPath === 'login.html') {
    return next();
  }
  return requireAdminPageAuth(req, res, next);
});

app.get('/admin/*', (req, res) => {
  const filePath = path.join(__dirname, 'public', 'admin', req.params[0]);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  logger.error('服务器错误:', err.message);
  res.status(500).json({ success: false, message: '服务器内部错误' });
});

app.listen(PORT, () => {
  logger.info(`服务器启动成功，端口: ${PORT}`);
  logger.info(`访问地址: http://localhost:${PORT}`);
});
