# Classhub_Project — Panduan Implementasi AI Agent

Dokumen ini menjadi **aturan kerja dan acuan implementasi** bagi AI Agent yang mengerjakan integrasi Telegram Bot pada `Classhub_Project`. AI Agent wajib membaca dokumen ini sebelum memeriksa, mengubah, atau menambahkan kode.

> **Tujuan utama:** menghubungkan aplikasi web dengan Telegram Bot API melalui backend, mengirim notifikasi setelah proses bisnis berhasil, menyediakan minimal satu command yang membaca atau memproses data aplikasi, serta menerima command menggunakan mekanisme **Long Polling**.

---

## 1. Ruang Lingkup Pekerjaan

Implementasikan integrasi Telegram dengan aplikasi web yang sudah tersedia. Pekerjaan mencakup:

1. Menghubungkan backend dengan Telegram Bot API.
2. Mengirim notifikasi Telegram kepada admin setelah proses bisnis berhasil disimpan/diproses oleh aplikasi.
3. Membuat minimal satu Telegram Bot Command yang mengambil atau memproses data nyata dari backend/aplikasi.
4. Menggunakan Long Polling untuk menerima pesan dan command Telegram.
5. Membatasi command administratif kepada admin atau pengguna yang diizinkan.
6. Menguji skenario keberhasilan dan kegagalan integrasi.
7. Mendokumentasikan hasil implementasi pada `tugas/week14-tugas.md`.

**Jangan mengganti atau membangun ulang aplikasi dari awal.** Integrasikan fitur ke struktur project yang sudah ada.

---

## 2. Aturan Wajib untuk AI Agent

### 2.1 Pahami project sebelum mengubah kode

Sebelum melakukan implementasi:

- Periksa struktur folder dan file project.
- Baca `package.json` atau file konfigurasi dependency yang sesuai dengan stack project.
- Identifikasi framework, bahasa pemrograman, entry point backend, sistem routing, pola controller/service/repository, serta mekanisme database yang digunakan.
- Temukan proses bisnis yang benar-benar sudah berjalan dan menghasilkan perubahan data.
- Identifikasi cara menjalankan aplikasi, menjalankan migrasi, dan menjalankan test.
- Ikuti pola penamaan, struktur folder, gaya kode, dan library yang telah digunakan project.

Jangan mengasumsikan nama tabel, model, endpoint, field, framework, atau dependency. Pastikan semuanya berdasarkan kode yang benar-benar ada di repository.

### 2.2 Jaga perubahan tetap terarah

- Utamakan perubahan sekecil mungkin dan fokus pada integrasi Telegram.
- Gunakan kembali fungsi, model, service, dan konfigurasi yang sudah tersedia apabila sesuai.
- Jangan menghapus, mengganti, atau merombak fitur yang tidak berkaitan dengan tugas ini.
- Jangan membuat data dummy sebagai pengganti data aplikasi pada command.
- Jangan membuat command yang hanya memberikan balasan statis untuk memenuhi ketentuan pengambilan data.
- Jangan mengirim notifikasi dari frontend/browser. Seluruh komunikasi dengan Telegram Bot API harus dilakukan melalui backend.
- Jangan menyatakan implementasi berhasil sebelum menjalankan pemeriksaan dan pengujian yang relevan.
- Jika menemukan masalah pada kode yang sudah ada, jelaskan dampaknya dan lakukan perbaikan hanya bila diperlukan untuk integrasi ini.

### 2.3 Alur kerja yang harus diikuti

1. Audit struktur dan alur proses bisnis project.
2. Tentukan satu proses bisnis yang paling sesuai sebagai pemicu notifikasi.
3. Tentukan minimal satu command yang relevan dengan data aplikasi.
4. Rancang integrasi sesuai arsitektur yang sudah digunakan.
5. Implementasikan konfigurasi rahasia, pengiriman notifikasi, command handler, otorisasi admin, dan Long Polling.
6. Jalankan aplikasi serta pengujian.
7. Perbaiki error yang ditemukan dan ulangi pengujian.
8. Buat atau perbarui `tugas/week14-tugas.md` sesuai hasil nyata.
9. Berikan ringkasan file yang diubah, cara menjalankan, hasil pengujian, serta hal yang masih membutuhkan konfigurasi manual.

---

## 3. Integrasi Telegram dengan Aplikasi Web

### 3.1 Ketentuan arsitektur

