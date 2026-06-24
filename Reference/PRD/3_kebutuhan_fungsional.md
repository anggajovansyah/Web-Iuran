# PRD Bagian 3: Kebutuhan Fungsional (Functional Requirements)

Bagian ini mendokumentasikan spesifikasi rinci untuk setiap Kebutuhan Fungsional (KF-01 s.d. KF-14) pada Sistem Iuran.

---

## KF-01: Registrasi Akun Pengguna
* **Deskripsi**: Sistem menyediakan formulir registrasi mandiri untuk warga umum.
* **Prasyarat (Pre-conditions)**: Pengguna memiliki email aktif yang belum terdaftar di sistem.
* **Alur Utama (Main Flow)**:
  1. Pengguna mengisi nama lengkap, email, kata sandi, dan memilih wilayah administratif domisili (Provinsi $\rightarrow$ Kota $\rightarrow$ Kabupaten).
  2. Sistem memvalidasi keunikan email, format email, dan kekuatan kata sandi (minimal 8 karakter, mengandung huruf besar, huruf kecil, dan angka).
  3. Sistem menerbitkan ID Unik Pengguna secara otomatis (lihat KF-14) dengan status awal akun `PENDING_VERIFICATION`.
  4. Sistem mengirimkan tautan verifikasi ke email terdaftar via modul notifikasi.
  5. Pengguna mengklik tautan verifikasi; status berubah menjadi `ACTIVE`.
  6. Pengguna wajib melengkapi profil (NIK, alamat detail, nomor WhatsApp) sebelum dapat melakukan transaksi iuran pertama.
* **Kriteria Penerimaan (Acceptance Criteria)**: Akun pengguna aktif setelah verifikasi email berhasil, ID unik terbuat sesuai format temporal/geografis, dan pengguna tidak bisa membayar sebelum melengkapi profil.

---

## KF-02: Login & Logout
* **Deskripsi**: Akses autentikasi aman untuk semua aktor menggunakan enkripsi JWT.
* **Prasyarat**: Akun pengguna sudah aktif (`status: ACTIVE` dan `email_verified_at` terisi).
* **Alur Utama**:
  1. Pengguna memasukkan kombinasi email/username dan kata sandi.
  2. Jika verifikasi gagal, sistem menambah nilai `login_attempts` sebanyak 1.
  3. Apabila kegagalan mencapai 5 kali berturut-turut, akun dikunci sementara selama 30 menit (mengisi kolom `locked_until` dengan waktu sekarang + 30 menit).
  4. Jika sukses, token JWT diterbitkan, log aktivitas mencatat login, dan `login_attempts` direset ke 0.
  5. Fitur logout akan menghapus token di sisi client dan memicu penghapusan sesi di log server.
* **Kriteria Penerimaan**: Brute-force terblokir setelah 5 kali gagal, log login/logout tercatat di audit trail, token kedaluwarsa setelah durasi yang ditentukan di settings.

---

## KF-03: Manajemen Profil Akun
* **Deskripsi**: Fitur pembaruan data pribadi oleh pengguna, dan pengelolaan akun pengguna oleh Admin Pusat.
* **Alur Utama**:
  1. Pengguna dapat mengubah nama lengkap, alamat, nomor WhatsApp, dan mengunggah foto profil baru.
  2. Pengguna dapat mengganti kata sandi dengan memasukkan kata sandi lama sebagai konfirmasi.
  3. Admin Pusat dapat menonaktifkan (`SUSPENDED`), mengaktifkan kembali (`ACTIVE`), atau menghapus (Soft Delete mengisi `deleted_at`) akun pengguna manapun.
* **Kriteria Penerimaan**: ID Unik pengguna bersifat permanen (tidak dapat diubah setelah registrasi). Foto profil tersimpan di direktori upload server. Riwayat perubahan terekam di log audit.

---

