const express = require('express');
const path = require('path');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const pool = require('./config/database');
require('dotenv').config();

const indexRoutes = require('./routes/indexRoutes');
const adminRoutes = require('./routes/adminRoutes');
const TelegramPollingService = require('./services/telegramPolling.service');

const app = express();
const PORT = process.env.PORT || 3000;

// Konfigurasi View Engine (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session Configuration
app.use(session({
  store: new PgSession({
    pool: pool,
    tableName: 'session',
    createTableIfMissing: false
  }),
  secret: process.env.SESSION_SECRET || 'classhub-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 // 24 hours
  }
}));

// Make session available in all views
app.use((req, res, next) => {
  res.locals.session = req.session;
  next();
});

// Static Assets (Public Directory)
app.use(express.static(path.join(__dirname, 'public')));

// Routing Utama (MVC)
app.use('/', indexRoutes);
app.use('/admin', adminRoutes);

// 404 Not Found Handler
app.use((req, res) => {
  res.status(404).render('404', {
    title: '404 - Halaman Tidak Ditemukan',
    activePage: ''
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(500).send('Terjadi kesalahan pada server.');
});

// Start Server
if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(` CLASSHUB - Platform Profil & Informasi Kelas (AI)`);
    console.log(` Server berjalan di http://localhost:${PORT}`);
    console.log(` Environment      : ${process.env.NODE_ENV || 'development'}`);
    console.log(` Tahap 1          : Fondasi MVC, Tailwind, & EJS Berhasil`);
    console.log(`====================================================`);
    TelegramPollingService.startPolling();
  });

  const shutdown = async (signal) => {
    console.log(`\nMenerima ${signal}, menghentikan aplikasi...`);
    await TelegramPollingService.stopPolling();
    server.close(() => {
      pool.end().catch(() => {}).finally(() => process.exit(0));
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = app;