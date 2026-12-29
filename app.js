const express = require('express');
const path = require('path');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const pool = require('./config/database');
require('dotenv').config();

const indexRoutes = require('./routes/indexRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { requestLogger, getMetricsSnapshot } = require('./middleware/requestLogger');
const TelegramPollingService = require('./services/telegramPolling.service');

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('SESSION_SECRET wajib dikonfigurasi di environment production.');
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(requestLogger);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  store: new PgSession({
    pool: pool,
    tableName: 'session',
    createTableIfMissing: false
  }),
  secret: SESSION_SECRET || 'classhub-dev-only-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24
  }
}));

app.use((req, res, next) => {
  res.locals.session = req.session;
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'classhub',
    timestamp: new Date().toISOString(),
    uptime_seconds: Number(process.uptime().toFixed(2))
  });
});

app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      status: 'ready',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(503).json({
      status: 'not_ready',
      database: 'disconnected',
      request_id: req.requestId
    });
  }
});

app.get('/api/metrics', (req, res) => {
  res.status(200).json({
    status: 'ok',
    metrics: getMetricsSnapshot()
  });
});

app.use('/', indexRoutes);
app.use('/admin', adminRoutes);

app.use((req, res) => {
  if (req.originalUrl.startsWith('/api/') || req.headers.accept?.includes('application/json')) {
    return res.status(404).json({
      success: false,
      error: 'Endpoint tidak ditemukan.',
      request_id: req.requestId
    });
  }
  return res.status(404).render('404', {
    title: '404 - Halaman Tidak Ditemukan',
    activePage: ''
  });
});

app.use((err, req, res, next) => {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    request_id: req.requestId,
    level: 'error',
    message: err.message
  }));

  if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/chat/send')) {
    return res.status(500).json({
      success: false,
      error: 'Terjadi kesalahan pada server.',
      request_id: req.requestId
    });
  }
  return res.status(500).send('Terjadi kesalahan pada server.');
});

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`CLASSHUB berjalan di http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
    TelegramPollingService.startPolling();
  });

  const shutdown = async (signal) => {
    console.log(`Menerima ${signal}, menghentikan aplikasi...`);
    await TelegramPollingService.stopPolling();
    server.close(() => {
      pool.end().catch(() => {}).finally(() => process.exit(0));
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = app;
