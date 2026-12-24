# Laporan Integrasi Telegram Bot (Week 14)

## 1. Identitas

* **Nama / NIM:** Sulthan Awaliya Firmansyah (20240140087), Faiz Aditya (20240140065), Sehabidha Maulana, Andhika Rizki, M Raihan
* **Tautan Repository:** https://github.com/Faizaditya-oss/ClassHub_Project
* **Tanggal Implementasi:** 24 Desember 2026
* **Bot Telegram:** `@MyClasshubBot` (nama tampilan: `ClasshubBot`)
* **Stack:** Node.js, Express, EJS, PostgreSQL (`pg`)

## 2. Pembuatan Bot

Bot dibuat melalui BotFather dan diverifikasi melalui Telegram Bot API `getMe` dengan hasil `ok: true`, username `@MyClasshubBot`, dan nama `ClasshubBot`.

Token bot dicatat hanya pada file `.env` lokal yang sudah masuk `.gitignore`. Token tidak ditulis pada source code, dokumentasi, maupun `.env.example`. Screenshot BotFather belum dilampirkan pada laporan ini karena tangkapan layar harus diambil langsung dari akun Telegram pemilik bot.
![alt text](image.png)
## 3. Konfigurasi

Tambahkan variabel berikut pada `.env`:

```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_ADMIN_CHAT_ID=your_admin_chat_id
TELEGRAM_ADMIN_USER_IDS=123456789
TELEGRAM_POLLING_ENABLED=true
```

Keterangan:

* `TELEGRAM_BOT_TOKEN`: token bot dari BotFather. Hanya dibaca oleh backend.
* `TELEGRAM_ADMIN_CHAT_ID`: chat ID admin tujuan notifikasi kegiatan baru.
* `TELEGRAM_ADMIN_USER_IDS`: daftar numeric user ID Telegram admin, dipisahkan koma. Digunakan untuk otorisasi command `/kegiatan` berdasarkan `from.id`.
* `TELEGRAM_POLLING_ENABLED`: `true` untuk mengaktifkan Long Polling, `false` untuk menonaktifkannya.

Contoh nama variabel tanpa nilai rahasia tersedia di `.env.example`. File `.env` tetap di-ignore oleh Git.

Pada kondisi saat ini, token bot sudah diisi di `.env` lokal, tetapi `TELEGRAM_ADMIN_CHAT_ID` dan `TELEGRAM_ADMIN_USER_IDS` masih kosong serta `TELEGRAM_POLLING_ENABLED=false`. Keduanya perlu diisi manual sebelum polling dan notifikasi live dijalankan.

## 4. Proses Bisnis dan Notifikasi

Proses bisnis yang dipilih sebagai pemicu notifikasi adalah **pembuatan kegiatan baru oleh admin** melalui form `POST /admin/activities/create`.

Alur implementasi:

1. `controllers/adminActivityController.js` memvalidasi input `title`, `category`, dan `activity_date`.
2. Jika validasi gagal, controller berhenti dan tidak mengirim notifikasi.
3. Jika validasi lolos, backend menjalankan `INSERT INTO activities`.
4. Jika `INSERT` gagal, controller masuk ke blok error dan tidak mengirim notifikasi.
5. Setelah `INSERT` berhasil, controller memanggil `TelegramService.notifyActivityCreated()`.
6. `services/telegram.service.js` membentuk pesan dari data kegiatan aktual lalu mengirimkannya ke `TELEGRAM_ADMIN_CHAT_ID` melalui Telegram Bot API.
7. Kegagalan pengiriman Telegram ditangkap dan dicatat secara aman; proses penyimpanan kegiatan tetap dianggap berhasil dan admin tetap diarahkan ke halaman daftar kegiatan.

Format notifikasi:

```text
NOTIFIKASI KEGIATAN BARU

Judul    : <judul kegiatan>
Kategori : <kategori>
Tanggal  : <tanggal>
Waktu    : <waktu atau ->
Lokasi   : <lokasi atau ->
Status   : <status>

Kegiatan berhasil disimpan oleh admin.
```
![alt text](image-2.png)

