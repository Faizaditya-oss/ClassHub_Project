# PPAW — WEEK 15: Pengujian Menyeluruh, Monitoring Performa, dan Refactoring Aplikasi

## 1. Identitas Project dan Deskripsi Aplikasi
- **Nama Aplikasi:** CLASSHUB
- **Repository:** https://github.com/Faizaditya-oss/ClassHub_Project.git
- **Deskripsi Singkat:** Website profil dan informasi kelas berbasis Artificial Intelligence untuk mata kuliah UCP-PAW yang menampilkan profil kelas, daftar anggota/pengurus, kegiatan kelas, panel admin, AI Assistant berbasis database, serta bot Telegram.
- **Fungsi Utama:**
  - Halaman publik profil kelas (`/`), `/profile`, `/members`, dan `/activities`.
  - AI Assistant (`/chat` dan `POST /chat/send`) menggunakan Google Gemini API dengan grounding data kelas dari PostgreSQL.
  - Panel admin (`/admin`) dengan autentikasi session PostgreSQL untuk mengelola anggota dan kegiatan (termasuk upload foto dokumentasi).
  - Integrasi bot Telegram (notifikasi kegiatan baru dan Long Polling command).
  - Monitoring performa (`/health`, `/ready`, `/api/metrics`) dan request logging JSON terstruktur.
- **Teknologi Utama:** Node.js, Express.js, EJS, Tailwind CSS, PostgreSQL (`pg`), `express-session` (`connect-pg-simple`), `bcryptjs`, `multer`, Google Gemini API (`@google/genai`), Vitest, dan Supertest.
- **Screenshot Tampilan Aplikasi:**
  - *(Opsional: tambahkan file gambar screenshot di folder `tugas/` lalu referensikan dengan `[path]`.)*

---

## 2. Hasil Review Kode Bersama Asisten
Review kode dilakukan terhadap struktur MVC, `app.js`, `middleware/auth.js`, dan `controllers/adminActivityController.js`.

| No | File / Bagian | Temuan | Rekomendasi Perbaikan |
|---|---|---|---|
| 1 | `app.js` | Belum memiliki `X-Request-Id`, logging JSON terstruktur, dan endpoint monitoring (`/health`, `/ready`, `/api/metrics`). | Buat middleware `middleware/requestLogger.js` dan tambahkan ketiga endpoint monitoring. |
| 2 | `app.js` | Menggunakan fallback `SESSION_SECRET` hardcoded tanpa pengecekan `production` dan global error handler selalu mengirim teks polos. | Validasi `SESSION_SECRET` saat `NODE_ENV === 'production'` dan kembalikan JSON untuk error pada `/api/*` serta `/chat/send`. |
| 3 | `middleware/auth.js` | Terdapat import `pool` (`config/database`) yang tidak pernah digunakan. | Hapus import yang tidak terpakai dan tambahkan dokumentasi JSDoc. |
| 4 | `controllers/adminActivityController.js` | Menjalankan query SQL langsung dan menulis ulang helper `formatDate`/`mapActivityRow` meskipun `models/activityModel.js` sudah tersedia. | Dicatat sebagai area perbaikan lanjutan agar akses data terpusat di model. |

---

## 3. Dua Sesi Refactoring

### Refactoring Pertama: `middleware/auth.js`
- **Alasan:** Menghapus import `pool` yang tidak terpakai agar dependensi modul lebih bersih serta menambahkan dokumentasi JSDoc.
- **Sebelum:**
```javascript
const pool = require('../config/database');

const requireAdmin = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return next();
  }
  return res.redirect('/admin/login');
};
