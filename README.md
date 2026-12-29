# LaporASA API (Backend — PAM)

> **Pemberitahuan Repositori Lanjutan (Backend Service):**
> Repositori **`0177_API_LaporASA`** ini merupakan **repositori lanjutan (pendamping backend REST API)** dari **repositori utama aplikasi mobile Android LaporASA berbasis Kotlin & Jetpack Compose** untuk Project Akhir mata kuliah **Pengembangan Aplikasi Mobile (PAM) 2026**. Aplikasi Android (UI/UX Jetpack Compose, Navigator Compose, MVVM, dan integrasi API) dikembangkan pada repositori utama, sedangkan repositori ini menampung seluruh layanan backend (**Node.js**, **Express 5**, **Sequelize**, dan **MySQL**).

REST API backend untuk aplikasi mobile **LaporASA** — layanan pelaporan aduan mahasiswa, unggah bukti digital ke penyimpanan lokal server, konsultasi anonim berbasis REST polling, log advokasi *append-only*, kontak darurat kampus, dan artikel edukasi PPKS.

- **Nama:** Nur Sidik Zainu Ahmad
- **NIM:** 20240140177
- **Program Studi:** Teknologi Informasi — Universitas Muhammadiyah Yogyakarta (UMY)
- **Repositori Backend (Lanjutan):** `0177_API_LaporASA`
- **Repositori Utama (Android):** Aplikasi Mobile LaporASA (Kotlin & Jetpack Compose)

## 1. Hubungan Repositori & Tautan Pengumpulan

- **Arsitektur Terpisah (Client–Server):**
  - **Repositori Utama (Android Client):** Menangani tampilan Jetpack Compose, navigasi antarhalaman dengan Navigator Compose, manajemen state MVVM, validasi form sisi klien, serta konsumsi JSON dari API ini.
  - **Repositori Ini (Backend API):** Menangani autentikasi JWT (Access & Refresh Token), otorisasi peran (RBAC), logika bisnis, koneksi database MySQL via Sequelize ORM, serta penyimpanan berkas bukti lokal melalui Multer.
- **Health Check Backend:** `GET http://localhost:3000/api/health`
- **Base URL API Lokal:** `http://localhost:3000/api`
- **Akses File Bukti Lokal:** `GET http://localhost:3000/uploads/evidences/<nama-file>`

> Cantumkan tautan URL repositori utama Kotlin (format `4NIMBelakang_NamaProject`), dokumen SRS, serta tautan pendukung lainnya pada bagian ini sebelum pengumpulan akhir.

## 2. Tech Stack

- **Runtime & Framework:** Node.js, Express `^5.3.0`
- **Database & ORM:** MySQL (`mysql2` `^3.27.0`), Sequelize `^6.37.8` (tanpa Room Database)
- **Autentikasi & Keamanan:** JWT (`jsonwebtoken` `^9.0.3` dengan Access Token `15m` & Refresh Token `7d` di-hash SHA-256), `bcrypt` `^6.0.0`, `cors` `^2.8.6`
- **Upload Berkas:** `multer` `^2.5.0` (`diskStorage`, format JPG/JPEG/PNG/PDF, maks. `5 MB`)
- **Konfigurasi & Development:** `dotenv` `^18.0.10`, `nodemon` `^3.1.14`

## 3. Fitur Utama & Arsitektur Backend

Arsitektur kode dipisah secara modular (`routes/` → `middlewares/` → `controller/` → `models/` → `config/` & `utils/`) dengan format response JSON seragam: `{ success: true, message, data?, meta? }` untuk sukses dan `{ success: false, message, errors? }` untuk error.

1. **Autentikasi JWT & Manajemen Sesi (`authController`)**
   - Registrasi akun mahasiswa baru (validasi format email via regex, NIM/email unik, password min. 8 karakter, hash `bcrypt` salt round `10`, generator inisial acak otomatis melalui `crypto.randomInt(10, 99)`).
   - Login menghasilkan JWT Access Token (`15m`, `expires_in: 900`) dan Refresh Token (`7d`) yang disimpan dalam bentuk hash **SHA-256** pada tabel `refresh_tokens`.
   - Pembaruan access token (`POST /api/auth/refresh`) dan pencabutan sesi saat logout (`revoked = 1`).
