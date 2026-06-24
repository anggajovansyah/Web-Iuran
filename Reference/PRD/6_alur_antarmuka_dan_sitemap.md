# PRD Bagian 6: Alur Antarmuka dan Sitemap

Bagian ini menjelaskan struktur arsitektur informasi aplikasi frontend (React) serta alur interaksi antarmuka (User Interface) untuk setiap aktor.

---

## 6.1 Arsitektur Informasi (Sitemap Frontend)

Berikut adalah struktur halaman aplikasi yang dikelompokkan berdasarkan hak akses pengguna:

```
[Landing Page / Website Utama]
   │
   ├── [Auth Pages]
   │      ├── Login
   │      ├── Registrasi Akun Mandiri
   │      ├── Lupa Sandi
   │      └── Verifikasi Email (Aktivasi)
   │
   └── [Dashboard Core - Terproteksi Login & RBAC]
          │
          ├── Halaman Umum (Semua Aktor)
          │      ├── Dashboard Summary (Sesuai Role)
          │      ├── Profil Saya (Melengkapi / Ganti Sandi)
          │      ├── Papan Peringkat (Top Contributor)
          │      ├── Kotak Masuk Notifikasi
          │      └── Pusat Bantuan (FAQ)
          │
          ├── Menu Khusus User (Warga)
          │      ├── Status Tagihan Saya
          │      ├── Form Pembayaran Iuran (Upload Bukti)
          │      └── Riwayat Pembayaran Pribadi
          │
          ├── Menu Khusus Admin Regional (Provinsi & Kota/Kab)
          │      ├── Daftar Pengguna Wilayah
          │      ├── Daftar Transaksi Masuk
          │      │      └── Detail Transaksi & Verifikasi (Hanya Admin Provinsi)
          │      ├── Manajemen Kota (Hanya Admin Provinsi)
          │      └── Generate Laporan Wilayah (PDF/Excel)
          │
          └── Menu Khusus Admin Pusat (Superadmin)
                 ├── CRUD Data Wilayah Nasional (Prov, Kota, Kab)
                 ├── CRUD Seluruh Data Pengguna
                 ├── Manajemen Akun Admin Regional
                 ├── Verifikasi Transaksi Finansial Global
                 ├── Log Audit & Aktivitas Sistem (Immutable)
                 └── Pengaturan Konfigurasi Aplikasi (Global Settings)
```

---

## 6.2 Alur Interaksi Pengguna (User Flows)

### 1. Alur Registrasi, Verifikasi Email, & Pelengkapan Profil
```
[User mengisi Form Registrasi] ──> [Sistem kirim link ke Email]
                                             │
[User melengkapi NIK, No WA] <── [Email Terverifikasi & Login]
            │
            ▼
[User siap membayar iuran pertama]
```

* **Langkah 1**: Calon pengguna mengisi data registrasi. Sistem menghasilkan ID Unik Pengguna sementara dalam format non-aktif.
* **Langkah 2**: Pengguna mengonfirmasi akun melalui tautan yang dikirim ke email mereka.
* **Langkah 3**: Pengguna masuk pertama kali ke sistem. Halaman diarahkan langsung ke form "Lengkapi Profil". Selama profil belum lengkap, menu "Bayar Iuran" dinonaktifkan.
* **Langkah 4**: Setelah NIK, alamat, dan nomor WhatsApp valid disimpan, sistem membuka kunci fitur transaksi keuangan.

### 2. Alur Pembayaran Iuran & Verifikasi ACID
```
[User melihat Tagihan] ──> [Upload Bukti Transfer & Nominal] ──> [Status: PENDING]
                                                                        │
[Notif SUCCESS dikirim] <── [Database Sync (ACID)] <── [Admin menyetujui Transaksi]
```

* **Langkah 1**: Pengguna membuka halaman "Tagihan Saya" dan memilih bulan tagihan yang ingin dibayar.
* **Langkah 2**: Pengguna memasukkan nominal bayar (bebas tanpa batasan minimum), memilih rekening bank tujuan, mengunggah foto bukti transfer, lalu mengklik "Kirim Pembayaran". Status transaksi tercatat sebagai `PENDING`.
* **Langkah 3**: Admin Provinsi/Pusat menerima notifikasi transaksi masuk, memeriksa gambar bukti transfer, dan mencocokkannya dengan mutasi bank.
* **Langkah 4**: Admin mengklik tombol "Setujui Transaksi". Sistem mengeksekusi ACID transaction di backend untuk memperbarui status transaksi menjadi `SUCCESS` dan memperbarui saldo tagihan secara atomik.
* **Langkah 5**: Notifikasi transaksi sukses dikirimkan ke in-app dan email pengguna.

### 3. Alur Pembuatan Laporan Asinkron
```
[Admin klik "Generate Laporan"] ──> [Sistem masukkan ke Antrean Kerja (Queue)]
                                                       │
[Admin download file PDF/Excel] <── [Notif Laporan Siap] <── [File digenerate]
```

* **Langkah 1**: Admin memilih rentang tanggal, jenis file (PDF/Excel), dan cakupan wilayah, kemudian menekan tombol "Generate Laporan".
* **Langkah 2**: Frontend menampilkan status "Sedang Diproses" dan admin dapat menutup modal/halaman tersebut untuk melanjutkan aktivitas lainnya.
* **Langkah 3**: Backend memproses pembuatan file di background. Setelah file tersimpan di server, status database berubah menjadi `READY`.
* **Langkah 4**: Notifikasi lonceng berbunyi di navbar admin dengan tautan unduhan langsung. Admin mengunduh berkas laporan keuangan tersebut.

---

## 6.3 Arahan Estetika Antarmuka (Aesthetics Guidelines)

Mengingat standardisasi produk modern, UI dikembangkan menggunakan kombinasi **CoreUI** (untuk tata letak komponen struktural) dan **Tailwind CSS** (untuk penataan utility secara presisi) dengan panduan estetika berikut:

1. **Palet Warna Harmonis**:
   * Menghindari warna dasar mentah (RGB murni).
   * Menggunakan palet modern bernuansa korporat/keuangan: Slate Gray (`#1e293b`), Navy Blue (`#0f172a`), dan aksen Emerald Green (`#10b981`) untuk status sukses / lunas.

2. **Tipografi & Hirarki**:
   * Menggunakan font sans-serif modern seperti **Inter** atau **Outfit** yang diimpor dari Google Fonts.
   * Ukuran font dan ketebalan (*weight*) harus secara konsisten memisahkan antara judul halaman, bagian sub-menu, dan isi tabel data keuangan.

3. **Mikro-Animasi & Interaktivitas**:
   * Tombol tindakan (*Call to Actions*) harus memiliki efek hover halus (transisi 200ms) untuk memberikan umpan balik visual yang responsif.
   * Menggunakan indikator pemuatan (*skeleton loading screens* atau *spinners*) saat mengambil data dari API backend untuk mencegah tampilan halaman kosong yang kaku.

4. **Desain Responsif (Responsive Design)**:
   * Tata letak dashboard wajib menyesuaikan diri secara mulus di berbagai ukuran layar (Mobile, Tablet, Desktop).
   * Pada layar kecil (Mobile), sidebar CoreUI akan disembunyikan secara otomatis ke dalam tombol menu *hamburger* di navbar atas.
