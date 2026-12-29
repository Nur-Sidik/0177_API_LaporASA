# LaporASA API (Backend)

REST API untuk aplikasi mobile **LaporASA** — layanan pelaporan, unggah bukti digital, konsultasi anonim berbasis REST polling, dan log advokasi mahasiswa berbasis **Node.js**, **Express**, **Sequelize**, dan **MySQL**.

## 1. Tech Stack

- **Runtime & Framework:** Node.js, Express `^5.3.0`
- **Database & ORM:** MySQL (`mysql2` `^3.27.0`), Sequelize `^6.37.8`
- **Autentikasi & Keamanan:** JWT (`jsonwebtoken` `^9.0.3` dengan Access & Refresh Token), `bcrypt` `^6.0.0`, `cors` `^2.8.6`
- **Upload Berkas:** `multer` `^2.5.0` (mendukung JPG, PNG, PDF maks. 5 MB)
- **Konfigurasi & Dev:** `dotenv` `^18.0.10`, `nodemon` `^3.1.14`

## 2. Struktur Direktori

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
    ├── utils/
    │   ├── filehelper.js
    │   ├── jwt.js
    │   ├── masking.js
    │   ├── pagination.js
    │   └── response.js
    ├── .env.example
    ├── package.json
    └── server.js

## 3. Cara Menjalankan Proyek

1. Install dependensi:

       npm install

2. Salin `.env.example` menjadi `.env`, lalu sesuaikan konfigurasi MySQL dan secret JWT:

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

3. Jalankan seeder awal (sync 8 tabel + akun uji coba):

       npm run seed

   Akun bawaan hasil seed:
   - **SATGAS_BEM:** `satgas@laporasa.umy.ac.id` / `Satgas12345!`
   - **MAHASISWA:** `mahasiswa@umy.ac.id` / `Mahasiswa123!`

4. Jalankan server development:

       npm run dev

   Cek kesehatan server di `GET http://localhost:3000/api/health`.

## 4. Progress Mingguan (Weekly Progress)

Berikut adalah linimasa pengembangan backend proyek LaporASA yang direkonstruksi secara riil berdasarkan riwayat git commit:

### Minggu 1 (17 Desember 2026)

* **Inisialisasi & Setup Lingkungan** ( `b207574` ): Initial commit, konfigurasi environment `.env.example`, `.gitignore`, dependensi `package.json`, dan file awal `server.js`.
* **Konfigurasi Database & Pondasi Utilitas** ( `7c8a4c2` , `87747b8` ): Setup koneksi MySQL dengan Sequelize (`config/db.js`) serta pembuatan helper global (`filehelper.js`, `jwt.js`, `masking.js`, `pagination.js`, `response.js`).
* **Middleware & Keamanan Akses** ( `62ec832` ): Pembuatan `authMiddleware.js`, `roleMiddleware.js` (`mahasiswa` / `satgas_bem`), `uploadMiddleware.js` (validasi JPG/PNG/PDF maks. 5 MB), dan `errorHandler.js`.
* **Skema Database & Seeder** ( `57e038e` , `e7ac085` ): Pembuatan 8 model Sequelize beserta relasi di `models/index.js` (`User`, `RefreshToken`, `Report`, `Evidence`, `ConsultationMessage`, `AdvocacyLog`, `EmergencyHotline`, `EducationArticle`) dan skrip `seeders/seed.js`.
* **Kerangka Route & Controller** ( `0ac437d` , `58455f9` , `2d632db` , `4a76056` , `0db0858` , `c8a5aa9` ): Penyiapan struktur dasar `controller/` dan `routes/` untuk modul autentikasi, laporan, bukti, pesan konsultasi, log advokasi, serta resource edukasi dan kontak darurat.

### Minggu 2 (24 Desember 2026)