2. **Otorisasi Berbasis Peran / RBAC (`roleMiddleware`)**
   - Dua role: `mahasiswa` dan `satgas_bem`.
   - Pembatasan hak akses berdasarkan peran dan kepemilikan data (mahasiswa hanya mengakses aduan, bukti, pesan, dan log miliknya; staf advokasi tidak dapat membuka atau memproses kasus yang sudah diklaim staf lain pada modul aduan, pesan, dan log).
3. **Manajemen Aduan, Masking Identitas & Transaksi (`reportController`)**
   - Pembuatan kode tiket unik otomatis (`ASA-YYYY-XXXX`), penyamaran nama pelapor menjadi `Pelapor <INISIAL>` bagi `satgas_bem` jika `is_anonymous = 1`, pagination (`page`, `limit` maks. `20`), filter `status`, dan pencarian (`Op.like`).
   - Klaim kasus dan perubahan status (`verified` → `in_investigation` → `resolved` / `escalated`) dijalankan dalam `sequelize.transaction` dengan row lock (`lock: t.LOCK.UPDATE`) untuk mencegah *race condition*, sekaligus otomatis mencatat log resmi.
   - Status penanganan tidak dapat dimundurkan (`STATUS_ORDER`), serta edit/batal aduan hanya diizinkan saat status masih `submitted`.
4. **Unggah Bukti Digital Lokal (`evidenceController` & `uploadMiddleware`)**
   - Menggunakan `multer.diskStorage()` yang otomatis membuat folder `uploads/evidences` (`fs.mkdirSync(..., { recursive: true })`) dan menamai ulang berkas menjadi `evidence-<timestamp>-<random-hex><ext>`.
   - Validasi MIME type dan ekstensi (`.jpg`, `.jpeg`, `.png`, `.pdf`), batas ukuran maks. **5 MB**, serta pembersihan file fisik aman melalui `deleteFileIfExists()` yang memverifikasi jalur file tetap berada di dalam direktori `uploads`.
   - File bukti yang sudah tersimpan disajikan secara statis melalui endpoint `/uploads`.
5. **Konsultasi Anonim Berbasis REST Polling (`messageController`)**
   - Pengambilan pesan bertahap menggunakan query parameter `after=<last_message_id>` dan pencarian teks `q`.
   - *Auto-reply* sistem otomatis saat mahasiswa mengirim pesan pada laporan yang belum diklaim staf (hanya dibuat satu kali per laporan).
   - Penandaan pesan terbaca (`is_read = 1`) dan penarikan pesan secara *soft delete* (`is_deleted = 1`).
6. **Log Advokasi & Audit Trail (`logController`)**
   - Log draf (`is_draft = 1`) disembunyikan dari `mahasiswa` dan masih dapat diubah atau dihapus oleh staf pembuatnya.
   - Log resmi (`is_draft = 0`) bersifat permanen (*append-only*) — tidak dapat diubah maupun dihapus.
7. **Resource Kampus (`resourceController`)**
   - Pengelolaan CRUDS penuh untuk Kontak Darurat (`hotlines`) dan Artikel Edukasi PPKS (`articles`).
8. **Error Handling Terpusat (`errorHandler`)**
   - Menangani error Multer (`LIMIT_FILE_SIZE` → `400`), syntax JSON tidak valid (`400`), `SequelizeUniqueConstraintError` (`409`), `SequelizeValidationError` (`400`), error dengan `statusCode` khusus, dan fallback server (`500`).

## 4. Pemenuhan Ketentuan & Status Fitur (Pedoman Project Akhir PAM 2026)

Tabel berikut melacak status pemenuhan seluruh persyaratan minimal **Pedoman Project Akhir PAM 2026** serta membedakan cakupan repositori backend ini terhadap repositori utama Kotlin:

