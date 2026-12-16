const pool = require('../config/database');

const requireAdmin = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return next();
  }
  return res.redirect('/admin/login');
};

const optionalAdmin = (req, res, next) => {
  if (req.session && req.session.adminId) {
    res.locals.isAdmin = true;
    res.locals.adminName = req.session.adminName;
  }
  next();
};

module.exports = {
  requireAdmin,
  optionalAdmin
};