# Tugas Week 12 — Pengujian Keamanan Input

**Project:** CLASSHUB  
**Tanggal pengujian:** 9 Desember 2026  
**Lingkungan:** server lokal Express, `POST /chat/send`  

> Catatan bukti: respons HTTP di bawah diambil langsung dari server lokal. Screenshot browser tidak dapat direkam pada sesi ini karena browser/screenshot runner tidak tersedia. Bagian bertanda **Screenshot** menunjukkan bukti yang perlu dilampirkan ketika pengujian diulang secara visual. Jangan menganggap placeholder sebagai screenshot.

## Ringkasan cakupan

Project saat ini hanya memiliki input dari chat AI. Tidak ditemukan form tambah/edit data atau fitur pencarian database. Pesan chat divalidasi, lalu diteruskan ke Gemini; chat tidak disimpan ke database. Karena itu, pengujian SQL injection lewat chat bukan pengujian query pencarian. Query baca database yang ada memakai parameter PostgreSQL (`$1`) untuk nilai dinamis.

## 2. Validasi input server-side

**Payload dan cara uji:** mengirim request HTTP langsung ke `/chat/send` (melewati validasi browser) berisi pesan kosong, angka `123`, pesan 501 karakter, dan teks biasa. Field `message` adalah teks bebas, bukan angka; angka besar tidak sesuai tipe field dan diuji sebagai nilai numerik.

**Hasil yang diamati:**

| Kasus | Status | Respons |
|---|---:|---|
| Pesan kosong | 400 | `Pesan tidak boleh kosong.` |
| Tipe angka (`123`) | 400 | `Pesan tidak boleh kosong.` |
| 501 karakter | 400 | `Pesan terlalu panjang. Maksimal 500 karakter.` |
| Pesan valid | 502 | Layanan AI tidak dapat diakses; jaringan keluar gagal |

Status 502 untuk pesan valid terjadi setelah validasi berhasil dan controller mencoba memanggil Gemini. Pesan tidak disimpan. Tidak ada respons kesalahan validasi yang hilang pada skenario invalid. Middleware `validateChatInput` melakukan pemeriksaan tipe, kosong, trim, serta batas panjang 500 karakter sebelum controller.

**Kesimpulan:** aman untuk field chat yang tersedia; validasi tetap aktif saat request dikirim langsung. Field angka/database CRUD tidak tersedia untuk diuji. **Screenshot:** lampirkan tangkapan request/response lokal untuk pesan kosong, angka, dan 501 karakter.

## 3. Sanitasi input

**Payload:** `  Rizki Ramadan  ` dan `<b>tes</b>`.

Middleware memangkas spasi luar (`trim`) sebelum controller menerima pesan. Ini mempertahankan spasi di dalam nama dan menghapus spasi pembungkus. Markup HTML tidak dihapus oleh middleware karena chat menerima teks; ia ditampilkan dengan escaping di browser. Sanitasi dan escaping adalah fungsi berbeda: trim menormalkan input, sedangkan escaping mencegah markup diproses sebagai HTML.

Nilai setelah trim untuk payload nama adalah `Rizki Ramadan`. Input markup tetap bermakna sebagai teks literal `<b>tes</b>`; output browser diubah menjadi entitas HTML saat disisipkan.

**Kesimpulan:** trim sesuai kebutuhan chat. HTML dipertahankan sebagai teks dan di-escape di sisi tampilan. **Screenshot:** bandingkan teks sebelum kirim dan bubble sesudah kirim pada halaman `/chat`.

## 4. HTML escaping

Uji pembanding konseptual untuk payload `<b>apa gitu</b> <img src=x onerror=alert(1)>`:

- EJS `<%= input %>` menghasilkan `&lt;b&gt;apa gitu&lt;/b&gt; &lt;img src=x onerror=alert(1)&gt;`. Tag terlihat sebagai teks dan event handler tidak dijalankan.
- EJS `<%- input %>` menghasilkan markup mentah `<b>apa gitu</b> <img src=x onerror=alert(1)>`. Tag tebal diproses; gambar dapat memicu handler jika sumber gagal dimuat dan kebijakan browser mengizinkan inline handler.