| No | Kategori Persyaratan | Implementasi / Cakupan | Status |
| :--- | :--- | :--- | :--- |
| 1 | **Authentication** | Register, login, JWT Access Token (`15m`), Refresh Token (`7d`, hash SHA-256), logout | Selesai (Backend) |
| 2 | **Authorization** | RBAC 2 peran (`mahasiswa` & `satgas_bem`) via `roleMiddleware` + validasi kepemilikan | Selesai (Backend) |
| 3 | **Navigasi & Routing** | Multi-page app menggunakan Navigator Compose | Dikelola di Repo Utama (Kotlin) |
| 4 | **State Management** | Arsitektur MVVM terpisah dari UI | Dikelola di Repo Utama (Kotlin) |
| 5 | **Tabel / Entitas Data** | **8 entitas utama berelasi** (melebihi syarat minimal 4 entitas) | Selesai (Backend) |
| 6 | **Fitur CRUDS Lengkap** | **5 fitur CRUDS penuh** (`Reports`, `Evidences`, `Advocacy Logs`, `Emergency Hotlines`, `Education Articles`) + modul `Consultation Messages` (*mark read* & *soft delete*) | Selesai (Backend) |
| 7 | **REST API Integration** | 32 endpoint `/api/*` berformat JSON untuk dikonsumsi aplikasi Android | Selesai (Backend) |
| 8 | **Database** | MySQL (`mysql2` + Laragon) dengan Sequelize ORM; **tidak menggunakan Room Database** | Selesai (Backend) |
| 9 | **File Storage** | Penyimpanan & pembacaan berkas lokal server (`uploads/evidences/` via Multer, maks. 5 MB); pembacaan/pemilihan file perangkat berada di klien Android | Selesai (Backend) |
| 10 | **UI / UX** | Antarmuka aplikasi menggunakan **Jetpack Compose** | Dikelola di Repo Utama (Kotlin) |
| 11 | **Laporan Progress GitHub** | **95 commit bertahap** lintas 3 minggu (melebihi syarat minimal 30 commit dan minimal 1 progress/minggu) | Selesai (Backend) |

## 5. Skema Database & Relasi (8 Entitas MySQL)

Seluruh model menggunakan konvensi `freezeTableName: true`, `underscored: true`, zona waktu koneksi `+07:00`, `dateStrings: true`, `typeCast: true`, serta tipe `DataTypes.TINYINT(1)` (`0`/`1`) untuk kolom flag boolean (`is_draft`, `is_auto_reply`, `is_read`, `is_deleted`, `revoked`, `is_anonymous`).

| Relasi | Kardinalitas | Foreign Key | Perilaku `onDelete` |
| :--- | :--- | :--- | :--- |
| `users` → `refresh_tokens` | `1:N` | `user_id` | `CASCADE` |
| `users` (pelapor) → `reports` | `1:N` | `reporter_id` | `CASCADE` |
| `users` (handler) → `reports` | `1:N` | `handler_id` (nullable) | `SET NULL` |
| `reports` → `evidences` | `1:N` | `report_id` | `CASCADE` |
| `reports` → `consultation_messages` | `1:N` | `report_id` | `CASCADE` |
| `users` (pengirim) → `consultation_messages` | `1:N` | `sender_id` (nullable untuk auto-reply) | `SET NULL` |
| `reports` → `advocacy_logs` | `1:N` | `report_id` | `CASCADE` |
| `users` (handler) → `advocacy_logs` | `1:N` | `handler_id` | `CASCADE` |
| `users` → `emergency_hotlines` | `1:N` | `updated_by` | `CASCADE` |
| `users` → `education_articles` | `1:N` | `author_id` | `CASCADE` |

## 6. Struktur Direktori

