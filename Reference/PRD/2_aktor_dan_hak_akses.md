# PRD Bagian 2: Aktor dan Hak Akses (RBAC)

Sistem Iuran menggunakan model **Role-Based Access Control (RBAC)** untuk membatasi akses fitur dan visibilitas data berdasarkan peran aktor masing-masing. 

## 2.1 Definisi Peran (Aktor)

Sistem mendefinisikan 4 peran utama dengan tanggung jawab sebagai berikut:

1. **User (Warga/Pembayar Iuran)**
   * Aktor umum yang berkewajiban membayar iuran bulanan.
   * Melakukan pendaftaran mandiri, mengelola profil pribadi, melakukan pembayaran iuran, melihat status tagihannya, dan memantau papan peringkat Top Contributor.
   
2. **Admin Pusat (Superadmin)**
   * Peran dengan tingkat otoritas tertinggi di dalam sistem.
   * Bertanggung jawab untuk mengelola seluruh data aplikasi (CRUD global), membuat/mengelola akun admin wilayah (Provinsi/Kota/Kabupaten), melakukan audit audit log secara nasional, dan mengekspor laporan tingkat nasional.

3. **Admin Provinsi**
   * Peran admin regional tingkat 1.
   * Berwenang mengelola data kota di bawah provinsinya, memantau data iuran kota-kota tersebut, melakukan verifikasi pembayaran dari warga di provinsinya, dan mengekspor laporan wilayah provinsi.
   * Akses ke provinsi lain sepenuhnya diblokir oleh sistem.

4. **Admin Kota & Kabupaten**
   * Peran admin regional tingkat 2 dengan akses terbatas.
   * Memiliki akses **Read-Only** (hanya membaca data) terhadap daftar pengguna terdaftar, riwayat iuran, dan statistik keuangan di wilayah Kota/Kabupatennya saja.
   * Tidak memiliki kewenangan untuk memodifikasi (tambah, edit, hapus) data transaksi atau data wilayah.

---

## 2.2 Matriks Hak Akses Fitur

Tabel di bawah ini menguraikan matriks izin akses untuk setiap peran terhadap modul-modul sistem:

| Modul & Fitur | User | Admin Kota & Kab | Admin Provinsi | Admin Pusat |
| :--- | :---: | :---: | :---: | :---: |
| **Autentikasi & Profil** | | | | |
| Registrasi Akun Mandiri | ✔️ | ❌ | ❌ | ❌ |
| Login & Logout | ✔️ | ✔️ | ✔️ | ✔️ |
| Melengkapi / Update Profil Pribadi | ✔️ | ✔️ | ✔️ | ✔️ |
| Pengelolaan Akun Pengguna Lain | ❌ | ❌ | ❌ | ✔️ |
| Pembuatan / Penghapusan Akun Admin | ❌ | ❌ | ❌ | ✔️ |
| **Wilayah (Provinsi/Kota/Kab)** | | | | |
| Lihat Daftar Wilayah | ✔️ | ✔️ | ✔️ | ✔️ |
| CRUD Wilayah (Skala Nasional) | ❌ | ❌ | ❌ | ✔️ |
| CRUD Kota di Bawah Provinsinya | ❌ | ❌ | ✔️ | ✔️ |
| **Tagihan & Transaksi Iuran** | | | | |
| Lihat Tagihan & Riwayat Pembayaran Pribadi | ✔️ | ❌ | ❌ | ❌ |
| Melakukan Pembayaran Iuran (Upload Bukti) | ✔️ | ❌ | ❌ | ❌ |
| Lihat Daftar Transaksi Wilayahnya | ❌ | ✔️ (Read-only) | ✔️ | ✔️ |
| Verifikasi Pembayaran (Persetujuan / Penolakan) | ❌ | ❌ | ✔️ | ✔️ |
| Memicu Manual Tagihan Bulanan (Cron Bypass) | ❌ | ❌ | ❌ | ✔️ |
| **Laporan & Ekspor** | | | | |
| Ekspor Laporan Tingkat Kota/Kabupaten | ❌ | ✔️ | ✔️ | ✔️ |
| Ekspor Laporan Tingkat Provinsi | ❌ | ❌ | ✔️ | ✔️ |
| Ekspor Laporan Tingkat Nasional | ❌ | ❌ | ❌ | ✔️ |
| **Notifikasi & Pengaturan** | | | | |
| Terima Notifikasi In-App & Email | ✔️ | ✔️ | ✔️ | ✔️ |
| Ubah Preferensi Notifikasi Pribadi | ✔️ | ✔️ | ✔️ | ✔️ |
| Konfigurasi Template Notifikasi Sistem | ❌ | ❌ | ❌ | ✔️ |
| Lihat Log Audit & Aktivitas (Read-only) | ❌ | ❌ | ❌ | ✔️ |
| CRUD System Settings | ❌ | ❌ | ❌ | ✔️ |
| **Papan Peringkat** | | | | |
| Lihat Top Contributor Nasional / Daerah | ✔️ | ✔️ | ✔️ | ✔️ |

---

## 2.3 Struktur Menu & Sidebar Dinamis

Untuk meningkatkan keamanan di sisi frontend, struktur menu sidebar digenerate secara dinamis oleh backend melalui endpoint `GET /menus`. 

Hubungan visibilitas menu diatur dalam tabel relasional `role_menus`:
1. Saat user berhasil login dan mendapatkan JWT, aplikasi frontend melakukan request ke `GET /menus`.
2. Backend memfilter menu-menu yang diperbolehkan berdasarkan `role_id` milik user yang sedang aktif.
3. Struktur JSON yang dikembalikan berbentuk hierarki menu bersarang (nested menu) dengan kolom `parent_id` untuk dirender langsung oleh komponen sidebar CoreUI.
4. Jika pengguna mencoba mengakses URL path menu yang tidak terdaftar dalam hak aksesnya secara manual, React Router akan memblokir dan mengarahkan ke halaman *403 Unauthorized*.