Tidak ada transaction database pada alur ini, sehingga notifikasi dipicu setelah query `INSERT` selesai tanpa error. Notifikasi hanya dipanggil satu kali pada jalur sukses sehingga tidak terjadi notifikasi ganda.

Screenshot proses bisnis di web dan screenshot notifikasi Telegram belum dapat dilampirkan karena chat ID admin belum dikonfigurasi.

## 5. Bot Command

### `/start`

* **Kegunaan:** menampilkan identitas bot dan daftar command.
* **Sumber data:** teks bantuan statis (tidak digunakan sebagai satu-satunya implementasi command).
* **Akses:** semua pengguna.

### `/kegiatan`

* **Kegunaan:** menampilkan 5 kegiatan terbaru dari database aplikasi.
* **Sumber data:** `ActivityModel.getRecent(5)` pada `models/activityModel.js` yang membaca tabel `activities`.
* **Format:** `/kegiatan` tanpa argumen tambahan.
* **Akses:** khusus admin pada `TELEGRAM_ADMIN_USER_IDS`. Pengguna non-admin mendapat balasan `Akses ditolak. Command ini hanya untuk admin.` dan data tidak diambil.
* **Kondisi data kosong:** bot membalas `Belum ada data kegiatan di database.`
* **Kesalahan database:** bot membalas pesan aman tanpa detail internal.
* **Format salah atau command tidak dikenal:** bot membalas pesan bantuan/error yang sesuai.
* **Pesan biasa bukan command:** diabaikan.

### `/profil`

* **Kegunaan:** menampilkan profil kelas (nama, nama singkat, tagline, tahun akademik, semester, ketua, wakil ketua, jumlah mahasiswa).
* **Sumber data:** `ClassModel.getInfo()` pada `models/classModel.js` yang membaca tabel `class_profiles`.
* **Akses:** semua pengguna.

### `/anggota`

* **Kegunaan:** menampilkan hingga 10 anggota pertama beserta NIM, role, dan bidang.
* **Sumber data:** `MemberModel.getAll()` pada `models/memberModel.js` yang membaca tabel `members`.
* **Akses:** khusus admin pada `TELEGRAM_ADMIN_USER_IDS`.

### `/status`

* **Kegunaan:** menampilkan ringkasan nama kelas, jumlah anggota, jumlah kegiatan, dan total mahasiswa.
* **Sumber data:** `MemberModel.getCount()`, `ActivityModel.getCount()`, dan `ClassModel.getInfo()`.
* **Akses:** khusus admin pada `TELEGRAM_ADMIN_USER_IDS`.

![alt text](image-1.png)

## 6. Long Polling

* **Lokasi:** `services/telegramPolling.service.js`.
* **Inisialisasi:** `TelegramPollingService.startPolling()` dipanggil satu kali di `app.js` setelah server `app.listen()` berhasil, hanya ketika aplikasi dijalankan langsung sebagai entry point.
* **Mekanisme:** memanggil `getUpdates` dengan Long Polling (`timeout: 25`) dan offset berdasarkan `update_id` terakhir. Webhook lama dinonaktifkan melalui `deleteWebhook` saat polling dimulai.
* **Satu worker:** `startPolling()` menolak pemanggilan kedua selama `loopPromise` masih aktif. Polling tidak dijalankan saat modul di-import sehingga route atau test tidak memicu loop baru.
* **Retry/backoff:** kegagalan jaringan/API dicatat tanpa membocorkan token, lalu worker yang sama mencoba ulang dengan backoff 1 detik hingga maksimal 30 detik. Konflik `409` dicatat secara terpisah.
* **Penghentian:** `SIGINT` dan `SIGTERM` di `app.js` memanggil `stopPolling()` untuk membatalkan request aktif, menutup server, lalu mengakhiri pool database.
* **Status lokal:** `TELEGRAM_POLLING_ENABLED=false` saat ini, sehingga polling tidak berjalan sampai admin mengaktifkannya.

## 7. Pengujian

Perintah yang dijalankan:

```bash
npm test
```

Hasil aktual: **8 test file lulus, 40 test lulus** (`vitest run`).