```text
0177_API_LaporASA/
├── config/
│   └── db.js
├── controller/
│   ├── authController.js
│   ├── evidenceController.js
│   ├── logController.js
│   ├── messageController.js
│   ├── reportController.js
│   └── resourceController.js
├── middlewares/
│   ├── authMiddleware.js
│   ├── errorHandler.js
│   ├── roleMiddleware.js
│   └── uploadMiddleware.js
├── models/
│   ├── AdvocacyLog.js
│   ├── ConsultationMessage.js
│   ├── EducationArticle.js
│   ├── EmergencyHotline.js
│   ├── Evidence.js
│   ├── RefreshToken.js
│   ├── Report.js
│   ├── User.js
│   └── index.js
├── routes/
│   ├── authRoutes.js
│   ├── evidenceRoutes.js
│   ├── logRoutes.js
│   ├── messageRoutes.js
│   ├── reportRoutes.js
│   └── resourceRoutes.js
├── seeders/
│   └── seed.js
├── uploads/
│   └── evidences/          # dibuat otomatis saat runtime oleh uploadMiddleware.js
├── utils/
│   ├── filehelper.js
│   ├── jwt.js
│   ├── masking.js
│   ├── pagination.js
│   └── response.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## 7. Cara Menjalankan di Lokal (Laragon / MySQL)

1. **Nyalakan MySQL** (misalnya melalui Laragon) dan buat database kosong bernama **`laporasa_db`**.
2. **Install dependensi:**

   ```bash
   npm install
   ```

3. **Siapkan environment variable:** salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial MySQL lokal dan isi secret JWT acak (minimal 32 karakter):

   ```env
   PORT=3000
   NODE_ENV=development

   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=laporasa_db

   JWT_ACCESS_SECRET=ganti_dengan_secret_access_minimal_32_karakter
   JWT_REFRESH_SECRET=ganti_dengan_secret_refresh_minimal_32_karakter
   JWT_ACCESS_EXPIRES_IN=15m
   JWT_REFRESH_EXPIRES_IN=7d
   ```

   > Catatan: Jangan mengunggah file `.env` ke GitHub.

4. **Jalankan seeder awal (sinkronisasi 8 tabel + data awal):**

   ```bash
   npm run seed
   ```

   Data awal yang dimasukkan (`seeders/seed.js`):
   - **Akun `satgas_bem`:** `satgas@laporasa.umy.ac.id` / `Satgas12345!` (NIM `BEM2026001`, inisial `STG-01`)
   - **Akun `mahasiswa`:** `mahasiswa@umy.ac.id` / `Mahasiswa123!` (NIM `20240140177`, inisial `NS-01`)
   - **3 Kontak Darurat:** Satgas PPKS UMY, Pos Keamanan Kampus UMY, Klinik Pratama UMY
   - **2 Artikel Edukasi PPKS**

5. **Jalankan server:**

   ```bash
   npm run dev
   ```

   Untuk mode standar tanpa hot-reload:

   ```bash
   npm start
   ```

   Verifikasi server aktif di `GET http://localhost:3000/api/health`. Saat dihubungkan dari aplikasi Android, gunakan `http://10.0.2.2:3000/api/` untuk Android Emulator atau IP Wi-Fi/hotspot laptop pada jaringan yang sama untuk perangkat fisik.

## 8. Penggunaan API & Pengujian Endpoint

### Autentikasi Bearer Token (Postman / Klien Android)
1. Kirim `POST /api/auth/login` dengan body email dan password akun uji coba (`mahasiswa` atau `satgas_bem`).
2. Ambil nilai `data.access_token` dari response JSON.
3. Sertakan header `Authorization: Bearer <access_token>` pada seluruh endpoint terlindungi.
4. Jika `access_token` kedaluwarsa (`15m`), panggil `POST /api/auth/refresh` dengan `refresh_token` aktif untuk mendapatkan access token baru tanpa login ulang.

### Contoh Request Body

**Login (`POST /api/auth/login`):**

```json
{
  "email": "mahasiswa@umy.ac.id",
  "password": "Mahasiswa123!"
}
```

**Buat Aduan (`POST /api/reports` — role `mahasiswa`):**

```json
{
  "judul": "Laporan Intimidasi di Gedung F",
  "kategori": "Perundungan",
  "tanggal_kejadian": "2026-12-20",
  "lokasi_kejadian": "Gedung F Lantai 2",
  "kronologi": "Kronologi lengkap kejadian...",
  "is_anonymous": true
}
```

**Ubah Status Aduan (`PATCH /api/reports/:id/status` — role `satgas_bem`):**

```json
{
  "status": "in_investigation",
  "notes": "Sedang tahap verifikasi saksi."
}
```

**Unggah Bukti Digital (`POST /api/evidences` — `multipart/form-data`, role `mahasiswa`):**
- `report_id`: integer ID aduan milik sendiri
- `deskripsi`: teks keterangan opsional
- `file`: berkas `.jpg`, `.jpeg`, `.png`, atau `.pdf` (maks. `5 MB`)

### Daftar Lengkap Endpoint (32 Endpoint `/api/*`)