- Backend menjadi satu-satunya komponen aplikasi yang berkomunikasi dengan Telegram Bot API.
- Token bot dan kredensial Telegram lainnya hanya boleh dibaca oleh backend dari environment variable atau mekanisme konfigurasi rahasia yang sudah digunakan project.
- Frontend tidak boleh menerima atau menyimpan bot token.
- Gunakan library Telegram yang kompatibel dengan stack project apabila memang diperlukan. Periksa dependency yang sudah tersedia sebelum menambahkan library baru.
- Pisahkan tanggung jawab integrasi Telegram ke modul/service/handler yang sesuai dengan pola project. Hindari menumpuk seluruh logika Telegram di route atau controller proses bisnis.

Gambaran alur yang diharapkan:

```text
Pengguna melakukan proses bisnis di web
                |
                v
        Backend memvalidasi data
                |
                v
       Proses bisnis dijalankan
                |
                v
       Data berhasil disimpan
                |
                v
     Backend memicu notifikasi Telegram
                |
                v
        Telegram Bot API mengirim pesan
                |
                v
          Admin menerima notifikasi
```

### 3.2 Pemilihan proses bisnis

Pilih minimal satu proses bisnis yang memang tersedia pada `Classhub_Project` dan menghasilkan perubahan data, misalnya pembuatan, pendaftaran, transaksi, atau aktivitas lain yang relevan.

AI Agent wajib:

- Menelusuri alur proses bisnis dari route/controller sampai operasi penyimpanan data.
- Menggunakan data aktual dari hasil proses tersebut untuk membentuk pesan notifikasi.
- Menentukan titik pemicu setelah operasi bisnis dinyatakan berhasil.
- Memastikan notifikasi tidak dikirim ketika validasi gagal, penyimpanan gagal, atau transaksi database dibatalkan.

### 3.3 Waktu pengiriman notifikasi

Notifikasi **hanya boleh dipicu setelah proses bisnis berhasil diproses**.

- Untuk operasi database biasa, kirim/picu notifikasi setelah operasi penyimpanan berhasil.
- Untuk operasi yang menggunakan database transaction, kirim/picu notifikasi setelah transaction commit berhasil, bukan ketika transaction masih berlangsung.
- Kegagalan pengiriman Telegram tidak boleh membuat proses bisnis yang sudah berhasil menjadi gagal atau dibatalkan.
- Tangani kegagalan notifikasi secara terpisah: catat error secara aman, tampilkan status/log yang sesuai untuk developer, dan jangan mencetak token atau kredensial.
- Jangan mengirim notifikasi ganda akibat satu proses bisnis yang sama. Perhatikan lokasi pemanggilan service, retry, dan kemungkinan pemrosesan ulang.

### 3.4 Isi pesan notifikasi

Pesan harus mudah dibaca dan memuat informasi yang relevan dengan proses bisnis. Ambil nilai dari data aktual, bukan contoh atau nilai hardcode.

Contoh format ilustrasi:

```text
NOTIFIKASI AKTIVITAS BARU

Nomor: ORD-001
Nama: Budi
Produk: Kaos Polos
Jumlah: 2
Total: Rp100.000

Status: Berhasil dibuat
```

Sesuaikan judul, atribut, dan format pesan dengan proses bisnis nyata di `Classhub_Project`. Jangan menampilkan data sensitif yang tidak dibutuhkan admin.

---

## 4. Implementasi Telegram Bot Command

### 4.1 Ketentuan minimum

- Implementasikan **minimal satu command** selain mengandalkan balasan statis.
- Command harus mengambil atau memproses data aktual dari backend/aplikasi.
- Command harus memiliki handler yang jelas dan memberikan respons ketika command dikenali.
- Command harus relevan dengan fitur dan model data `Classhub_Project`.
- Validasi input command dan tangani kondisi data kosong maupun kesalahan saat mengambil data.

Jangan langsung menggunakan contoh `/stok` apabila project tidak memiliki fitur atau data stok. Pilih command berdasarkan fitur yang benar-benar tersedia.

### 4.2 Contoh command

Contoh berikut hanya referensi. AI Agent harus menyesuaikannya dengan domain aplikasi.

| Command | Kegunaan | Ketentuan |
|---|---|---|
| `/start` | Menampilkan salam, identitas bot, dan daftar command | Boleh menjadi command bantuan, tetapi bukan satu-satunya implementasi command yang memenuhi tugas |
| `/stok` | Menampilkan stok produk | Gunakan hanya jika aplikasi memiliki data stok |
| `/pesanan` | Menampilkan ringkasan pesanan | Gunakan hanya jika aplikasi memiliki data pesanan |
| `/status` | Menampilkan ringkasan status data/proses | Harus membaca status dari backend |