## KF-04: Hak Akses Admin Pusat & Pengelolaan Akun Admin
* **Deskripsi**: Admin Pusat dapat melakukan CRUD seluruh data serta membuat/mengelola akun admin daerah.
* **Alur Utama**:
  1. Admin Pusat dapat mendaftarkan akun admin regional baru untuk wilayah Provinsi, Kota, atau Kabupaten tertentu.
  2. Admin Pusat mengasosiasikan admin regional dengan kode wilayah kewenangannya (kunci relasi ke tabel `provinsi`, `kota`, atau `kabupaten`).
  3. Admin Pusat memiliki hak penuh untuk mengaktifkan, menonaktifkan, atau menghapus akun admin lain.
* **Kriteria Penerimaan**: Admin regional tidak dapat mengakses data di luar wilayah administratif yang diasosiasikan dengannya. Semua perubahan akun admin dicatat secara otomatis pada log audit.

---

## KF-05: Hak Akses Admin Provinsi
* **Deskripsi**: Otoritas pengelolaan data iuran dan wilayah tingkat Kota/Kabupaten di bawah provinsinya.
* **Batasan**: Akses ke provinsi lain sepenuhnya diblokir (Error 403 Forbidden).
* **Alur Utama**:
  1. Admin Provinsi mengelola data kota/kabupaten di provinsinya.
  2. Admin Provinsi memverifikasi transaksi iuran dari pengguna yang berdomisili di provinsinya.
  3. Admin Provinsi dapat mengunduh rekapitulasi data dalam bentuk PDF/Excel.

---

## KF-06: Hak Akses Admin Kota & Kabupaten
* **Deskripsi**: Akses baca (Read-only) data pengguna dan transaksi tingkat Kota/Kabupaten.
* **Batasan**: Tidak memiliki hak membuat, memperbarui, atau menghapus data wilayah, user, atau memverifikasi transaksi.
* **Alur Utama**:
  1. Admin Kota/Kabupaten masuk ke dashboard.
  2. Sistem menyajikan daftar warga terdaftar dan riwayat pembayaran di kotanya.
  3. Admin Kota/Kabupaten dapat mengekspor laporan regional ke Excel/PDF.

---

## KF-07: Pembayaran Iuran oleh User
* **Deskripsi**: Mekanisme pembayaran iuran bulanan dengan nominal bebas (nominal > 0).
* **Prasyarat**: Pengguna memiliki kewajiban iuran aktif di bulan berjalan.
* **Alur Utama**:
  1. Sistem men-generate tagihan bulanan secara otomatis pada tanggal 1 setiap bulan (format periode: `YYYYMM`).
  2. Pengguna memilih tagihan yang belum lunas, memasukkan nominal bayar sesuai kemampuan (bebas tanpa batas minimum), memilih metode pembayaran, dan mengunggah bukti transfer fisik.
  3. Sistem membuat transaksi baru dengan status `PENDING`.
* **Kriteria Penerimaan**: Nominal harus divalidasi > 0. Setiap pembayaran menerbitkan nomor transaksi unik.

---

## KF-08: Validasi & Status Transaksi
* **Deskripsi**: Proses validasi transaksi dan alur perubahan status (Pending $\rightarrow$ Success/Failed).
* **Alur Utama**:
  1. Transaksi yang masuk berstatus `PENDING`.
  2. Admin Provinsi atau Admin Pusat memverifikasi bukti transfer.
  3. Jika valid, admin mengubah status menjadi `SUCCESS`. Sistem memicu ACID transaction untuk memperbarui `total_terbayar` pada `tagihan_iuran` dan mengubah status tagihan menjadi `LUNAS` jika akumulasi bayar telah memenuhi standar (atau langsung ditandai lunas karena skema iuran nominal bebas).
  4. Jika tidak valid, admin mengubah status menjadi `FAILED` dengan menyertakan alasan penolakan.
* **Kriteria Penerimaan**: Perubahan status transaksi memicu pengiriman notifikasi real-time ke pengguna bersangkutan.

