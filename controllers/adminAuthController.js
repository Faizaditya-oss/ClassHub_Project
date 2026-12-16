const pool = require('../config/database');
const bcrypt = require('bcryptjs');

exports.getLogin = (req, res) => {
  if (req.session && req.session.adminId) {
    return res.redirect('/admin');
  }
  res.render('admin/login', {
    title: 'Login Admin - CLASSHUB',
    activePage: 'admin',
    error: null
  });
};

exports.postLogin = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.render('admin/login', {
      title: 'Login Admin - CLASSHUB',
      activePage: 'admin',
      error: 'Username dan password wajib diisi.'
    });
  }

  try {
    const result = await pool.query(
      'SELECT id, username, password_hash, full_name FROM admin_users WHERE username = $1 AND is_active = TRUE',
      [username]
    );

    if (result.rows.length === 0) {
      return res.render('admin/login', {
        title: 'Login Admin - CLASSHUB',
        activePage: 'admin',
        error: 'Username atau password salah.'
      });
    }

    const admin = result.rows[0];
    const isValid = await bcrypt.compare(password, admin.password_hash);

    if (!isValid) {
      return res.render('admin/login', {
        title: 'Login Admin - CLASSHUB',
        activePage: 'admin',
        error: 'Username atau password salah.'
      });
    }

    await pool.query(
      'UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
      [admin.id]
    );

    req.session.adminId = admin.id;
    req.session.adminUsername = admin.username;
    req.session.adminName = admin.full_name || admin.username;

    res.redirect('/admin');
  } catch (error) {
    console.error('Login error:', error);
    res.render('admin/login', {
      title: 'Login Admin - CLASSHUB',
      activePage: 'admin',
      error: 'Terjadi kesalahan sistem. Silakan coba lagi.'
    });
  }
};

exports.getLogout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/admin/login');
  });
};

exports.getDashboard = async (req, res) => {
  try {
    const [membersCount, activitiesCount, recentActivities] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS total FROM members'),
      pool.query('SELECT COUNT(*)::int AS total FROM activities'),
      pool.query(
        `SELECT id, title, category, activity_date, status
         FROM activities
         ORDER BY activity_date DESC, id DESC
         LIMIT 5`
      )
    ]);

    res.render('admin/dashboard', {
      title: 'Dashboard Admin - CLASSHUB',
      activePage: 'admin',
      stats: {
        totalMembers: membersCount.rows[0].total,
        totalActivities: activitiesCount.rows[0].total
      },
      recentActivities: recentActivities.rows
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).render('admin/dashboard', {
      title: 'Dashboard Admin - CLASSHUB',
      activePage: 'admin',
      stats: { totalMembers: 0, totalActivities: 0 },
      recentActivities: []
    });
  }
};