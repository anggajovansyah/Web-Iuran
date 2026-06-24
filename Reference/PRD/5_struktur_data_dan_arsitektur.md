# PRD Bagian 5: Struktur Data dan Arsitektur Database

Karena proyek ini dikembangkan dalam rangka tugas mata kuliah **Struktur Data (S1 Informatika)**, arsitektur sistem dirancang dengan mengintegrasikan konsep-konsep struktur data teoretis ke dalam fungsionalitas aplikasi praktis.

---

## 5.1 Implementasi Konsep Struktur Data dalam Sistem

Sistem ini menerapkan beberapa tipe struktur data, baik di tingkat memori aplikasi maupun di penyimpanan database:

```mermaid
graph TD
    A[Struktur Data Teoretis] --> B[Record / Struct]
    A --> C[Tree / Pohon]
    A --> D[Queue / Antrean]
    A --> E[Array / List]
    A --> F[Hash Table / Indexing]

    B --> B1[SQLAlchemy & Pydantic Models]
    C --> C1[Hierarki Wilayah & Nested Menu]
    D --> D1[Background Tasks & Verification Queue]
    E --> E1[Pagination & Aggregated Lists]
    F --> F1[Database Indexing & Fast Lookups]
```

### 1. Record / Struct (Tipe Data Terstruktur)
* **Konsep**: Struktur data yang mengelompokkan elemen-elemen data dengan tipe berbeda ke dalam satu kesatuan.
* **Implementasi**:
  * Di backend, data direpresentasikan menggunakan kelas model SQLAlchemy (seperti `User`, `TransaksiIuran`, `TagihanIuran`) dan schema Pydantic.
  * Di frontend, objek data dideklarasikan menggunakan objek JavaScript terstruktur untuk mempermudah manipulasi state komponen UI.

### 2. Tree / Pohon (Struktur Hierarkis)
* **Konsep**: Struktur data non-linear yang menggambarkan hubungan hierarkis dari satu elemen (*root*) ke elemen anak (*children*).
* **Implementasi**:
  * **Hierarki Wilayah**: Relasi tiga tingkat wilayah administratif (Provinsi $\rightarrow$ Kota $\rightarrow$ Kabupaten) menggunakan relasi kunci tamu (*foreign key*) bertingkat.
  * **Nested Menu (Sidebar)**: Menu aplikasi disimpan menggunakan struktur pohon berbasis relasi *Self-Referencing* pada tabel `menus` menggunakan kolom `parent_id`. Backend melakukan traverse pohon menu ini untuk menyusun JSON bersarang sebelum dikirim ke frontend.

### 3. Queue / Antrean (First-In, First-Out - FIFO)
* **Konsep**: Struktur data linear di mana elemen baru dimasukkan dari satu ujung (*rear*) dan elemen lama dikeluarkan dari ujung lainnya (*front*).
* **Implementasi**:
  * **Antrean Verifikasi Transaksi**: Daftar transaksi dengan status `PENDING` dikelola sebagai antrean verifikasi bagi admin. Admin memproses transaksi ini satu per satu (FIFO).
  * **Asynchronous Task Queue**: Proses ekspor laporan fisik (PDF/Excel) dimasukkan ke dalam antrean *background worker* FastAPI untuk dieksekusi secara berurutan agar tidak menghambat kinerja aplikasi utama.

### 4. Array / List (Struktur Linear Dinamis)
* **Konsep**: Koleksi elemen data yang disusun secara berurutan dan diakses melalui indeks.
* **Implementasi**:
  * Digunakan untuk menampung hasil query database sebelum diproses (seperti daftar Top Contributor, daftar notifikasi terbaru, dan daftar metode pembayaran).
  * Operasi penyaringan (*filtering*), pengurutan (*sorting*), dan pembatasan data (*pagination*) dilakukan pada struktur list ini untuk mengoptimalkan memori server.

### 5. Hash Table & B-Tree (Pencarian Cepat)
* **Konsep**: Struktur data yang memetakan kunci (*keys*) ke nilai (*values*) menggunakan fungsi hash untuk operasi pencarian waktu konstan $O(1)$.
* **Implementasi**:
  * Database SQLite/SQLAlchemy secara otomatis membuat indeks berbasis B-Tree pada kolom Kunci Utama (*Primary Key*) dan Kunci Unik (*Unique Key*) seperti `id`, `username`, `email`, dan kombinasi `(id_kota, status)`. Hal ini mempercepat operasi pencarian data selama proses login dan validasi pembayaran.

---

