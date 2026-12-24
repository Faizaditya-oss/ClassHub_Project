# CLASSHUB

CLASSHUB adalah website profil dan informasi kelas berbasis Artificial Intelligence untuk kelas UCP-PAW. Aplikasi ini menampilkan profil kelas, daftar anggota/pengurus, dan kegiatan kelas, dilengkapi panel admin untuk mengelola data, AI Assistant yang menjawab pertanyaan berdasarkan data kelas di database, serta bot Telegram untuk notifikasi dan command ringkas.

## Fitur Utama

- Halaman profil kelas (visi, misi, pengurus, statistik, media sosial).
- Daftar anggota kelas beserta peran, bidang, dan foto.
- Daftar kegiatan kelas dengan gambar dokumentasi, filter status, dan detail.
- AI Assistant (ClassHub AI) yang menjawab pertanyaan seputar kelas menggunakan data aktual dari database.
- Panel admin dengan autentikasi untuk mengelola anggota dan kegiatan.
- Upload gambar dokumentasi kegiatan (JPG/PNG/WEBP/GIF, maks. 5MB) ke penyimpanan lokal.
- Notifikasi Telegram otomatis ke admin saat kegiatan baru berhasil dibuat.
- Bot Telegram dengan Long Polling dan command `/start`, `/profil`, `/kegiatan`, `/anggota`, `/status`.

## Stack yang Digunakan

| Kategori | Teknologi |
|---|---|
| Runtime | Node.js |
| Framework Web | Express.js |
| View Engine | EJS |
| Styling | Tailwind CSS (via CDN/aset publik) |
| Database | PostgreSQL (`pg`) |
| Session | `express-session` + `connect-pg-simple` |
| Auth Admin | `bcryptjs` |
| AI | Google Gemini API (`@google/genai`) |
| Bot Telegram | Telegram Bot API (`fetch` bawaan Node.js) + Long Polling |
| Upload File | `multer` |
| Testing | Vitest + Supertest |
| Konfigurasi | `dotenv` |

## Struktur Project

```text
UCP-PAW/
├── app.js                     # Entry point Express, session, static, routing, start/stop polling
├── package.json
├── .env.example               # Contoh nama environment variable tanpa nilai rahasia
├── config/
│   ├── database.js            # Koneksi pool PostgreSQL
│   └── gemini.js              # Konfigurasi model Gemini dan fallback
├── controllers/               # Handler request (halaman publik, chat, admin, auth admin)
├── models/                    # Akses data: activityModel, memberModel, classModel, chatModel
├── services/
│   ├── context.service.js     # Menyusun konteks data kelas dari database untuk AI
│   ├── gemini.service.js      # Integrasi Google Gemini API
│   ├── telegram.service.js    # Konfigurasi Bot API, kirim pesan, notifikasi, otorisasi admin
│   └── telegramPolling.service.js # Long Polling, routing command, retry/backoff
├── middleware/
│   ├── auth.js                # requireAdmin / optionalAdmin
│   ├── upload.js              # Upload gambar kegiatan (multer)
│   └── validateChatInput.js   # Validasi input chat
├── routes/                    # Definisi route publik, chat, dan admin
├── views/                     # Template EJS (publik, chat, admin, partials)
├── public/                    # Aset statis (CSS, JS, upload gambar)
├── database/
│   ├── schema.sql             # Skema tabel PostgreSQL
│   ├── seed.sql               # Data contoh
│   └── init.js                # Inisialisasi database
├── tests/                     # Unit & integration test (Vitest)
├── tugas/                     # Dokumentasi tugas (integrasi Telegram, dsb.)
└── uml/                       # Diagram UML
```

## Integrasi AI

- AI Assistant diakses melalui halaman `/chat`; pesan dikirim ke `POST /chat/send` dalam format JSON.
- `services/context.service.js` membaca tabel `class_profiles`, `members`, dan `activities`, lalu menyusun teks konteks.
- `services/gemini.service.js` mengirim konteks + pertanyaan ke Gemini dengan instruksi sistem agar hanya menjawab berdasarkan data konteks (tidak mengarang data di luar database) dan menolak topik di luar CLASSHUB.
- Model utama dan daftar model fallback diatur melalui `GEMINI_MODEL` dan `GEMINI_FALLBACK_MODELS`.
- Jika `GEMINI_API_KEY` belum dikonfigurasi atau Gemini gagal, endpoint mengembalikan pesan error yang aman tanpa membocorkan detail internal.