Untuk command yang dipilih, dokumentasikan format penggunaan, sumber data, dan contoh respons yang sesuai dengan data aplikasi.

### 4.3 Sumber data command

Command tidak boleh mengambil data dari array contoh atau data yang ditulis langsung di handler. Gunakan lapisan akses data yang sudah dimiliki project, seperti service, repository, model, atau query database yang sesuai.

Pastikan:

- Query hanya mengambil field yang diperlukan.
- Hasil ditampilkan dengan format yang mudah dibaca.
- Jika tidak ada data, bot memberikan pesan yang informatif.
- Error database/API ditangani tanpa membocorkan detail internal atau kredensial.

---

## 5. Keamanan dan Pembatasan Admin

### 5.1 Environment variable

Gunakan mekanisme environment variable yang sesuai dengan project. Nama berikut dapat digunakan sebagai acuan apabila belum ada konvensi lain:

```env
TELEGRAM_BOT_TOKEN=isi_token_bot_di_environment
TELEGRAM_ADMIN_CHAT_ID=isi_chat_id_admin
TELEGRAM_ADMIN_USER_IDS=isi_telegram_user_id_admin
TELEGRAM_POLLING_ENABLED=false
```

Ketentuan:

- Sesuaikan nama variabel dan format daftar admin dengan implementasi yang dipilih, lalu dokumentasikan secara konsisten.
- Token bot tidak boleh ditulis langsung di source code, frontend, README publik, screenshot, atau file dokumentasi hasil.
- Jangan pernah meminta pengguna menempelkan token ke source code atau mengirimkannya ke repository.
- Tambahkan `.env` ke `.gitignore` jika belum tercantum.
- Perbarui `.env.example` hanya dengan nama variabel dan placeholder, tanpa nilai rahasia yang sesungguhnya.
- Pastikan environment variable wajib divalidasi saat fitur Telegram diaktifkan. Berikan pesan error konfigurasi yang jelas tetapi tidak menampilkan nilainya.

`TELEGRAM_ADMIN_CHAT_ID` digunakan sebagai tujuan pengiriman notifikasi. Untuk membatasi command administratif, verifikasi identitas pengirim berdasarkan Telegram numeric user ID (`from.id`) terhadap daftar admin yang diizinkan. Jangan mengandalkan username Telegram karena username dapat berubah.

### 5.2 Otorisasi command

- Tentukan command mana yang bersifat administratif.
- Tolak pengguna yang tidak terdaftar sebagai admin untuk command administratif.
- Kirim respons penolakan yang singkat dan tidak membocorkan data aplikasi.
- Lakukan pemeriksaan otorisasi pada backend/handler sebelum mengambil atau mengubah data administratif.
- Jangan menganggap pengguna sebagai admin hanya karena command dikirim ke bot atau karena nama/username-nya terlihat dikenal.

---

## 6. Penggunaan Long Polling

### 6.1 Ketentuan

Gunakan mekanisme **Long Polling** melalui Telegram Bot API untuk menerima update, pesan, dan command.

Alur yang diharapkan:

```text
Backend memulai satu polling worker
                |
                v
       Memanggil Telegram getUpdates
                |
                v
       Menerima update/pesan baru
                |
                v
       Meneruskan update ke handler
                |
                v
       Validasi command dan identitas pengguna
                |
                v
       Mengambil/memproses data aplikasi
                |
                v
       Mengirim respons melalui Telegram Bot API
```

### 6.2 Aturan implementasi polling

- Gunakan `getUpdates` atau mekanisme Long Polling dari library Telegram yang dipilih.
- Jalankan polling melalui backend, bukan browser/frontend.
- Pastikan hanya ada **satu proses polling aktif untuk satu bot token**.
- Jangan menjalankan polling berulang setiap kali route web dipanggil atau setiap kali modul di-import.
- Cegah worker ganda ketika server development melakukan reload atau ketika fungsi inisialisasi dipanggil lebih dari sekali.
- Periksa dan nonaktifkan webhook lama jika konfigurasi sebelumnya menggunakan webhook dan perpindahan ke Long Polling memang diperlukan. Jangan mengaktifkan webhook dan `getUpdates` secara bersamaan untuk bot yang sama.
- Tangani error jaringan/API dengan logging aman dan strategi retry/backoff yang wajar.
- Proses update berdasarkan `update_id`/offset sesuai mekanisme Telegram agar update tidak diproses berulang tanpa alasan.
- Tangani sinyal penghentian aplikasi (misalnya `SIGINT`/`SIGTERM`) agar polling dapat dihentikan secara terkontrol apabila runtime mendukungnya.
- Jangan membuat loop polling kedua sebagai solusi ketika polling pertama mengalami error. Pulihkan worker yang sama sesuai lifecycle aplikasi.

