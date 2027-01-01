# PPAW — WEEK 15: Pengujian Menyeluruh, Monitoring Performa, dan Refactoring Aplikasi

## 1. Identitas Project dan Deskripsi Aplikasi
- **Nama Aplikasi:** CLASSHUB
- **Repository:** https://github.com/Faizaditya-oss/ClassHub_Project.git
- **Link Aplikasi Ter-deploy:** https://class-hub-project.vercel.app/
- **Deskripsi Singkat:** Website profil dan informasi kelas berbasis Artificial Intelligence untuk mata kuliah UCP-PAW yang menampilkan profil kelas, daftar anggota/pengurus, kegiatan kelas, panel admin, AI Assistant berbasis database, serta bot Telegram.
- **Fungsi Utama:**
  - Halaman publik profil kelas (`/`), `/profile`, `/members`, dan `/activities`.
  - AI Assistant (`/chat` dan `POST /chat/send`) menggunakan Google Gemini API dengan grounding data kelas dari PostgreSQL.
  - Panel admin (`/admin`) dengan autentikasi session PostgreSQL untuk mengelola anggota dan kegiatan (termasuk upload foto dokumentasi).
  - Integrasi bot Telegram (notifikasi kegiatan baru dan Long Polling command).
  - Monitoring performa (`/health`, `/ready`, `/api/metrics`) dan request logging JSON terstruktur.
