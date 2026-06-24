# PRD Bagian 4: Kebutuhan Non-Fungsional (Non-Functional Requirements)

Kebutuhan Non-Fungsional mendefinisikan standar kualitas, batasan teknis, dan karakteristik kinerja yang harus dipenuhi oleh Sistem Iuran.

---

## 4.1 Keamanan Sistem (Security)

Keamanan data pengguna dan integritas transaksi keuangan merupakan prioritas utama. Beberapa aspek keamanan yang diterapkan meliputi:

1. **Hashing Kata Sandi**:
   * Sandi pengguna tidak boleh disimpan dalam bentuk teks biasa (plain text).
   * Sistem wajib menggunakan algoritma enkripsi satu arah yang aman seperti `bcrypt` atau `argon2id` pada backend sebelum menyimpan ke database.

2. **Autentikasi & Otorisasi**:
   * Menggunakan token **JSON Web Token (JWT)** untuk mengamankan komunikasi API antara frontend (React) dan backend (FastAPI).
   * Token JWT harus memiliki masa kedaluwarsa (misalnya, 60 menit) dan menggunakan algoritma enkripsi HS256 dengan kunci rahasia (*secret key*) yang kuat.
   * Middleware di backend bertugas memverifikasi token dan hak akses (*role-based permissions*) sebelum mengizinkan eksekusi endpoint.

3. **Perlindungan Terhadap Brute Force**:
   * Jika pengguna gagal melakukan login sebanyak 5 kali berturut-turut, sistem wajib mengunci akun tersebut untuk sementara waktu (30 menit).
   * Status penguncian dicatat menggunakan kolom `locked_until` pada tabel `users`.

4. **Kekekalan Log Audit (Immutability)**:
   * Data pada tabel `audit_logs` hanya diperbolehkan menerima operasi `INSERT` (Create).
   * Operasi `UPDATE` (Edit) dan `DELETE` (Hapus) pada tabel log audit diblokir sepenuhnya di tingkat database / backend untuk menjamin akuntabilitas data jika terjadi audit forensik saldo.

---

## 4.2 Kinerja Sistem (Performance)

Aplikasi harus merespons interaksi pengguna secara cepat meskipun memproses data dalam volume besar.

1. **Response Time API**:
   * Endpoint API standar (seperti autentikasi, pengambilan profil, pencatatan transaksi sederhana) harus merespons dalam waktu kurang dari 500 ms dalam kondisi jaringan normal.
   * Query database yang kompleks (seperti papan peringkat Top Contributor) harus dioptimalkan dengan indeks database pada kolom agregasi.

2. **Pemrosesan Asinkron (Asynchronous Tasks)**:
   * Proses yang memakan waktu lama, seperti pembuatan dokumen laporan (PDF/Excel) dan pengiriman email massal, tidak boleh memblokir thread utama API backend.
   * Proses tersebut didelegasikan kepada background worker atau task runner asinkron di FastAPI agar user tidak mengalami timeout (blocking UI).

3. **Optimasi Asset Frontend**:
   * Ukuran bundle frontend (React) harus diminimalisasi dengan pemisahan kode (*code splitting*) menggunakan Vite.
   * Pemuatan aset statis (seperti foto profil pengguna) menggunakan caching browser untuk mengurangi konsumsi bandwidth server.

---

## 4.3 Keandalan & Konsistensi Data (Reliability)

Sistem iuran berkaitan erat dengan pencatatan uang, sehingga konsistensi data mutlak diperlukan.

1. **Database Transactions (ACID)**:
   * Ketika admin melakukan verifikasi pembayaran (`status_transaksi` berubah dari `PENDING` menjadi `SUCCESS`), sistem harus menjalankan operasi database dalam satu transaksi ACID tunggal.
   * Jika perubahan status transaksi berhasil, namun pembaruan kolom `total_terbayar` pada tabel `tagihan_iuran` gagal, seluruh transaksi database wajib dibatalkan (*rollback*) secara otomatis untuk menghindari selisih pencatatan saldo.

2. **Penanganan Concurrency**:
   * Penomoran ID Unik Pengguna (KF-14) menggunakan tabel `user_id_sequences` yang menerapkan *row locking* atau transaksi berurutan untuk mencegah duplikasi ID jika ada dua pengguna yang mendaftar pada detik yang sama di kota yang sama.

---

## 4.4 Ketersediaan & Skalabilitas (Availability & Scalability)

1. **Skalabilitas Vertikal & Horizontal**:
   * Backend FastAPI bersifat stateless, mempermudah skalabilitas horizontal (menjalankan beberapa instance aplikasi di belakang load balancer).
   * Database SQLite digunakan untuk tahap awal (tugas kuliah), namun struktur SQLAlchemy dirancang agar mudah dimigrasikan ke PostgreSQL/MySQL jika volume data tumbuh secara nasional.

2. **Ketersediaan Layanan (Uptime)**:
   * Sistem dirancang agar dapat diakses 24/7. Proses pemeliharaan (maintenance) terjadwal dapat diatur melalui variabel konfigurasi sistem global (`system_settings`) tanpa perlu menghentikan server fisik.