### 6.3 Cara menjalankan polling

Ikuti struktur dan script project yang sudah ada. Jika diperlukan, pisahkan proses web server dan polling worker agar lifecycle keduanya jelas. Jika polling dijalankan dalam proses backend yang sama, pastikan inisialisasinya hanya terjadi sekali.

Gunakan `TELEGRAM_POLLING_ENABLED` atau konfigurasi sejenis agar polling dapat diaktifkan/nonaktifkan dengan jelas. Tentukan perilaku default yang aman dan dokumentasikan cara menjalankannya.

> **Catatan:** Long Polling dapat digunakan pada lingkungan lokal tanpa endpoint webhook publik dengan HTTPS. Webhook merupakan alternatif, tetapi bukan mekanisme yang diminta untuk implementasi ini.

---

## 7. Pengujian Integrasi

AI Agent wajib melakukan pengujian yang dapat dijalankan di lingkungan project. Jangan mengklaim pengujian berhasil apabila hanya melakukan pemeriksaan kode tanpa menjalankan aplikasi atau test yang relevan.

### 7.1 Skenario wajib

| No. | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Backend dan polling dijalankan dengan konfigurasi valid | Server berjalan dan hanya satu polling worker aktif |
| 2 | Proses bisnis berhasil dilakukan melalui web | Data tersimpan dan admin menerima notifikasi yang sesuai |
| 3 | Validasi proses bisnis gagal | Tidak ada notifikasi sukses yang dikirim |
| 4 | Penyimpanan/transaksi database gagal | Tidak ada notifikasi sukses yang dikirim |
| 5 | Telegram API gagal atau tidak dapat diakses saat notifikasi dikirim | Proses bisnis yang sudah berhasil tetap berhasil; error notifikasi ditangani secara aman |
| 6 | Admin menjalankan command yang dibuat | Bot mengambil data aktual aplikasi dan mengirim respons yang benar |
| 7 | Pengguna non-admin menjalankan command administratif | Akses ditolak dan data administratif tidak diberikan |
| 8 | Command tidak dikenal atau formatnya tidak sesuai | Bot memberikan respons bantuan/error yang sesuai atau mengabaikannya secara terkontrol |
| 9 | Tidak ada data yang sesuai dengan command | Bot memberikan informasi bahwa data tidak ditemukan/kosong |
| 10 | Aplikasi dihentikan | Polling berhenti secara terkontrol dan tidak meninggalkan worker ganda |

### 7.2 Pemeriksaan tambahan

- Pastikan bot token tidak muncul pada source code, log, respons HTTP, atau hasil commit.
- Pastikan notifikasi tidak terkirim sebelum proses bisnis berhasil.
- Pastikan satu kejadian bisnis tidak menghasilkan notifikasi ganda.
- Pastikan command menggunakan data backend, bukan data frontend atau data hardcode.
- Pastikan aplikasi web tetap dapat digunakan ketika Telegram sedang tidak tersedia.
- Jalankan lint, test, build, atau pemeriksaan lain yang memang disediakan project.

Jika pengujian membutuhkan token, chat ID, database, atau layanan eksternal yang belum tersedia, jangan mengarang hasil. Catat pengujian yang belum dapat dilakukan, alasannya, dan langkah yang perlu dilakukan pengguna.

---

## 8. Dokumentasi Hasil Implementasi

Buat atau perbarui file berikut di repository:

```text
tugas/week14-tugas.md
```

Dokumentasi harus berisi hasil implementasi yang benar-benar dilakukan dan minimal mencakup bagian berikut.

### 8.1 Pembuatan Bot

- Nama bot dan username bot.
- Screenshot bot yang telah dibuat melalui BotFather.
- Jangan menyertakan token bot pada screenshot atau teks dokumentasi.

### 8.2 Konfigurasi

- Penjelasan cara menyiapkan environment variable.
- Daftar nama variabel yang diperlukan beserta kegunaannya.
- Lokasi file konfigurasi contoh, misalnya `.env.example` jika digunakan.
- Penegasan bahwa token dan kredensial asli tidak dicantumkan.