- **Teknologi Utama:** Node.js, Express.js, EJS, Tailwind CSS, PostgreSQL (`pg`), `express-session` (`connect-pg-simple`), `bcryptjs`, `multer`, Google Gemini API (`@google/genai`), Vitest, dan Supertest.
- **Screenshot Tampilan Aplikasi:**
  - *(Opsional: tambahkan file gambar screenshot di folder `tugas/` lalu tautkan dengan sintaks gambar Markdown.)*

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
```
- **Sesudah:**
```javascript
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
```
- **Hasil:** Modul autentikasi admin menjadi lebih ringkas tanpa ketergantungan database yang tidak dibutuhkan.

### Refactoring Kedua: `app.js` dan `middleware/requestLogger.js`
- **Alasan:** Menambahkan observabilitas aplikasi (`X-Request-Id`, durasi request, log JSON aman tanpa data sensitif, metrik `p50`/`p95`/`p99`, memori proses), validasi `SESSION_SECRET` di `production`, serta endpoint `/health`, `/ready`, dan `/api/metrics`.
- **Perubahan Utama:**
  - Menambahkan `middleware/requestLogger.js` untuk mencatat setiap request dalam format JSON (`timestamp`, `request_id`, `method`, `path`, `status`, `response_time_ms`).
  - Memasang `GET /health`, `GET /ready` (mengecek `SELECT 1` ke PostgreSQL), dan `GET /api/metrics`.
  - Memperbaiki handler `404` dan `500` agar merespons JSON pada endpoint `/api/*` dan `/chat/send`.
  - Membersihkan pesan startup agar mencerminkan kondisi aplikasi terkini.
- **Hasil:** Server dapat dipantau secara real-time selama pengujian tanpa mengganggu fitur halaman publik, chat AI, maupun admin.

---

## 4. Hasil Pengujian Ulang Setelah Refactoring
- **Unit & Integration Testing (`npm test`):** `8 passed (8)` test files, `42 passed (42)` tests lulus dalam `1.64s` tanpa error baru. Log JSON terstruktur (`timestamp`, `request_id`, `method`, `path`, `status`, `response_time_ms`) tampil normal pada setiap pengujian integrasi.
- **Pengujian Manual & E2E pada `http://localhost:3000`:**
  - Halaman publik (`/`, `/profile`, `/members`, `/activities`, `/chat`) merespons `200 OK`.
  - Endpoint monitoring `/health` (`200 ok`), `/ready` (`200 ready`), dan `/api/metrics` (`200 ok`).
  - Skenario gagal terkendali: `POST /chat/send` dengan pesan kosong mengembalikan `400 Bad Request`, akses `/admin/dashboard` tanpa login dialihkan ke `/admin/login`, dan URL tidak valid menampilkan halaman `404`.
- **Status Akhir:** Seluruh fitur utama berjalan normal tanpa error baru.

---

## 5. Link Video End-to-End Testing
- **Tautan Video (Google Drive):** https://drive.google.com/drive/folders/1l6A_QKZLPPBjHCVlVUmxB3AhQQqezFSF?usp=sharing
- **Cakupan Skenario:**
  - Menjalankan server aplikasi (`npm start`).
  - Skenario berhasil: membuka `/health`, `/ready`, halaman `/`, `/profile`, `/members`, `/activities`, dan mengirim pesan valid pada `/chat`.
  - Skenario gagal/validasi ditolak: pengiriman pesan kosong pada `/chat`, akses halaman admin tanpa login (redirect ke `/admin/login`), dan halaman `404`.
  - Menampilkan log JSON `request_id` di terminal serta ringkasan metrik pada `/api/metrics`.

---

## 6. Konfigurasi dan Hasil Load Testing
- **Target URL:** `http://localhost:3000`
- **Endpoint yang Diuji:** `/health` dan `/`
- **Jumlah Request:** `200` per endpoint (total `400` request)
- **Concurrency:** `20`
- **Perintah:** `npm run loadtest` (`node scripts/load-test.js`)

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
|---|---|---|---|---|---|
| `/health` | 10.48 ms | 45.85 ms | 52.82 ms | 902.16 | 200: 200 |
| `/` | 129.57 ms | 1937.70 ms | 1999.82 ms | 63.02 | 200: 200 |

---

## 7. Analisis Log, Error, dan Kendala

| Status | Jumlah | Keterangan |
|---|---|---|
| `200 OK` | 400 | Seluruh request pengujian beban berhasil (`/health`: 200, `/`: 200). |
| `4xx` | 0 | Tidak ada client error selama load testing. |
| `5xx` | 0 | Tidak ada server error selama load testing. |
| `Timeout` | 0 | Tidak ada request yang melewati batas waktu 5000 ms. |

**Analisis Performa:**
- Endpoint `/health` mampu menangani **902,16 RPS** dengan `p95` **45,85 ms** karena hanya mengembalikan respons JSON dari memori tanpa mengakses database.
- Endpoint `/` memiliki **63,02 RPS** dengan `p95` **1937,70 ms** dan `p99` **1999,82 ms**. Latensi meningkat pada beban puncak karena setiap request `/` melakukan query ke PostgreSQL (ukuran pool default `DB_POOL_MAX = 10`) dan rendering template EJS di server, sehingga pada `concurrency = 20` sebagian request mengantre menunggu koneksi pool.
- **Status Error:** Pengujian beban berjalan tanpa error (`0` status `4xx`, `0` status `5xx`, dan `0` timeout).

---

## 8. Implementasi JSDoc
Dokumentasi JSDoc diterapkan pada fungsi penting di:
- `middleware/requestLogger.js` (`calculatePercentile`, `requestLogger`, `getMetricsSnapshot`).
- `middleware/auth.js` (`requireAdmin`, `optionalAdmin`).
- `scripts/load-test.js` (`percentile`, `sendRequest`, `runEndpointTest`).

Contoh implementasi JSDoc pada `middleware/requestLogger.js`:
```javascript
/**
 * Menghitung persentil dari daftar durasi request dalam milidetik.
 * @param {number[]} values - Array durasi request.
 * @param {number} percentile - Nilai persentil (0 hingga 100).
 * @returns {number} Nilai persentil yang dibulatkan 2 desimal.
 */
function calculatePercentile(values, percentile) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return Number(sorted[Math.max(0, index)].toFixed(2));
}
```

---

## 9. Ringkasan Perubahan `README.md`
Pembaruan pada `README.md` meliputi:
- Menambahkan bagian **Monitoring & Load Testing** yang mendokumentasikan endpoint `GET /health`, `GET /ready`, dan `GET /api/metrics` beserta tabel hasil uji beban.
- Menambahkan `middleware/requestLogger.js`, `scripts/load-test.js`, dan `scripts/e2e-test.js` pada struktur project.
- Menambahkan perintah `npm run loadtest` dan `node scripts/e2e-test.js` serta catatan bahwa `SESSION_SECRET` wajib diisi pada mode `production`.
