const pool = require('../config/database');

function mapMemberRow(row) {
  return {
    id: row.id,
    name: row.name,
    nim: row.nim,
    role: row.role,
    department: row.department,
    avatar: row.avatar,
    quote: row.quote,
    featured: row.featured
  };
}

exports.getMembers = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, nim, role, department, avatar, quote, featured
       FROM members
       ORDER BY featured DESC, id ASC`
    );

    res.render('admin/members/index', {
      title: 'Kelola Anggota - CLASSHUB Admin',
      activePage: 'admin-members',
      members: result.rows.map(mapMemberRow),
      success: req.query.success,
      error: req.query.error
    });
  } catch (error) {
    console.error('Get members error:', error);
    res.render('admin/members/index', {
      title: 'Kelola Anggota - CLASSHUB Admin',
      activePage: 'admin-members',
      members: [],
      error: 'Gagal memuat data anggota.'
    });
  }
};

exports.getCreateMember = (req, res) => {
  res.render('admin/members/create', {
    title: 'Tambah Anggota - CLASSHUB Admin',
    activePage: 'admin-members',
    error: null,
    formData: {}
  });
};

exports.postCreateMember = async (req, res) => {
  const { name, nim, role, department, avatar, quote, featured } = req.body;

  if (!name || !nim || !role) {
    return res.render('admin/members/create', {
      title: 'Tambah Anggota - CLASSHUB Admin',
      activePage: 'admin-members',
      error: 'Nama, NIM, dan Role wajib diisi.',
      formData: req.body
    });
  }

  try {
    await pool.query(
      `INSERT INTO members (name, nim, role, department, avatar, quote, featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        name,
        nim,
        role,
        department || null,
        avatar || null,
        quote || null,
        featured === 'on' ? true : false
      ]
    );

    res.redirect('/admin/members?success=Anggota berhasil ditambahkan.');
  } catch (error) {
    console.error('Create member error:', error);
    let errorMessage = 'Gagal menambahkan anggota.';
    if (error.code === '23505') {
      errorMessage = 'NIM sudah terdaftar.';
    }
    res.render('admin/members/create', {
      title: 'Tambah Anggota - CLASSHUB Admin',
      activePage: 'admin-members',
      error: errorMessage,
      formData: req.body
    });
  }
};

exports.getEditMember = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT id, name, nim, role, department, avatar, quote, featured
       FROM members WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.redirect('/admin/members?error=Anggota tidak ditemukan.');
    }

    res.render('admin/members/edit', {
      title: 'Edit Anggota - CLASSHUB Admin',
      activePage: 'admin-members',
      member: mapMemberRow(result.rows[0]),
      error: null
    });
  } catch (error) {
    console.error('Get edit member error:', error);
    res.redirect('/admin/members?error=Gagal memuat data anggota.');
  }
};

exports.postEditMember = async (req, res) => {
  const { id } = req.params;
  const { name, nim, role, department, avatar, quote, featured } = req.body;

  if (!name || !nim || !role) {
    return res.render('admin/members/edit', {
      title: 'Edit Anggota - CLASSHUB Admin',
      activePage: 'admin-members',
      member: { id, ...req.body },
      error: 'Nama, NIM, dan Role wajib diisi.'
    });
  }

  try {
    await pool.query(
      `UPDATE members
       SET name = $1, nim = $2, role = $3, department = $4, avatar = $5, quote = $6, featured = $7
       WHERE id = $8`,
      [
        name,
        nim,
        role,
        department || null,
        avatar || null,
        quote || null,
        featured === 'on' ? true : false,
        id
      ]
    );

    res.redirect('/admin/members?success=Anggota berhasil diperbarui.');
  } catch (error) {
    console.error('Edit member error:', error);
    let errorMessage = 'Gagal memperbarui anggota.';
    if (error.code === '23505') {
      errorMessage = 'NIM sudah terdaftar.';
    }
    res.render('admin/members/edit', {
      title: 'Edit Anggota - CLASSHUB Admin',
      activePage: 'admin-members',
      member: { id, ...req.body },
      error: errorMessage
    });
  }
};

exports.postDeleteMember = async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('DELETE FROM members WHERE id = $1', [id]);
    res.redirect('/admin/members?success=Anggota berhasil dihapus.');
  } catch (error) {
    console.error('Delete member error:', error);
    res.redirect('/admin/members?error=Gagal menghapus anggota.');
  }
};