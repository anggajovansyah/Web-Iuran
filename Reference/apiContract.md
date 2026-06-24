2. Respons Gagal Validasi (400 Bad Request)
JSON

{
  "success": false,
  "message": "Validasi input gagal.",
  "errors": {
    "nominal_bayar": "Nominal pembayaran harus lebih besar dari 0.",
    "periode_iuran": "Format periode iuran harus YYYYMM (contoh: 202606)."
  }
}

3. Respons Gagal Autentikasi / Akses (401 Unauthorized / 403 Forbidden)
JSON

{
  "success": false,
  "message": "Token tidak valid atau hak akses tidak mencukupi."
}

4. Respons Data Tidak Ditemukan (404 Not Found)
JSON

{
  "success": false,
  "message": "Sumber daya yang diminta tidak ditemukan."
}

🛠️ Modul 1: RBAC (Roles, Permissions & Menus)
1.1 Roles Management

    GET /roles

        Deskripsi: Mengambil daftar semua role (mendukung pagination & search).

        Query Params: page=1, limit=10, search=Admin

        Respons (200): Array objek role.

    POST /roles

        Deskripsi: Membuat role baru.

        Body:
        JSON

        {
          "id": "ROLE_ADM",
          "nama_role": "Administrator",
          "deskripsi": "Akses penuh ke seluruh sistem"
        }

    GET /roles/:id

        Deskripsi: Mengambil detail spesifik satu role.

    PUT /roles/:id

        Deskripsi: Memperbarui data nama atau deskripsi role.

    DELETE /roles/:id

        Deskripsi: Menghapus role jika tidak ada user yang terikat.

1.2 Permissions Management

    GET /permissions

        Deskripsi: Mengambil semua daftar hak akses yang tersedia berdasarkan modul.

        Query Params: modul=iuran

    PUT /roles/:id/permissions

        Deskripsi: Sinkronisasi matriks permissions ke role tertentu (menyusun ulang hubungan role_permissions).

        Body:
        JSON

        {
          "permission_ids": ["PERM_IURAN_VIEW", "PERM_IURAN_CREATE"]
        }

1.3 Menus Management

    GET /menus

        Deskripsi: Mengambil struktur hierarki menu (nested menu berdasarkan parent_id) untuk rendering di sidebar.

    POST /menus

        Deskripsi: Menambahkan item menu baru.

        Body:
        JSON

        {
          "id": "MENU_IURAN",
          "parent_id": null,
          "judul_menu": "Manajemen Iuran",
          "url_path": "/iuran/dashboard",
          "icon": "cil-money",
          "urutan": 2,
          "is_active": true
        }

    PUT /menus/:id

        Deskripsi: Memperbarui konfigurasi menu.

    PUT /roles/:id/menus

        Deskripsi: Mengatur visibilitas menu berdasarkan role (menyusun tabel role_menus).

        Body:
        JSON

        {
          "menu_ids": ["MENU_DASHBOARD", "MENU_IURAN"]
        }

🗺️ Modul 2: Wilayah (Provinsi → Kota → Kabupaten)

    GET /wilayah/provinsi

        Deskripsi: Mengambil seluruh data provinsi.

    POST /wilayah/provinsi

        Deskripsi: Menambahkan data provinsi baru (Kode standar BPS/Kemendagri).

        Body: { "id_provinsi": "32", "nama_provinsi": "Jawa Barat" }

    PUT /wilayah/provinsi/:id

        Deskripsi: Mengubah nama provinsi.

    GET /wilayah/provinsi/:id_provinsi/kota

        Deskripsi: Mengambil daftar kota yang berada di bawah provinsi tertentu.

    POST /wilayah/kota

        Deskripsi: Menambahkan data kota baru dengan referensi id_provinsi.

        Body: { "id_kota": "3275", "id_provinsi": "32", "nama_kota": "Kota Bekasi" }

    GET /wilayah/provinsi/:id_provinsi/kabupaten

        Deskripsi: Mengambil daftar kabupaten di bawah provinsi tertentu.

    POST /wilayah/kabupaten

        Deskripsi: Menambahkan kabupaten baru.

👥 Modul 3: Users & Profiles
3.1 Autentikasi

    POST /auth/register

        Deskripsi: Registrasi mandiri user baru. Otomatis men-generate id menggunakan format sequensial per kota dan tahun via tabel user_id_sequences.

        Body:
        JSON

        {
          "username": "anggajov",
          "email": "angga@example.com",
          "password": "SecurePassword123",
          "nama_lengkap": "Angga Jovansyah",
          "id_provinsi": "32",
          "id_kota": "3275"
        }

    POST /auth/login

        Deskripsi: Verifikasi kredensial. Menangani pembatasan login_attempts dan penguncian akun via locked_until.

        Body: { "username": "anggajov", "password": "SecurePassword123" }

        Respons (200): Mengembalikan token JWT dan objek basic user profile.

    POST /auth/verify-email

        Deskripsi: Memverifikasi akun menggunakan token dari tabel auth_tokens.

        Body: { "token": "xyz12345token_string" }

3.2 Manajemen Akun & Profil

    GET /users

        Deskripsi: List user global untuk admin dengan filter wilayah dan status.

        Query Params: id_kota=3275&status=ACTIVE

    GET /users/:id

        Deskripsi: Detail informasi user lengkap dengan gabungan data user_profiles.

    PUT /users/:id

        Deskripsi: Mengubah status atau role user (Khusus Admin/Superadmin).

        Body: { "role_id": "ROLE_PREM", "status": "SUSPENDED" }

    DELETE /users/:id

        Deskripsi: Melakukan Soft Delete dengan mengisi kolom deleted_at.

    GET /profile/me

        Deskripsi: Mengambil profil diri user yang sedang login (berdasarkan token).

    PUT /profile/me

        Deskripsi: Memperbarui informasi personal profile.

        Content-Type: multipart/form-data (jika mengunggah foto_profil).

        Body: Nama lengkap, NIK, No Whatsapp, Alamat, Foto Profil.