| Grup | Method | Endpoint | Akses | Query / Catatan |
| :--- | :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/api/health` | Publik | Pemeriksaan kesehatan server |
| **Auth** | `POST` | `/api/auth/register` | Publik | Registrasi akun `mahasiswa` |
| **Auth** | `POST` | `/api/auth/login` | Publik | Return `access_token` (`15m`) & `refresh_token` (`7d`) |
| **Auth** | `POST` | `/api/auth/refresh` | Publik | Perbarui `access_token` dari `refresh_token` |
| **Auth** | `POST` | `/api/auth/logout` | Terautentikasi | Revoke refresh token aktif (`revoked = 1`) |
| **Reports** | `POST` | `/api/reports` | `mahasiswa` | Buat aduan baru (default `is_anonymous = 1`) |
| **Reports** | `GET` | `/api/reports` | Terautentikasi | Query: `q`, `status`, `page`, `limit` (maks. `20`) |
| **Reports** | `GET` | `/api/reports/:id` | Terautentikasi | Detail aduan beserta daftar `evidences` |
| **Reports** | `PUT` | `/api/reports/:id` | `mahasiswa` | Hanya pemilik & status `submitted` |
| **Reports** | `DELETE` | `/api/reports/:id` | `mahasiswa` | Hanya pemilik & status `submitted` |
| **Reports** | `PATCH` | `/api/reports/:id/claim` | `satgas_bem` | Klaim tiket (transaksi + `LOCK.UPDATE` + auto-log) |
| **Reports** | `PATCH` | `/api/reports/:id/status` | `satgas_bem` | Ubah ke `in_investigation` / `resolved` / `escalated` |
| **Evidences** | `GET` | `/api/evidences` | Terautentikasi | Query: `report_id`, `q` |
| **Evidences** | `POST` | `/api/evidences` | `mahasiswa` | `multipart/form-data`, maks. `5 MB` ke `uploads/evidences/` |
| **Evidences** | `PUT` | `/api/evidences/:id` | `mahasiswa` | Edit deskripsi saat status `submitted`/`verified` |
| **Evidences** | `DELETE` | `/api/evidences/:id` | `mahasiswa` | Hapus DB + file fisik saat status `submitted` |
| **Messages** | `GET` | `/api/reports/:id/messages` | Terautentikasi | Query: `after` (REST polling), `q` |
| **Messages** | `POST` | `/api/reports/:id/messages` | Terautentikasi | Auto-reply jika laporan belum diklaim |
| **Messages** | `PUT` | `/api/reports/:id/messages/read` | Terautentikasi | Tandai pesan lawan bicara sudah dibaca (`is_read = 1`) |
| **Messages** | `DELETE` | `/api/messages/:id` | Pemilik pesan | *Soft delete* (`is_deleted = 1`) |
| **Logs** | `GET` | `/api/reports/:id/logs` | Terautentikasi | Query: `q`; draf disembunyikan dari `mahasiswa` |
| **Logs** | `POST` | `/api/reports/:id/logs` | `satgas_bem` | Hanya handler kasus terkait |
| **Logs** | `PUT` | `/api/logs/:id` | `satgas_bem` | Hanya log draf (`is_draft = 1`) |
| **Logs** | `DELETE` | `/api/logs/:id` | `satgas_bem` | Hanya log draf; log resmi bersifat *append-only* |
| **Hotlines** | `GET` | `/api/hotlines` | Terautentikasi | Query: `q` |
| **Hotlines** | `POST` | `/api/hotlines` | `satgas_bem` | Tambah kontak darurat |
| **Hotlines** | `PUT` | `/api/hotlines/:id` | `satgas_bem` | Perbarui kontak darurat |
| **Hotlines** | `DELETE` | `/api/hotlines/:id` | `satgas_bem` | Hapus kontak darurat |
| **Articles** | `GET` | `/api/articles` | Terautentikasi | Query: `q` |
| **Articles** | `POST` | `/api/articles` | `satgas_bem` | Tambah artikel edukasi |
| **Articles** | `PUT` | `/api/articles/:id` | `satgas_bem` | Perbarui artikel edukasi |
| **Articles** | `DELETE` | `/api/articles/:id` | `satgas_bem` | Hapus artikel edukasi |

## 9. Progress Pengembangan (Weekly Progress)

Seluruh riwayat berikut direkonstruksi dari commit bertahap repositori (**total 95 commit** lintas 3 minggu):

### Minggu 1 (17 Desember 2026) — Fondasi & Skema Awal (12 commit)
- **Inisialisasi & Setup Lingkungan** (`b207574`): Initial commit, konfigurasi `.env.example`, `.gitignore`, dependensi `package.json`, dan file awal `server.js`.
- **Konfigurasi Database & Pondasi Utilitas** (`7c8a4c2`, `87747b8`): Setup koneksi MySQL dengan Sequelize (`config/db.js`) serta pembuatan helper global (`filehelper.js`, `jwt.js`, `masking.js`, `pagination.js`, `response.js`).
- **Middleware & Keamanan Akses** (`62ec832`): Pembuatan `authMiddleware.js`, `roleMiddleware.js` (`mahasiswa` / `satgas_bem`), `uploadMiddleware.js` (validasi JPG/PNG/PDF maks. 5 MB), dan `errorHandler.js`.
- **Skema Database & Seeder** (`57e038e`, `e7ac085`): Pembuatan 8 model Sequelize beserta relasi di `models/index.js` (`User`, `RefreshToken`, `Report`, `Evidence`, `ConsultationMessage`, `AdvocacyLog`, `EmergencyHotline`, `EducationArticle`) dan skrip `seeders/seed.js`.
- **Kerangka Route & Controller** (`0ac437d`, `58455f9`, `2d632db`, `4a76056`, `0db0858`, `c8a5aa9`): Penyiapan struktur dasar `controller/` dan `routes/` untuk keenam modul.

### Minggu 2 (24 Desember 2026) — Implementasi Logika Bisnis (64 commit)
- **Sistem Autentikasi JWT** (`e36e3e1`, `69f8643`, `f46bc8a`, `661341e`, `0d8f71d`, `bf26bd6`, `b556508`, `68578de`, `ab004bb`, `c811d12`, `ae33616`, `32e28b2`, `e3ac96f`, `51eb708`, `fdf7cb7`, `39d6294`): Implementasi `register`, `login`, `refresh`, dan `logout` pada `authController.js` lengkap dengan validasi input, pengecekan duplikat, pembuatan access/refresh token, dan refactoring error handling.
- **Unggah Bukti Digital** (`606a4e3`, `6fcc2e0`, `1d2f56b`, `f4d10b3`, `a390109`, `c10f646`, `96e6015`, `9415726`, `986186d`): Implementasi `uploadEvidenceItem`, pencarian bukti (`getEvidences`), dan penghapusan aman beserta berkas fisik (`deleteEvidence`) di `evidenceController.js`.
- **Log Advokasi & Audit Trail** (`b111e24`, `9d6c515`, `d629f2b`, `66b99b8`, `062fd1f`, `6c6c5fb`, `ff07ea0`, `6542ccc`): Implementasi `getLogs`, `createLog`, `updateLog`, dan `deleteLog` (khusus draf) di `logController.js`.
- **Konsultasi Anonim (REST Polling)** (`a274377`, `3d90f80`, `a0340f3`, `96f8ec6`, `ed8a4f6`, `b997796`, `cdf3884`, `fee2e52`, `6a5377d`): Implementasi `verifyRoomAccess`, `getMessages`, `sendMessage` (dengan auto-reply sistem), dan `markMessagesRead` di `messageController.js`.
- **Resource Kampus (Hotline & Artikel Edukasi)** (`3b98521`, `289f59b`, `9dce20e`, `5dc1bde`, `c23b3ae`, `df8116f`, `4822693`, `371db4e`, `0fc0843`): Implementasi CRUD kontak darurat dan artikel edukasi di `resourceController.js`.
- **Manajemen Aduan & Masking Identitas** (`6374c8f`, `27560dc`, `80beeee`, `6a9cf84`, `573dd29`, `85524a7`, `45848e4`, `1fe61fc`, `2547fdb`, `284f90f`, `bb4d4f1`, `58d20dd`, `7edda30`): Implementasi `formatReportForRole`, CRUD laporan, `claimReport`, dan `updateReportStatus` dengan log otomatis di `reportController.js`.

### Minggu 3 (27 Desember 2026 – 29 Desember 2026) — Routing & Entry Point (19 commit)
- **Routing Autentikasi & Bukti Digital** (`eb28fec`, `05e8c36`, `9fd5d1c`, `7d563dd`, `ff89ba6`): Integrasi endpoint autentikasi pada `authRoutes.js` dan otorisasi upload pada `evidenceRoutes.js`.
- **Routing Log, Pesan, Laporan & Resource** (`37bf988`, `38b8715`, `6f090f9`, `58b15fe`, `774f650`, `9a10c2e`, `4e3edda`, `ab5bda3`, `0a24bab`, `9862604`): Penambahan rute terlindungi dan otorisasi peran pada `logRoutes.js`, `messageRoutes.js`, `reportRoutes.js`, dan `resourceRoutes.js`.
- **Finalisasi Entry Point Server** (`981250f`, `27787ea`, `7d7f43f`, `e1a2520`): Setup Express server, middleware global, `/api/health`, handler 404, dan `errorHandler` di `server.js`.
