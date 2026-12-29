/**
 * Memastikan request berasal dari admin yang sudah login.
 * Jika belum terautentikasi, pengguna diarahkan ke halaman login admin.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @param {import('express').NextFunction} next - Callback berikutnya.
 * @returns {void}
 */
const requireAdmin = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return next();
  }
  return res.redirect('/admin/login');
};

/**
 * Menyisipkan flag admin ke res.locals jika session admin aktif.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @param {import('express').NextFunction} next - Callback berikutnya.
 * @returns {void}
 */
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