Environment variable AI:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODELS=gemini-3.5-flash-lite,gemini-3.1-flash-lite
```

## Integrasi Bot Telegram

- Bot: `@MyClasshubBot` (nama tampilan `ClasshubBot`).
- Komunikasi ke Telegram Bot API hanya dilakukan dari backend menggunakan `TELEGRAM_BOT_TOKEN`.
- Notifikasi dikirim setelah proses bisnis **pembuatan kegiatan baru oleh admin** (`POST /admin/activities/create`) berhasil melakukan `INSERT` ke database. Jika validasi atau database gagal, notifikasi tidak dikirim. Kegagalan Telegram tidak membatalkan proses bisnis yang sudah berhasil.
- Format pesan notifikasi: judul `NOTIFIKASI KEGIATAN BARU`, diikuti judul, kategori, tanggal, waktu, lokasi, dan status kegiatan.
- Command bot diterima melalui Long Polling (`getUpdates`) yang dijalankan satu worker di `app.js` setelah server siap, dan dihentikan saat `SIGINT`/`SIGTERM`.

Daftar command:

| Command | Akses | Keterangan |
|---|---|---|
| `/start` | Semua | Menampilkan identitas bot dan daftar command |
| `/profil` | Semua | Menampilkan profil kelas dari tabel `class_profiles` |
| `/kegiatan` | Admin | Menampilkan 5 kegiatan terbaru dari tabel `activities` |
| `/anggota` | Admin | Menampilkan hingga 10 anggota dari tabel `members` |
| `/status` | Admin | Menampilkan ringkasan jumlah anggota, kegiatan, dan total mahasiswa |

Environment variable Telegram:

```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_ADMIN_CHAT_ID=your_admin_chat_id
TELEGRAM_ADMIN_USER_IDS=123456789,987654321
TELEGRAM_POLLING_ENABLED=true
```

Otorisasi command admin diverifikasi berdasarkan numeric Telegram user ID (`from.id`) pada `TELEGRAM_ADMIN_USER_IDS`, bukan username.

## Daftar Endpoint

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/` | Halaman utama CLASSHUB |
| GET | `/profile` | Halaman profil kelas |
| GET | `/members` | Halaman daftar anggota kelas |
| GET | `/activities` | Halaman daftar kegiatan kelas |
| GET | `/chat` | Halaman AI Assistant |
| POST | `/chat/send` | Mengirim pesan ke AI Assistant (JSON `{ "message": "..." }`) |
| GET | `/admin/login` | Halaman login admin |
| POST | `/admin/login` | Proses login admin |
| GET | `/admin/logout` | Logout admin |
| GET | `/admin` | Dashboard admin (wajib login) |
| GET | `/admin/members` | Daftar anggota (wajib login) |
| GET | `/admin/members/create` | Form tambah anggota (wajib login) |
| POST | `/admin/members/create` | Simpan anggota baru (wajib login) |
| GET | `/admin/members/:id/edit` | Form edit anggota (wajib login) |
| POST | `/admin/members/:id/edit` | Simpan perubahan anggota (wajib login) |
| POST | `/admin/members/:id/delete` | Hapus anggota (wajib login) |
| GET | `/admin/activities` | Daftar kegiatan (wajib login) |
| GET | `/admin/activities/create` | Form tambah kegiatan (wajib login) |
| POST | `/admin/activities/create` | Simpan kegiatan baru dan kirim notifikasi Telegram (wajib login) |
| GET | `/admin/activities/:id/edit` | Form edit kegiatan (wajib login) |
| POST | `/admin/activities/:id/edit` | Simpan perubahan kegiatan termasuk upload gambar (wajib login) |
| POST | `/admin/activities/:id/delete` | Hapus kegiatan (wajib login) |

## Cara Menjalankan

1. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi database, Gemini, dan Telegram.
2. Install dependency: `npm install`
3. Inisialisasi database: `npm run db:init` (membutuhkan PostgreSQL yang berjalan).
4. Jalankan aplikasi:
   - Produksi: `npm start`
   - Development: `npm run dev`
5. Buka `http://localhost:3000`.

Script lain:

```bash
npm test               # semua test
npm run test:unit      # unit test
npm run test:integration # integration test
npm run test:coverage  # test dengan coverage
```

## Ide Pengembangan Lanjut

- Upload gambar juga pada form tambah kegiatan (saat ini edit sudah mendukung upload, create masih berupa URL).
- Halaman detail kegiatan dengan galeri dokumentasi.
- Pencarian, filter kategori/status, dan paginasi pada daftar kegiatan dan anggota.
- Manajemen multi-admin dengan peran dan hak akses berbeda.
- Rate limiting dan riwayat percakapan untuk AI Assistant.
- Streaming respons AI agar jawaban tampil bertahap.
- Webhook Telegram sebagai alternatif Long Polling untuk deployment produksi.
- Pengaturan preferensi notifikasi Telegram per admin atau per kategori kegiatan.
- Pembersihan otomatis file gambar lama yang tidak lagi dipakai di database.
- Export data anggota/kegiatan (CSV/PDF) dan laporan statistik kelas.
- Docker Compose untuk aplikasi + PostgreSQL agar setup lebih mudah.