### 8.3 Notifikasi

- Jelaskan proses bisnis yang dipilih sebagai pemicu notifikasi.
- Jelaskan kapan notifikasi dikirim dalam alur proses bisnis.
- Sertakan screenshot proses bisnis pada aplikasi web.
- Sertakan screenshot notifikasi yang diterima melalui Telegram.
- Pastikan data pada screenshot tidak memuat rahasia atau informasi sensitif yang tidak diperlukan.

### 8.4 Bot Command

- Tuliskan command yang diimplementasikan dan kegunaannya.
- Jelaskan data aplikasi yang dibaca/diproses oleh command.
- Sertakan screenshot command yang dijalankan dan respons bot.
- Sertakan bukti pembatasan akses admin apabila command bersifat administratif.

### 8.5 Pengujian

- Tuliskan skenario pengujian, langkah, hasil aktual, dan statusnya.
- Sertakan screenshot atau bukti pengujian yang relevan.
- Jelaskan kendala yang ditemukan dan perbaikan yang dilakukan.
- Bedakan pengujian yang berhasil, gagal, dan belum dapat dilakukan.

Jangan membuat screenshot palsu, hasil pengujian fiktif, atau klaim bahwa bot sudah berjalan apabila belum diverifikasi.

---

## 9. Kriteria Penyelesaian (Definition of Done)

Pekerjaan dinyatakan selesai apabila seluruh poin yang relevan berikut telah dipenuhi:

- [ ] AI Agent telah memahami struktur dan alur aplikasi yang sudah ada.
- [ ] Backend terhubung ke Telegram Bot API menggunakan konfigurasi environment.
- [ ] Minimal satu proses bisnis nyata memicu notifikasi setelah proses berhasil.
- [ ] Kegagalan Telegram tidak membatalkan proses bisnis yang sudah berhasil.
- [ ] Minimal satu command mengambil atau memproses data aktual aplikasi.
- [ ] Command yang dikenali mendapatkan respons yang sesuai.
- [ ] Command administratif dibatasi untuk admin/pengguna yang diizinkan.
- [ ] Penerimaan command menggunakan Long Polling.
- [ ] Dipastikan hanya ada satu polling worker aktif untuk satu bot token.
- [ ] Skenario keberhasilan dan kegagalan penting telah diuji atau keterbatasannya didokumentasikan.
- [ ] Token dan kredensial tidak masuk ke repository.
- [ ] Dokumentasi `tugas/week14-tugas.md` telah dibuat/diperbarui berdasarkan hasil nyata.
- [ ] Cara konfigurasi dan menjalankan integrasi telah dijelaskan.

---

## 10. Format Laporan Akhir AI Agent

Setelah implementasi, sampaikan laporan akhir dengan struktur berikut:

1. **Ringkasan:** fitur Telegram yang berhasil dibuat.
2. **Proses bisnis:** proses yang memicu notifikasi dan titik pengirimannya.
3. **Bot command:** command yang tersedia, fungsi, dan sumber datanya.
4. **Long Polling:** lokasi inisialisasi, cara menjalankan, dan cara memastikan tidak ada worker ganda.
5. **File berubah:** daftar file yang dibuat/diubah beserta fungsi singkatnya.
6. **Konfigurasi:** environment variable yang harus diisi pengguna, tanpa menampilkan nilai rahasia.
7. **Pengujian:** skenario dan hasil aktual, termasuk yang belum dapat diuji.
8. **Dokumentasi:** konfirmasi lokasi `tugas/week14-tugas.md` dan bagian yang telah dilengkapi.
9. **Langkah menjalankan:** perintah yang sesuai dengan script dan stack project yang benar-benar ditemukan.

Jangan menuliskan klaim, screenshot, maupun hasil pengujian yang belum benar-benar dilakukan.

---

## 11. Prinsip Utama

**Pertahankan aplikasi yang sudah ada, integrasikan Telegram melalui backend, gunakan data nyata, jaga kredensial, kirim notifikasi hanya setelah proses bisnis berhasil, batasi akses admin, dan pastikan Long Polling hanya berjalan satu kali untuk satu bot token.**

Apabila terdapat perbedaan antara contoh di dokumen ini dan struktur aktual `Classhub_Project`, ikuti implementasi aktual project selama seluruh ketentuan tugas dan prinsip keamanan tetap terpenuhi. Dokumentasikan keputusan teknis yang penting.