## 5.2 Desain Database Relasional

Sistem menggunakan database relasional dengan skema terstruktur untuk menjaga konsistensi data finansial. Berikut adalah ringkasan entitas utama berdasarkan spesifikasi DBML:

1. **RBAC & Menu**:
   * `roles` $\rightarrow$ Menyimpan data peran pengakses (Admin Pusat, Admin Provinsi, dll).
   * `menus` $\rightarrow$ Menyimpan data navigasi sidebar dengan relasi self-referencing.
   * `role_menus` $\rightarrow$ Tabel relasi banyak-ke-banyak (Many-to-Many) antara peran dan menu yang boleh diakses.

2. **Hierarki Wilayah**:
   * `provinsi` $\rightarrow$ Entitas wilayah tingkat 1.
   * `kota` $\rightarrow$ Entitas wilayah tingkat 2 (merujuk ke `provinsi`).
   
3. **Users & Profiles**:
   * `users` $\rightarrow$ Data autentikasi inti, status akun, dan rujukan wilayah.
   * `user_profiles` $\rightarrow$ Relasi Satu-ke-Satu (1:1) dengan `users` untuk menyimpan metadata profil tambahan.
   * `user_id_sequences` $\rightarrow$ Tabel bantu untuk generator ID Unik Pengguna.
   * `auth_tokens` $\rightarrow$ Token sekali pakai untuk verifikasi email dan reset sandi.

4. **Keuangan (Iuran)**:
   * `metode_pembayaran` $\rightarrow$ Daftar opsi pembayaran yang tersedia (Manual/Gateway).
   * `tagihan_iuran` $\rightarrow$ Menyimpan total iuran bulanan warga per periode `YYYYMM`.
   * `transaksi_iuran` $\rightarrow$ Mencatat detail riwayat penyetoran uang dan bukti transfer fisik.

5. **Notifikasi & Audit**:
   * `notifikasi` $\rightarrow$ Menyimpan pesan keluar untuk In-App dan Email.
   * `pref_notifikasi` $\rightarrow$ Konfigurasi saluran notifikasi terpilih milik pengguna.
   * `laporan` $\rightarrow$ Metadata file laporan PDF/Excel yang di-generate.
   * `audit_logs` $\rightarrow$ Log immutable aktivitas administratif admin.

---

## 5.3 Logika Algoritma Khusus

### Algoritma Pembuatan ID Unik Pengguna (KF-14)
Untuk menjamin ID pengguna bersifat temporal dan geografis tanpa terjadinya duplikasi (*race condition*), sistem menerapkan algoritma pembuatan ID berikut:

```
[Mulai Registrasi]
       │
       ▼
Ambil id_kota & Tahun Registrasi (cth: id_kota="3275" -> Bekasi, tahun=2026)
       │
       ▼
Buka Transaksi Database (ACID)
       │
       ▼
Cari baris pada tabel `user_id_sequences` dengan kota_id="3275" & tahun=2026 (Row Lock / SELECT FOR UPDATE)
       │
 ┌─────┴──────────┐
 │ Ada Datanya?   │
 └─────┬────┬─────┘
       │    │
  TIDAK│    │YA
       │    │
       │    ▼
       │  Ambil next_seq (cth: 12)
       │  Update next_seq = next_seq + 1
       │    │
       │    ▼
       │  Format ID = "3275/2026/012" (Zero-padding ke 3 digit)
       │    │
       ▼    │
  Buat baris baru, next_seq = 2             │
  Format ID = "3275/2026/001"               │
       │                                    │
       └──────────────────┬─────────────────┘
                          │
                          ▼
             Simpan Record Pengguna Baru
                          │
                          ▼
              Commit Transaksi Database
                          │
                          ▼
                      [Selesai]
```

### Algoritma ACID Sinkronisasi Pembayaran
Ketika transaksi disetujui, sistem wajib menjamin konsistensi antara status transaksi dan total iuran terbayar:
1. Mulai transaksi database.
2. Ubah `status_transaksi` dari `PENDING` menjadi `SUCCESS` pada `transaksi_iuran`.
3. Kunci baris `tagihan_iuran` yang bersangkutan.
4. Perbarui data tagihan: `total_terbayar = total_terbayar + nominal_bayar`.
5. Ubah `status_tagihan` menjadi `LUNAS`.
6. Jika terjadi kesalahan di salah satu langkah, jalankan **Rollback** untuk mengembalikan database ke keadaan semula.
7. Jika sukses, jalankan **Commit** dan picu pengiriman notifikasi transaksi sukses.
