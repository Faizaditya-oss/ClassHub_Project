# CLASSHUB

CLASSHUB adalah website profil dan informasi kelas berbasis Artificial Intelligence untuk kelas UCP-PAW. Aplikasi ini menampilkan profil kelas, daftar anggota/pengurus, dan kegiatan kelas, dilengkapi panel admin untuk mengelola data, AI Assistant yang menjawab pertanyaan berdasarkan data kelas di database, bot Telegram untuk notifikasi dan command ringkas, serta monitoring performa dan request logging.

## Fitur Utama

- Halaman profil kelas (visi, misi, pengurus, statistik, media sosial).
- Daftar anggota kelas beserta peran, bidang, dan foto.
- Daftar kegiatan kelas dengan gambar dokumentasi, filter status, dan detail.
- AI Assistant (ClassHub AI) yang menjawab pertanyaan seputar kelas menggunakan data aktual dari database.
- Panel admin dengan autentikasi untuk mengelola anggota dan kegiatan.
- Upload gambar dokumentasi kegiatan (JPG/PNG/WEBP/GIF, maks. 5MB) ke penyimpanan lokal.
- Notifikasi Telegram otomatis ke admin saat kegiatan baru berhasil dibuat.
- Bot Telegram dengan Long Polling dan command `/start`, `/profil`, `/kegiatan`, `/anggota`, `/status`.
- Request logging JSON terstruktur (`X-Request-Id`, `response_time_ms`) dan endpoint monitoring (`/health`, `/ready`, `/api/metrics`).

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
ClassHub_Project/
├── app.js                         # Entry point Express, session, monitoring, routing, start/stop polling
├── package.json
├── .env.example                   # Contoh nama environment variable tanpa nilai rahasia
├── config/
│   ├── database.js                # Koneksi pool PostgreSQL
│   └── gemini.js                  # Konfigurasi model Gemini dan fallback
├── controllers/                   # Handler request (halaman publik, chat, admin, auth admin)
├── models/                        # Akses data: activityModel, memberModel, classModel, chatModel
├── services/
│   ├── context.service.js         # Menyusun konteks data kelas dari database untuk AI
│   ├── gemini.service.js          # Integrasi Google Gemini API
│   ├── telegram.service.js        # Konfigurasi Bot API, kirim pesan, notifikasi, otorisasi admin
│   └── telegramPolling.service.js # Long Polling, routing command, retry/backoff
├── middleware/
│   ├── auth.js                    # requireAdmin / optionalAdmin
│   ├── requestLogger.js           # X-Request-Id, log JSON, dan metrik p50/p95/p99
│   ├── upload.js                  # Upload gambar kegiatan (multer)
│   └── validateChatInput.js       # Validasi input chat
├── routes/                        # Definisi route publik, chat, dan admin
├── scripts/
│   ├── e2e-test.js                # Script pengujian End-to-End otomatis (HTTP)
│   └── load-test.js               # Script uji beban (p50, p95, p99, RPS)
├── views/                         # Template EJS (publik, chat, admin, partials)
├── public/                        # Aset statis (CSS, JS, upload gambar)
├── database/
│   ├── schema.sql                 # Skema tabel PostgreSQL
│   ├── seed.sql                   # Data contoh
│   └── init.js                    # Inisialisasi database
├── tests/                         # Unit & integration test (Vitest)
├── tugas/                         # Dokumentasi tugas mingguan (week11 - week15)
└── uml/                           # Diagram UML