| No. | Skenario | Hasil Aktual | Status |
|---|---|---|---|
| 1 | Konfigurasi valid dan pemanggilan `startPolling()` berulang | Hanya satu worker dibuat; pemanggilan kedua mengembalikan `false` | Terverifikasi via unit test mock |
| 2 | Proses bisnis pembuatan kegiatan berhasil | Query `INSERT` lalu `notifyActivityCreated` dipanggil dengan data kegiatan | Terverifikasi via unit test mock |
| 3 | Validasi input kegiatan gagal | Tidak ada query dan tidak ada notifikasi | Terverifikasi via unit test |
| 4 | Penyimpanan database gagal | Tidak ada notifikasi dan controller merender error | Terverifikasi via unit test |
| 5 | Telegram API gagal saat notifikasi | Proses bisnis tetap redirect sukses; error dicatat; token tidak ada di log | Terverifikasi via unit test |
| 6 | Admin menjalankan `/kegiatan` | Command memanggil `ActivityModel.getRecent(5)` dan mengirim data aktual | Terverifikasi via unit test mock |
| 7 | Non-admin menjalankan `/kegiatan` | Akses ditolak, `ActivityModel.getRecent` tidak dipanggil | Terverifikasi via unit test |
| 8 | Command tidak dikenal / format salah | Bot memberi pesan error/bantuan; pesan biasa diabaikan | Terverifikasi via unit test |
| 9 | Data kegiatan kosong | Bot membalas informasi data kosong | Terverifikasi via unit test |
| 10 | Aplikasi dihentikan | `stopPolling()` membatalkan request aktif dan worker berhenti | Terverifikasi via unit test mock |

Pemeriksaan tambahan:

* `getMe` dengan token pada `.env` lokal berhasil: bot `@MyClasshubBot` aktif.
* `getUpdates` mengembalikan 0 update pada saat pemeriksaan, sehingga chat ID/user ID admin belum ditemukan secara otomatis.
* Token tidak tercantum pada source code, test, `.env.example`, maupun dokumentasi ini.
* `.env` tidak terdaftar di Git (`git ls-files .env` kosong).

### Belum dapat diuji live

* Pengiriman notifikasi nyata ke chat admin dan command `/kegiatan` melalui Telegram sungguhan belum dapat diuji karena `TELEGRAM_ADMIN_CHAT_ID` dan `TELEGRAM_ADMIN_USER_IDS` belum diisi.
* Screenshot BotFather, proses bisnis web, notifikasi Telegram, command bot, dan penolakan non-admin belum diambil.

Langkah manual untuk menyelesaikan pengujian live:

1. Kirim pesan `/start` ke `@MyClasshubBot` dari akun Telegram admin.
2. Ambil numeric user ID dan chat ID admin, lalu isi `TELEGRAM_ADMIN_USER_IDS` dan `TELEGRAM_ADMIN_CHAT_ID` di `.env`.
3. Set `TELEGRAM_POLLING_ENABLED=true`.
4. Jalankan `npm start`, lalu uji pembuatan kegiatan dari `/admin/activities/create` dan command `/kegiatan` dari akun admin maupun non-admin.
5. Ambil screenshot hasilnya dan lampirkan pada laporan ini.

## 8. File yang Dibuat / Diubah

* `services/telegram.service.js`: konfigurasi Telegram, pemanggilan Bot API, format dan pengiriman notifikasi, otorisasi admin.
* `services/telegramPolling.service.js`: Long Polling, routing command, penanganan error/retry, kontrol single worker.
* `controllers/adminActivityController.js`: memicu notifikasi setelah `INSERT` kegiatan berhasil.
* `app.js`: menjalankan polling setelah server siap dan menghentikannya secara terkontrol saat aplikasi berhenti.
* `.env.example`: dokumentasi nama variabel Telegram tanpa nilai rahasia.
* `tests/unit/services/telegram.service.test.js`, `tests/unit/services/telegramPolling.service.test.js`, `tests/unit/controllers/adminActivityController.test.js`: pengujian integrasi Telegram.
* `tugas/week14-tugas.md`: laporan ini.
