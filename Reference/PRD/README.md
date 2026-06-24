# Product Requirement Document (PRD) - Sistem Iuran (Dues Management System)

Dokumen ini merupakan kumpulan berkas spesifikasi kebutuhan produk (Product Requirement Document) untuk proyek **Sistem Iuran (Dues Management System)**. Proyek ini dibangun untuk memenuhi tugas kuliah Struktur Data (S1 Informatika) dengan mengimplementasikan konsep struktur data modern dalam pengembangan perangkat lunak berskala penuh (FastAPI backend + React frontend).

## Daftar Isi PRD

Folder PRD ini dibagi menjadi beberapa modul dokumen berikut untuk memudahkan keterbacaan dan pemeliharaan spesifikasi:

1. **[1. Pendahuluan](file:///c:/Users/angga/Documents/Tugas%20Kuliah%20S1/StrukturData/Reference/PRD/1_pendahuluan.md)**
   * Latar Belakang Masalah
   * Tujuan & Manfaat Sistem
   * Cakupan & Batasan Proyek
   * Profil Pengguna (Aktor)

2. **[2. Aktor dan Hak Akses (RBAC)](file:///c:/Users/angga/Documents/Tugas%20Kuliah%20S1/StrukturData/Reference/PRD/2_aktor_dan_hak_akses.md)**
   * Definsi Peran (Roles)
   * Matriks Hak Akses Fitur
   * Struktur Menu & Sidebar Dinamis

3. **[3. Kebutuhan Fungsional (Functional Requirements)](file:///c:/Users/angga/Documents/Tugas%20Kuliah%20S1/StrukturData/Reference/PRD/3_kebutuhan_fungsional.md)**
   * Penjelasan Detail KF-01 s.d. KF-14
   * Kondisi Prasyarat (Pre-conditions)
   * Alur Utama (Main Flow)
   * Kriteria Penerimaan (Acceptance Criteria)

4. **[4. Kebutuhan Non-Fungsional (Non-Functional Requirements)](file:///c:/Users/angga/Documents/Tugas%20Kuliah%20S1/StrukturData/Reference/PRD/4_kebutuhan_non_fungsional.md)**
   * Keamanan & Enkripsi Data
   * Performa & Efisiensi Sistem
   * Keandalan (ACID Transaction)
   * Skalabilitas & Konfigurasi Sistem

5. **[5. Struktur Data dan Arsitektur Database](file:///c:/Users/angga/Documents/Tugas%20Kuliah%20S1/StrukturData/Reference/PRD/5_struktur_data_dan_arsitektur.md)**
   * Penerapan Konsep Struktur Data (Array, Record, Tree, Queue, Hash/Index)
   * Desain Database Relasional (DBML / Entity-Relationship Summary)
   * Logika Algoritma Khusus (Unique ID Generation & ACID Payment Sync)

6. **[6. Alur Antarmuka dan Sitemap](file:///c:/Users/angga/Documents/Tugas%20Kuliah%20S1/StrukturData/Reference/PRD/6_alur_antarmuka_dan_sitemap.md)**
   * Arsitektur Informasi (Sitemap Frontend)
   * Alur Navigasi & Interaksi Pengguna (User Flows)
   * Saluran & Preferensi Notifikasi UI

---

## Ringkasan Proyek

| Informasi | Deskripsi |
| --- | --- |
| **Nama Proyek** | Sistem Iuran (Dues Management System) |
| **Teknologi Backend** | FastAPI, SQLAlchemy (async/sync), Pydantic, Uvicorn, SQLite |
| **Teknologi Frontend** | React (Vite), React Router, Axios, CoreUI Components, Tailwind CSS |
| **Model Data Utama** | User, Wilayah (Provinsi -> Kota -> Kabupaten), Tagihan, Transaksi, Audit Log, Notifikasi |
| **Metode Deployment** | Local development (FastAPI + React Dev Server) |
