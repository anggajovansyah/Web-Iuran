# PRD Bagian 1: Pendahuluan

## 1.1 Latar Belakang Masalah

Dalam pengelolaan iuran pada organisasi, komunitas, atau wilayah administratif (RT/RW/Kelurahan), proses manual sering kali menghadapi hambatan yang signifikan. Beberapa masalah utama yang sering ditemui meliputi:
1. **Ketidakakuratan Pencatatan**: Kesalahan manusia (human error) dalam merekapitulasi jumlah pembayaran iuran dari ratusan atau ribuan anggota.
2. **Kesulitan Pelacakan Tunggakan**: Minimnya sistem peringatan otomatis untuk mengidentifikasi anggota yang menunggak pembayaran di bulan berjalan atau bulan-bulan sebelumnya.
3. **Kurangnya Transparansi**: Anggota kesulitan untuk melihat riwayat pembayaran mereka secara instan dan memverifikasi apakah dana yang mereka setorkan telah dicatat dengan benar.
4. **Lambatnya Pelaporan Keuangan**: Proses penyusunan laporan keuangan untuk tingkat wilayah (Kabupaten, Kota, Provinsi, hingga Nasional) membutuhkan waktu lama karena data tersebar di berbagai catatan fisik atau spreadsheet yang terfragmentasi.

Untuk mengatasi permasalahan tersebut, **Sistem Iuran (Dues Management System)** dirancang sebagai platform digital berbasis web terintegrasi. Sistem ini mendigitalisasi seluruh siklus pengelolaan iuran—mulai dari pendaftaran anggota, penagihan otomatis setiap bulan, pembayaran fleksibel oleh pengguna, verifikasi pembayaran oleh admin, hingga penyusunan laporan keuangan real-time berbasis wilayah administratif.

## 1.2 Tujuan dan Manfaat Sistem

### Tujuan Proyek
1. **Dapat Diandalkan**: Membangun sistem yang menjamin konsistensi data keuangan menggunakan transaksi ACID database.
2. **Skalabel dan Hierarkis**: Mengelola wilayah secara berjenjang (Nasional $\rightarrow$ Provinsi $\rightarrow$ Kota $\rightarrow$ Kabupaten) dengan pembatasan hak akses admin wilayah secara ketat.
3. **Fleksibel**: Memberikan kebebasan bagi pengguna untuk membayar iuran secara bertahap atau sekaligus dengan nominal bebas tanpa batas minimum nominal pembayaran.
4. **Transparan dan Akuntabel**: Menyediakan audit log permanen (immutable) yang mencatat setiap aksi administratif untuk mendeteksi potensi kecurangan atau anomali data.

### Manfaat Proyek
* **Bagi Pengguna (Warga/Anggota)**: Kemudahan melakukan pembayaran iuran melalui berbagai metode, menerima notifikasi real-time, melacak riwayat pembayaran pribadi, dan melihat kontribusi mereka pada papan peringkat (Top Contributor).
* **Bagi Administrator Wilayah (Provinsi/Kota/Kabupaten)**: Mempermudah pemantauan kepatuhan pembayaran di wilayahnya, mempercepat proses verifikasi transaksi, serta memfasilitasi ekspor laporan berkala ke format PDF dan Excel.
* **Bagi Administrator Pusat**: Kontrol penuh terhadap konfigurasi sistem global, audit log komprehensif, pengelolaan akun admin wilayah, dan pemantauan rekapitulasi iuran skala nasional.

## 1.3 Cakupan dan Batasan Proyek

### Cakupan (Scope)
* **Manajemen Pengguna & RBAC**: Pendaftaran pengguna mandiri dengan penerbitan ID unik berbasis wilayah, login dengan sistem pembatasan brute force, pengelolaan profil diri, dan kontrol akses menu dinamis.
* **Manajemen Wilayah**: Pengelolaan wilayah administratif Indonesia yang terbagi dalam tiga tingkat: Provinsi, Kota, dan Kabupaten.
* **Sistem Tagihan & Pembayaran**: Penagihan iuran otomatis setiap awal bulan, sistem pembayaran nominal bebas dengan verifikasi bukti transfer manual oleh admin.
* **Audit Trail**: Pencatatan riwayat audit atas perubahan data oleh admin secara otomatis.
* **Laporan & Ekspor**: Penyusunan laporan keuangan real-time dalam bentuk PDF dan Excel yang diolah secara asynchronous (background worker).
* **Notifikasi**: Sistem pengiriman pesan pemberitahuan in-app dan email untuk transaksi, registrasi, dan peringatan audit.

### Batasan (Out of Scope)
* Sistem tidak mengintegrasikan payment gateway otomatis (seperti Midtrans/Xendit) untuk memproses pembayaran instan pada tahap awal ini; pembayaran menggunakan bukti transfer manual yang diunggah ke sistem dan divalidasi oleh admin.
* Integrasi SMS/WhatsApp gateway untuk notifikasi berada di luar cakupan proyek utama, notifikasi dibatasi pada In-App dan Email.
* Data wilayah administratif tidak disinkronkan langsung dengan API eksternal BPS/Kemendagri secara dinamis, melainkan dikelola secara internal melalui menu CRUD Wilayah oleh Admin Pusat.
