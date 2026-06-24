ID	Kebutuhan	Penjelasan
    
KF-01	Registrasi Akun Pengguna	"Sistem menyediakan mekanisme pendaftaran akun baru bagi pengguna umum. Setelah registrasi berhasil, sistem secara otomatis menerbitkan ID unik dan mengirimkan email verifikasi.
•	Pengguna mengisi formulir registrasi: nama lengkap, email, kata sandi, dan memilih kota/kabupaten domisili.
•	Sistem memvalidasi format email dan kekuatan kata sandi sebelum menyimpan data.
•	Sistem membuat ID unik otomatis dengan format idKota/TahunDibuat/KodeUnik, contoh: 001/2026/001.
•	Sistem mengirim email verifikasi; akun baru aktif hanya setelah tautan verifikasi diklik.
•	Pengguna wajib melengkapi profil sebelum dapat melakukan iuran pertama."
KF-02	Login & Logout	"Semua pengguna dan admin mengakses sistem melalui mekanisme autentikasi berbasis email dan kata sandi, dengan perlindungan terhadap percobaan login berulang.
•	Login menggunakan kombinasi email dan kata sandi yang telah terdaftar.
•	Sistem membatasi percobaan login gagal maksimal 5 kali; akun dikunci sementara setelah batas tercapai.
•	Tersedia fitur lupa kata sandi melalui tautan reset yang dikirim ke email terdaftar.
•	Sesi pengguna berakhir otomatis setelah periode tidak aktif yang dapat dikonfigurasi oleh Admin Pusat.
•	Setiap login dan logout dicatat di log aktivitas sistem."
KF-03	Manajemen Profil Akun	"Pengguna dan admin dapat memperbarui informasi profil pribadi mereka. Admin Pusat memiliki kewenangan tambahan untuk mengelola akun pengguna lain.
•	Pengguna dapat memperbarui nama, nomor telepon, dan foto profil kapan saja.
•	Pengguna dapat mengganti kata sandi dengan mengonfirmasi kata sandi lama terlebih dahulu.
•	ID unik pengguna bersifat permanen dan tidak dapat diubah setelah diterbitkan.
•	Admin Pusat dapat menonaktifkan, mengaktifkan kembali, atau menghapus akun pengguna manapun.
•	Setiap perubahan pada akun dicatat secara otomatis di log aktivitas."
KF-04	Hak Akses Admin Pusat   serta Pembuatan & Pengelolaan Akun Admin	"Admin Pusat adalah peran dengan kewenangan tertinggi dalam sistem. Seluruh data, pengaturan, log, dan laporan dapat diakses serta dikelola dan Admin Pusat bertanggung jawab atas siklus hidup seluruh akun admin di sistem, mulai dari pembuatan hingga penghapusan.
•	CRUD (Create, Read, Update, Delete) seluruh data: pengguna, provinsi, kota, kabupaten, dan iuran.
•	Membuat, mengubah, menonaktifkan, dan menghapus akun admin di semua tingkat hierarki.
•	Mengakses log CRUD dan log iuran secara keseluruhan untuk keperluan audit.
•	Mengekspor laporan tingkat nasional ke format PDF maupun Excel.
•	Melihat Top Contributor di semua tingkatan: nasional, provinsi, kota, dan kabupaten.
•	Admin Pusat dapat membuat akun admin untuk setiap tingkat (Provinsi, Kota, Kabupaten).
•	Setiap akun admin dikaitkan secara eksplisit dengan satu wilayah kewenangannya.
•	Admin Pusat dapat menonaktifkan sementara atau menghapus permanen akun admin kapan saja.
•	Sistem mencatat seluruh perubahan pada akun admin di log audit secara otomatis.
Admin yang dinonaktifkan tidak dapat login hingga diaktifkan kembali oleh Admin Pusat."
KF-05	Hak Akses Admin Provinsi	"Admin Provinsi berwenang mengelola data kota yang berada dalam wilayah provinsinya. Akses ke provinsi lain sepenuhnya diblokir oleh sistem.
•	CRUD data kota-kota yang secara administratif berada di bawah provinsinya saja.
•	Melihat rekapitulasi iuran seluruh kota dalam provinsi yang ditugaskan.
•	Mengekspor laporan tingkat provinsi ke PDF dan Excel.
•	Tidak dapat mengakses atau memodifikasi data yang berada di luar wilayah provinsinya.
•	Menerima notifikasi aktivitas dan ringkasan iuran harian/mingguan untuk provinsinya."
KF-06	Hak Akses Admin Kota & Kabupaten	"Admin Kota & Kabupaten hanya memiliki akses baca (read-only) terhadap data yang berada dalam kota / Kabupatennya. Tidak ada hak modifikasi data apapun.
•	Dapat melihat daftar pengguna yang terdaftar di kota / Kabupatennya.
•	Dapat melihat rekap iuran dan statistik bulanan untuk kota / Kabupatennya.
•	Tidak memiliki hak Create, Update, maupun Delete untuk data apapun.
•	Dapat mengekspor laporan tingkat kota ke PDF dan Excel.
•	Menerima notifikasi pengguna baru dan ringkasan iuran di kota / Kabupatennya."
KF-07	Pembayaran Iuran oleh User	"Pengguna terdaftar dapat melakukan iuran kapan saja dengan nominal yang ditentukan sendiri tanpa batas minimum. Iuran adalah kewajiban setiap pengguna aktif.
•	Pengguna wajib melakukan minimal satu iuran setiap bulan nya.
•	Nominal iuran bersifat bebas tanpa minimum - pengguna memasukkan jumlah sesuai kemampuan.
•	Sistem mencatat waktu, nominal, dan ID pengguna pada setiap transaksi yang dilakukan.
•	Setiap iuran diberi nomor transaksi unik sebagai referensi dan bukti pembayaran.
•	Riwayat seluruh iuran pribadi dapat dilihat oleh pengguna pada halaman iuran."
KF-08	Validasi & Status Transaksi	"Sistem memvalidasi setiap transaksi sebelum diproses dan memberikan status yang jelas kepada pengguna. Admin Pusat dapat memantau seluruh transaksi.
•	Sistem memvalidasi input sebelum memproses (nominal harus lebih dari 0, format angka valid).
•	Setiap transaksi memiliki status: Sukses, Gagal, atau Pending.
•	Pengguna menerima notifikasi real-time segera setelah status transaksi berubah.
•	Admin Pusat dapat melihat seluruh riwayat transaksi dengan filter status, tanggal, dan wilayah.
•	Transaksi gagal disimpan di log beserta kode dan keterangan penyebab kegagalan."
KF-09	Top Contributor Nasional, Provinsi, Kota & Kabupaten	"Papan peringkat nasional menampilkan pengguna dengan total iuran tertinggi dari seluruh penjuru Indonesia, dapat difilter berdasarkan periode waktu.
•	Menampilkan daftar pengguna dengan total iuran tertinggi secara nasional.
•	Dapat difilter berdasarkan periode: mingguan, bulanan, tahunan, dan sepanjang masa.
•	Menampilkan nama (atau inisial jika privasi aktif), asal kota, dan total kontribusi.
•	Peringkat diperbarui secara real-time setelah setiap transaksi sukses tercatat.
•	Seluruh peran dapat melihat papan peringkat nasional ini."
KF-10	CRUD Wilayah (Provinsi, Kota, Kabupaten)	"Sistem mendukung pengelolaan hierarki wilayah administratif Indonesia. Setiap wilayah memiliki kode unik yang menjadi komponen ID pengguna.
•	Admin Pusat dapat membuat, mengubah, dan menghapus data provinsi, kota, dan kabupaten.
•	Admin Provinsi hanya dapat mengelola kota yang berada dalam wilayah provinsinya.
•	Penghapusan wilayah yang masih memiliki pengguna aktif harus dikonfirmasi dan dicatat di log.
•	Setiap wilayah memiliki kode ID unik (3 digit) yang menjadi bagian dari ID pengguna.
•	Perubahan data wilayah tidak mengubah ID pengguna yang sudah diterbitkan."
KF-11	Log Aktivitas & Audit	"Setiap operasi data yang dilakukan oleh admin dicatat secara otomatis dan permanen. Log dirancang untuk tidak dapat diubah atau dihapus demi menjaga integritas audit serta Seluruh aktivitas transaksi iuran dicatat secara terperinci untuk mendukung rekonsiliasi keuangan dan pemeriksaan audit.
•	Setiap operasi Create, Read, Update, Delete oleh admin dicatat secara otomatis.
•	Log mencakup: waktu, ID admin pelaku, jenis operasi, data sebelum dan sesudah perubahan, serta IP address.
•	Log bersifat immutable - tidak dapat dihapus atau diubah oleh siapapun termasuk Admin Pusat.
•	Tersedia filter log berdasarkan: admin, jenis aksi, rentang waktu, dan wilayah.
•	Admin Pusat dapat mengekspor log audit ke format PDF dan Excel untuk kebutuhan pelaporan.
•	Setiap transaksi iuran dicatat: nomor transaksi, ID user, nominal, waktu, status, dan metode.
•	Log dapat difilter dan diurutkan berdasarkan status, nominal, tanggal, kota, atau provinsi.
•	Tersedia ringkasan statistik otomatis: harian, mingguan, dan bulanan.
•	Sistem mendeteksi dan menandai transaksi yang mencurigakan untuk ditinjau Admin Pusat.
•	Log transaksi terintegrasi dengan fitur pembuatan laporan untuk kemudahan export."
KF-12	Pembuatan & Export Laporan PDF & Excel	"Semua tingkat admin dapat membuat dan mengekspor laporan dalam format PDF sesuai cakupan wilayah kewenangannya masing-masing.
•	Laporan dibuat berdasarkan wilayah kewenangan admin yang melakukan permintaan.
•	Laporan PDF mencakup: ringkasan iuran, daftar transaksi, dan Top Contributor sesuai periode.                                                                                                                  •	File Excel mencakup sheet terpisah untuk: iuran, pengguna, dan ringkasan statistik.
•	Format kolom dioptimalkan untuk analisis pivot-table dan kompatibel dengan Microsoft Excel.
•	Export dapat difilter berdasarkan rentang tanggal, wilayah, dan status transaksi.
•	Admin Pusat dapat membuat laporan nasional yang mencakup semua provinsi.
•	File PDF digenerate di server dengan format terstandarisasi dan siap dicetak.
•	Admin mendapat notifikasi ketika laporan selesai dibuat dan siap diunduh."
KF-13	Notifikasi Transaksi Untuk User, Admin serta Saluran & Preferensi Notifikasi	Sistem mendukung pengiriman notifikasi real-time untuk User (terkait pembayaran sukses, pembayaran gagal beserta alasannya, pengingat iuran berkala, pencapaian peringkat Top Contributor, verifikasi registrasi, dan reset kata sandi) serta notifikasi relevan untuk Admin sesuai wilayahnya (pendaftaran pengguna baru, ringkasan iuran harian/mingguan otomatis, laporan siap diunduh, serta peringatan khusus Admin Pusat untuk aktivitas log mencurigakan dan akun terkunci).Seluruh notifikasi ini dikirimkan melalui satu saluran (In-App dengan ikon lonceng & badge jumlah pesan di navbar), di mana pengguna dan admin dapat bebas mengatur preferensi (mengaktifkan/menonaktifkan) jenis notifikasi tertentu. Selain itu, sistem menjamin riwayat notifikasi tersimpan minimal 30 hari terakhir, dan memberikan hak akses bagi Admin Pusat untuk mengonfigurasi template pesan yang dikirimkan.
KF-14	Generate ID Unik Pengguna	"Sistem menerbitkan ID unik secara otomatis untuk setiap akun baru yang berhasil diverifikasi. Format ID dirancang agar bermakna secara geografis dan temporal.
•	ID dibuat otomatis oleh sistem saat registrasi berhasil; pengguna tidak dapat memilih ID sendiri.
•	Segmen 1 (idKota): kode kota 3 digit (001-999) sesuai kota/kabupaten yang dipilih saat daftar.
•	Segmen 2 (Tahun): tahun registrasi 4 digit, contoh: 2026.
•	Segmen 3 (Kode Unik): nomor urut unik per kombinasi kota+tahun, dimulai dari 001 dengan zero-padding.
•	ID bersifat permanen, tidak dapat diubah, dan ditampilkan di profil serta riwayat transaksi.
•	Jika pengguna ke-999 tercapai untuk satu kota dalam satu tahun, sistem otomatis memperluas ke 4 digit."