* **Sistem Autentikasi JWT** ( `e36e3e1` , `69f8643` , `f46bc8a` , `661341e` , `0d8f71d` , `bf26bd6` , `b556508` , `68578de` , `ab004bb` , `c811d12` , `ae33616` , `32e28b2` , `e3ac96f` , `51eb708` , `fdf7cb7` , `39d6294` ): Implementasi `register`, `login`, `refresh`, dan `logout` pada `authController.js` lengkap dengan validasi input, pengecekan duplikat, pembuatan access/refresh token, dan refactoring error handling.
* **Unggah Bukti Digital** ( `606a4e3` , `6fcc2e0` , `1d2f56b` , `f4d10b3` , `a390109` , `c10f646` , `96e6015` , `9415726` , `986186d` ): Implementasi `uploadEvidenceItem`, pencarian bukti (`getEvidences`), dan penghapusan aman beserta berkas fisik (`deleteEvidence`) di `evidenceController.js`.
* **Log Advokasi & Audit Trail** ( `b111e24` , `9d6c515` , `d629f2b` , `66b99b8` , `062fd1f` , `6c6c5fb` , `ff07ea0` , `6542ccc` ): Implementasi pengambilan log dengan filter pencarian (`getLogs`), pencatatan tindakan (`createLog`), serta pembaruan dan penghapusan khusus log draf (`updateLog`, `deleteLog`) di `logController.js`.
* **Konsultasi Anonim (REST Polling)** ( `a274377` , `3d90f80` , `a0340f3` , `96f8ec6` , `ed8a4f6` , `b997796` , `cdf3884` , `fee2e52` , `6a5377d` ): Implementasi verifikasi akses ruang (`verifyRoomAccess`), pengambilan pesan bertahap dan penanganan pesan terhapus (`getMessages`), pengiriman pesan dengan auto-reply sistem (`sendMessage`), serta penandaan baca (`markMessagesRead`) di `messageController.js`.
* **Resource Kampus (Hotline & Artikel Edukasi)** ( `3b98521` , `289f59b` , `9dce20e` , `5dc1bde` , `c23b3ae` , `df8116f` , `4822693` , `371db4e` , `0fc0843` ): Implementasi CRUD kontak darurat dan artikel edukasi beserta ekspor modul di `resourceController.js`.
* **Manajemen Aduan & Masking Identitas** ( `6374c8f` , `27560dc` , `80beeee` , `6a9cf84` , `573dd29` , `85524a7` , `45848e4` , `1fe61fc` , `2547fdb` , `284f90f` , `bb4d4f1` , `58d20dd` , `7edda30` ): Implementasi penyamaran identitas (`formatReportForRole`), CRUD laporan (`createReport`, `getReports`, `getReportById`, `updateReport`, `deleteReport`), klaim kasus (`claimReport`), dan transisi status (`updateReportStatus`) dengan pencatatan log otomatis di `reportController.js`.

### Minggu 3 (27 Desember 2026 - 29 Desember 2026)

* **Routing Autentikasi & Bukti Digital** ( `eb28fec` , `05e8c36` , `9fd5d1c` , `7d563dd` , `ff89ba6` ): Penambahan endpoint registrasi, login, refresh, logout pada `authRoutes.js` serta integrasi middleware autentikasi dan otorisasi peran pada `evidenceRoutes.js`.
* **Routing Log, Pesan, Laporan & Resource** ( `37bf988` , `38b8715` , `6f090f9` , `58b15fe` , `774f650` , `9a10c2e` , `4e3edda` , `ab5bda3` , `0a24bab` , `9862604` ): Penambahan rute terlindungi dan otorisasi peran pada `logRoutes.js`, `messageRoutes.js`, `reportRoutes.js`, serta CRUD hotline dan artikel di `resourceRoutes.js`.
* **Finalisasi Entry Point Server** ( `981250f` , `27787ea` , `7d7f43f` , `e1a2520` ): Setup Express server, middleware global, endpoint `/api/health`, registrasi seluruh rute `/api/*`, handler 404, error handler, dan logika startup server di `server.js`.

## 5. Daftar Endpoint Utama

| Grup | Method | Endpoint | Akses |
| :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/api/health` | Publik |
| **Auth** | `POST` | `/api/auth/register`, `/login`, `/refresh` | Publik |
| **Auth** | `POST` | `/api/auth/logout` | Terautentikasi |
| **Reports** | `POST` / `PUT` / `DELETE` | `/api/reports`, `/api/reports/:id` | `mahasiswa` |
| **Reports** | `GET` | `/api/reports`, `/api/reports/:id` | Terautentikasi |
| **Reports** | `PATCH` | `/api/reports/:id/claim`, `/api/reports/:id/status` | `satgas_bem` |
| **Evidences** | `GET` | `/api/evidences` | Terautentikasi |
| **Evidences** | `POST` / `PUT` / `DELETE` | `/api/evidences`, `/api/evidences/:id` | `mahasiswa` |
| **Messages** | `GET` / `POST` / `PUT` | `/api/reports/:id/messages`, `/read` | Terautentikasi |
| **Messages** | `DELETE` | `/api/messages/:id` | Pemilik pesan |
| **Logs** | `GET` | `/api/reports/:id/logs` | Terautentikasi |
| **Logs** | `POST` / `PUT` / `DELETE` | `/api/reports/:id/logs`, `/api/logs/:id` | `satgas_bem` |
| **Resources** | `GET` | `/api/hotlines`, `/api/articles` | Terautentikasi |
| **Resources** | `POST` / `PUT` / `DELETE` | `/api/hotlines(/:id)`, `/api/articles(/:id)` | `satgas_bem` |
