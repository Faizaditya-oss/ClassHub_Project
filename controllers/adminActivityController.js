const pool = require('../config/database');
const TelegramService = require('../services/telegram.service');

const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function formatDate(value) {
  if (!value) return '';
  const raw = value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value).slice(0, 10);
  const [year, month, day] = raw.split('-').map(Number);

  if (!year || !month || !day) return String(value);

  return `${day} ${INDONESIAN_MONTHS[month - 1]} ${year}`;
}

function mapActivityRow(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    date: formatDate(row.activity_date),
    rawDate: row.activity_date,
    time: row.event_time,
    location: row.location,
    description: row.description,
    image: row.image,
    status: row.status
  };
}

exports.getActivities = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, category, activity_date, event_time, location,
              description, image, status
       FROM activities
       ORDER BY activity_date DESC, id DESC`
    );

    res.render('admin/activities/index', {
      title: 'Kelola Kegiatan - CLASSHUB Admin',
      activePage: 'admin-activities',
      activities: result.rows.map(mapActivityRow),
      success: req.query.success,
      error: req.query.error
    });
  } catch (error) {
    console.error('Get activities error:', error);
    res.render('admin/activities/index', {
      title: 'Kelola Kegiatan - CLASSHUB Admin',
      activePage: 'admin-activities',
      activities: [],
      error: 'Gagal memuat data kegiatan.'
    });
  }
};

exports.getCreateActivity = (req, res) => {
  res.render('admin/activities/create', {
    title: 'Tambah Kegiatan - CLASSHUB Admin',
    activePage: 'admin-activities',
    error: null,
    formData: {}
  });
};

exports.postCreateActivity = async (req, res) => {
  const { title, category, activity_date, event_time, location, description, image, status } = req.body;

  if (!title || !category || !activity_date) {
    return res.render('admin/activities/create', {
      title: 'Tambah Kegiatan - CLASSHUB Admin',
      activePage: 'admin-activities',
      error: 'Judul, kategori, dan tanggal wajib diisi.',
      formData: req.body
    });
  }

  try {
    await pool.query(
      `INSERT INTO activities (title, category, activity_date, event_time, location, description, image, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        title,
        category,
        activity_date,
        event_time || null,
        location || null,
        description || null,
        image || null,
        status || 'Mendatang'
      ]
    );

    await TelegramService.notifyActivityCreated({
      title,
      category,
      activity_date,
      event_time,
      location,
      status: status || 'Mendatang'
    });

    res.redirect('/admin/activities?success=Kegiatan berhasil ditambahkan.');
  } catch (error) {
    console.error('Create activity error:', error);
    let errorMessage = 'Gagal menambahkan kegiatan.';
    if (error.code === '23505') {
      errorMessage = 'Judul kegiatan sudah terdaftar.';
    }
    res.render('admin/activities/create', {
      title: 'Tambah Kegiatan - CLASSHUB Admin',
      activePage: 'admin-activities',
      error: errorMessage,
      formData: req.body
    });
  }
};

exports.getEditActivity = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT id, title, category, activity_date, event_time, location,
              description, image, status
       FROM activities WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.redirect('/admin/activities?error=Kegiatan tidak ditemukan.');
    }

    res.render('admin/activities/edit', {
      title: 'Edit Kegiatan - CLASSHUB Admin',
      activePage: 'admin-activities',
      activity: mapActivityRow(result.rows[0]),
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Get edit activity error:', error);
    res.redirect('/admin/activities?error=Gagal memuat data kegiatan.');
  }
};

exports.postEditActivity = async (req, res) => {
  const { id } = req.params;
  const { title, category, activity_date, event_time, location, description, status } = req.body;
  const image = req.file ? `/uploads/activities/${req.file.filename}` : null;

  if (!title || !category || !activity_date) {
    return res.render('admin/activities/edit', {
      title: 'Edit Kegiatan - CLASSHUB Admin',
      activePage: 'admin-activities',
      activity: { id, ...req.body },
      error: 'Judul, kategori, dan tanggal wajib diisi.'
    });
  }

  try {
    await pool.query(
      `UPDATE activities
       SET title = $1, category = $2, activity_date = $3, event_time = $4, location = $5, description = $6, image = COALESCE($7, image), status = $8
       WHERE id = $9`,
      [
        title,
        category,
        activity_date,
        event_time || null,
        location || null,
        description || null,
        image,
        status || 'Mendatang',
        id
      ]
    );

    res.redirect('/admin/activities?success=Kegiatan berhasil diperbarui.');
  } catch (error) {
    console.error('Edit activity error:', error);
    let errorMessage = 'Gagal memperbarui kegiatan.';
    if (error.code === '23505') {
      errorMessage = 'Judul kegiatan sudah terdaftar.';
    }
    res.render('admin/activities/edit', {
      title: 'Edit Kegiatan - CLASSHUB Admin',
      activePage: 'admin-activities',
      activity: { id, ...req.body },
      error: errorMessage
    });
  }
};

exports.postDeleteActivity = async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('DELETE FROM activities WHERE id = $1', [id]);
    res.redirect('/admin/activities?success=Kegiatan berhasil dihapus.');
  } catch (error) {
    console.error('Delete activity error:', error);
    res.redirect('/admin/activities?error=Gagal menghapus kegiatan.');
  }
};