---

## KF-09: Papan Peringkat (Top Contributor)
* **Deskripsi**: Menampilkan pengguna dengan akumulasi iuran tertinggi secara Nasional, Provinsi, Kota, dan Kabupaten.
* **Alur Utama**:
  1. Pengguna mengakses menu Papan Peringkat.
  2. Sistem menghitung agregasi total pembayaran sukses per pengguna.
  3. Pengguna dapat memilih filter periode: mingguan, bulanan, tahunan, atau sepanjang masa.
  4. Papan peringkat diperbarui secara real-time setiap kali transaksi berstatus `SUCCESS` tercatat.

---

## KF-10: CRUD Wilayah (Provinsi, Kota, Kabupaten)
* **Deskripsi**: Manajemen data wilayah administratif berjenjang.
* **Alur Utama**:
  1. Admin Pusat dapat menambahkan provinsi baru (2 digit kode BPS).
  2. Menambahkan kota (4 digit kode) dengan referensi ke provinsi.
  3. Menambahkan kabupaten dengan referensi ke kota/provinsi.
* **Aturan Bisnis**: Penghapusan wilayah yang masih memiliki warga aktif harus ditolak oleh sistem untuk menjaga integritas relasional data pengguna.

---

## KF-11: Log Aktivitas & Audit Trail
* **Deskripsi**: Pencatatan riwayat aksi admin secara otomatis dan permanen (immutable).
* **Aturan Bisnis**: Log audit tidak dapat diubah (immutable), dihapus, atau dimodifikasi oleh peran apa pun (termasuk Admin Pusat).
* **Konten Log**: Waktu aksi, ID Admin pelaku, jenis operasi (CREATE/UPDATE/DELETE), nama tabel, ID record, data sebelum perubahan (`old_values`), data setelah perubahan (`new_values`), IP Address, dan User Agent.

---

## KF-12: Pembuatan & Ekspor Laporan (PDF & Excel)
* **Deskripsi**: Penyusunan dokumen rekapitulasi data keuangan regional secara asynchronous.
* **Alur Utama**:
  1. Admin mengajukan pembuatan laporan dengan rentang tanggal dan cakupan wilayah tertentu.
  2. Sistem memasukkan permintaan ke antrean backend (Background Tasks).
  3. File PDF/Excel digenerate di server secara asynchronous.
  4. Setelah selesai, status laporan berubah menjadi `READY` dan sistem mengirim notifikasi "Laporan Siap Diunduh" kepada admin pemohon.

---

## KF-13: Notifikasi & Preferensi Notifikasi
* **Deskripsi**: Saluran komunikasi transaksi dan aktivitas sistem.
* **Kanal**: In-App (ikon lonceng di navbar dengan jumlah pesan belum dibaca) dan Email.
* **Preferensi**: Pengguna dan admin dapat mengaktifkan atau menonaktifkan tipe notifikasi tertentu (misal: mematikan notifikasi mingguan via email).
* **Penyimpanan**: Riwayat notifikasi disimpan minimal selama 30 hari di database.

---

## KF-14: Pembuatan ID Unik Pengguna
* **Deskripsi**: Mekanisme penomoran ID anggota secara otomatis saat pendaftaran berhasil terverifikasi.
* **Format ID**: `{KodeKota}/{TahunRegistrasi}/{NomorUrut}`
  * **Segmen 1 (Kode Kota)**: Kode 3 digit wilayah kota domisili pendaftar (diambil dari tabel `kota` / BPS).
  * **Segmen 2 (Tahun)**: Tahun berjalan registrasi (4 digit, cth: `2026`).
  * **Segmen 3 (Nomor Urut)**: Nomor sequensial unik per kota per tahun (dimulai dari `001` dengan padding nol di depan).
* **Kriteria Penerimaan**: Bersifat permanen, tidak dapat diedit oleh admin maupun pengguna.