Template chat memakai `<%= msg.text %>`. Di klien, pesan pengguna dan balasan AI juga melalui `escapeHtml()` sebelum ditambahkan ke DOM. Tidak ditemukan penggunaan `<%- %>` untuk nilai input pengguna; pemakaian raw EJS di template yang ditemukan adalah untuk partial statis.

**Kesimpulan:** jalur tampilan chat yang diperiksa menggunakan auto-escape. Raw HTML dari input pengguna tidak aman dan tidak digunakan. **Screenshot:** lampirkan perbandingan output escaped dan raw pada demonstrasi EJS lokal yang terisolasi, tanpa memasukkan raw payload ke aplikasi publik.

## 5. SQL Injection

**Payload:** `' OR '1'='1`.

Tidak ada halaman pencarian atau endpoint query berbasis input pengguna di project saat ini. Endpoint chat mengirim teks ke layanan AI dan tidak memasukkannya ke SQL. Query baca data yang diperiksa menggunakan parameter `$1` untuk ID/limit; nama tabel/kolom statis.

Pada pengiriman percobaan ke endpoint chat, middleware menerima payload teks dan pemanggilan Gemini gagal karena jaringan lokal tidak tersedia. Responsnya bukan hasil pencarian; hal ini tidak membuktikan perilaku fitur pencarian maupun SQL injection. Tidak ada baris database yang ditulis oleh endpoint chat.

**Kesimpulan:** jalur SQL injection yang diminta tidak dapat diuji karena fitur pencarian tidak ada. Pola query berparameter yang ada mengurangi risiko injeksi pada nilai query. **Screenshot:** bila fitur pencarian ditambahkan, lampirkan hasil pencarian payload pada endpoint tersebut; jangan gunakan hasil chat sebagai bukti SQLi.

## 6. XSS

**Payload demonstrasi:** `<script>alert('XSS')</script>` (tanpa membaca atau mengirim cookie).

Pesan chat ditampilkan melalui helper `escapeHtml()` di browser dan output awal EJS menggunakan `<%= %>`. Karena itu, script akan ditampilkan sebagai teks, bukan dieksekusi pada jalur tampilan yang diperiksa. Balasan AI memakai helper escaping yang sama. Pemeriksaan ini bersifat tinjauan kode dan uji request lokal; browser tidak tersedia untuk mengamati dialog secara visual.

Tidak ditemukan header Content-Security-Policy (CSP) pada konfigurasi aplikasi. CSP dapat menjadi lapisan pertahanan tambahan, tetapi tidak menggantikan escaping. Inline script konfigurasi Tailwind yang ada perlu dipindahkan/ditangani sebelum kebijakan CSP ketat diterapkan.

**Kesimpulan:** output chat memiliki escaping; belum ada CSP. **Screenshot:** kirim payload aman di atas pada chat lokal dan lampirkan bubble yang menampilkan teks tanpa menjalankan JavaScript.

## 7. Analisis dan tindak lanjut

- Validasi server-side dan trim telah tersedia di `middleware/validateChatInput.js`.
- Query database yang memakai nilai dinamis menggunakan parameter `$1`.
- Output EJS chat memakai auto-escape; output chat pada DOM memakai helper `escapeHtml()`.
- Tidak ditemukan pencarian atau penyimpanan chat, sehingga skenario SQLi pencarian dan persistensi data invalid tidak berlaku pada fitur yang tersedia.
- CSP belum dikonfigurasi. Pertimbangkan memindahkan konfigurasi inline Tailwind lalu menambahkan CSP yang diuji terhadap seluruh aset aplikasi.
- Tidak ada perubahan kode yang diperlukan berdasarkan tinjauan jalur input yang tersedia. Screenshot visual masih perlu diambil secara lokal.

## 8. Metode dan keterbatasan

Server lokal diuji melalui HTTP langsung. Respons invalid yang teramati: 400 untuk kosong, tipe angka, dan batas panjang terlampaui. Pesan valid mencapai pemanggilan layanan Gemini, yang gagal dengan 502 karena koneksi jaringan keluar tidak tersedia; data tidak disimpan.

`npm test` belum dapat dijalankan karena paket `vitest` dan `supertest` tidak tersedia di instalasi `node_modules` pada lingkungan ini. Browser tidak tersedia untuk screenshot. Hasil dan keterbatasan tersebut dicatat agar bukti tidak menyatakan pengujian yang belum dilakukan.