💰 Modul 4: Iuran (Tagihan & Transaksi)
4.1 Metode Pembayaran

    GET /metode-pembayaran

        Deskripsi: Mengambil daftar metode pembayaran yang aktif (is_active: true).

    POST /metode-pembayaran

        Deskripsi: Menambahkan metode pembayaran baru (Admin).

        Body: { "nama_metode": "QRIS Dana", "tipe": "PAYMENT_GATEWAY", "biaya_admin": 1000, "instruksi": "Pindai kode QR berikut..." }

    PUT /metode-pembayaran/:id

        Deskripsi: Memperbarui konfigurasi atau menonaktifkan metode pembayaran.

4.2 Tagihan Iuran (YYYYMM)

    GET /tagihan

        Deskripsi: Melihat daftar seluruh tagihan (Fungsi kontrol Admin).

        Query Params: periode_iuran=202606&status_tagihan=BELUM_BAYAR

    GET /tagihan/me

        Deskripsi: Digunakan oleh user untuk melihat riwayat atau daftar kewajiban iurannya sendiri.

        Logika UI: Hanya memunculkan periode_iuran <= Bulan berjalan saat ini (Server Time). Tagihan bulan depan tidak akan muncul karena record belum di-generate oleh sistem otomatis (Cron Job).

    POST /tagihan/cron-trigger

        Deskripsi: Endpoint khusus yang diamankan (Secret API Key) untuk memicu pembuatan tagihan bulanan secara manual apabila sistem otomatis mengalami kendala.

4.3 Transaksi Pembayaran

    POST /tagihan/:id/bayar

        Deskripsi: User mengajukan pembayaran untuk tagihan spesifik dengan nominal bebas (nominal > 0).

        Content-Type: multipart/form-data

        Body:

            metode_id (String)

            nominal_bayar (Integer / Long) -> Validasi harus > 0

            bukti_transfer (File)

        Logika Sistem: Membuat baris data di tabel transaksi_iuran dengan status awal PENDING.

    GET /transaksi

        Deskripsi: Menampilkan antrean transaksi masuk untuk divalidasi oleh admin.

        Query Params: status_transaksi=PENDING

    PUT /transaksi/:id/verifikasi

        Deskripsi: Tindakan persetujuan atau penolakan bukti transfer oleh Admin.

        Body:
        JSON

        {
          "status_transaksi": "SUCCESS", 
          "keterangan": "Pembayaran valid, sudah masuk mutasi rekening."
        }

        Logika Database (ACID Transaction): Jika status diubah menjadi SUCCESS, maka sistem secara otomatis akan menghitung akumulasi nilai dan melakukan pembaruan pada tabel tagihan_iuran:

            total_terbayar = total_terbayar + nominal_bayar

            status_tagihan diubah menjadi LUNAS.

🔔 Modul 5: Notifikasi & Preferensi

    GET /notifikasi

        Deskripsi: Mengambil kotak masuk notifikasi in-app milik user.

        Query Params: is_read=false

    PUT /notifikasi/:id/read

        Deskripsi: Menandai satu pesan notifikasi tertentu sebagai telah dibaca.

    PUT /notifikasi/read-all

        Deskripsi: Menandai semua pesan notifikasi user sebagai telah dibaca sekaligus.

    GET /notifikasi/preferences

        Deskripsi: Mengambil konfigurasi centang preferensi saluran distribusi notifikasi (tabel pref_notifikasi).

    PUT /notifikasi/preferences

        Deskripsi: Memperbarui pilihan pengiriman notifikasi (contoh: mematikan notifikasi ringkasan mingguan via email).

📊 Modul 6: Laporan & Export

    GET /laporan

        Deskripsi: Melihat daftar berkas laporan yang pernah dibuat atau sedang diproses (PROCESSING).

    POST /laporan/generate

        Deskripsi: Mengajukan pembuatan dokumen rekapitulasi iuran (Skema Background Worker / Queue).

        Body:
        JSON

        {
          "judul": "Rekap Iuran Bulanan Wilayah Bekasi Juni 2026",
          "tipe_file": "EXCEL",
          "cakupan": "PROVINSI",
          "filter_params": {
            "id_provinsi": "32",
            "id_kota": "3275",
            "periode_iuran": 202606
          }
        }

    GET /laporan/:id/download

        Deskripsi: Mengunduh file laporan fisik jika statusnya sudah READY. Mengembalikan stream file langsung dari direktori penyimpanan internal atau cloud penyedia objek.

⚙️ Modul 7: CMS, App Settings & Audit Trail

    GET /faqs

        Deskripsi: Mengambil list FAQ yang dapat dikonsumsi oleh halaman bantuan umum (landing page / dashboard).

    POST /faqs | PUT /faqs/:id | DELETE /faqs/:id

        Deskripsi: Manajemen manajemen konten tanya-jawab oleh tim humas/admin aplikasi.

    GET /settings

        Deskripsi: Mengambil variabel konfigurasi aplikasi secara global.

    PUT /settings/:key_name

        Deskripsi: Memperbarui value settings aplikasi (contoh: mengubah limit nominal minimal, status maintenance mode sistem, dsb).

    GET /audit-logs

        Deskripsi: Menampilkan jejak rekam digital aktivitas sistem (Khusus Superadmin untuk keperluan forensik data jika terjadi kejanggalan nilai saldo). Mendukung filtering berdasarkan entity_name dan action.
        """