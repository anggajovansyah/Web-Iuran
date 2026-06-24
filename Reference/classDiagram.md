// ==========================================
// 1. RBAC — ROLES, PERMISSIONS & MENU
// ==========================================

Table roles {
  id          varchar(35) [pk]
  nama_role   varchar     [not null]
  deskripsi   varchar     [null]
  created_at  timestamp   [default: `now()`]
}


Table menus {
  id           varchar(35) [pk]
  parent_id    varchar(35) [null, ref: > menus.id] // Self-referencing nested menu
  judul_menu   varchar     [not null]
  url_path     varchar     [not null]
  icon         varchar     [null]
  urutan       int         [default: 0]
  is_active    boolean     [default: true]
}

Table role_menus {
  role_id  varchar(35) [ref: > roles.id]
  menu_id  varchar(35) [ref: > menus.id]

  Indexes {
    (role_id, menu_id) [pk]
  }
}

// ==========================================
// 2. WILAYAH — 3 LEVEL: PROVINSI → KOTA → KABUPATEN
// ==========================================

Table provinsi {
  id_provinsi    varchar(10) [pk] // Menggunakan kode standar wilayah (cth: '32')
  nama_provinsi  varchar     [not null]
  created_at     timestamp   [default: `now()`]
  updated_at     timestamp   [null]
}

Table kota {
  id_kota        varchar(10) [pk] // Cth: '3275'
  id_provinsi    varchar(10) [not null, ref: > provinsi.id_provinsi]
  nama_kota      varchar     [not null]
  created_at     timestamp   [default: `now()`]
  updated_at     timestamp   [null]
}


// ==========================================
// 3. USERS & PROFILES
// ==========================================

Table user_id_sequences {
  id        int         [pk, increment]
  kota_id   varchar(35) [not null, ref: > kota.id_kota]
  tahun     int         [not null]
  next_seq  int         [not null, default: 1]

  Indexes {
    (kota_id, tahun) [unique]
  }
}

Table users {
  id                 varchar(35)  [pk]
  role_id            varchar(35)  [not null, ref: > roles.id]
  username           varchar      [not null, unique]
  email              varchar      [not null, unique]
  password_hash      varchar      [not null]
  login_attempts     int          [not null, default: 0]
  locked_until       timestamp    [null]
  last_login_at      timestamp    [null]
  email_verified_at  timestamp    [null]
  status             varchar      [not null, default: 'ACTIVE'] // 'ACTIVE', 'SUSPENDED'
  id_provinsi        varchar(10)  [null, ref: > provinsi.id_provinsi]
  id_kota            varchar(10)  [null, ref: > kota.id_kota]
  created_at         timestamp    [default: `now()`]
  updated_at         timestamp    [null]
  deleted_at         timestamp    [null]

  Indexes {
    id
    email
    (id_kota, status)
    (id_provinsi, status)
    role_id
  }
}

Table user_profiles {
  id            varchar(35) [pk]
  user_id       varchar(35) [unique, not null, ref: - users.id] // 1:1 Relasi
  nama_lengkap  varchar     [not null]
  nik           varchar(16) [unique, null]
  no_whatsapp   varchar     [null]
  foto_profil   varchar     [null]
  alamat        text        [null]
  updated_at    timestamp   [null]
}

// ==========================================
// 4. AUTH TOKENS
// ==========================================

Table auth_tokens {
  id          varchar(35) [pk]
  user_id     varchar(35) [not null, ref: > users.id]
  tipe        varchar     [not null] // 'EMAIL_VERIFICATION', 'PASSWORD_RESET'
  token       varchar     [not null, unique]
  expires_at  timestamp   [not null]
  used_at     timestamp   [null]
  created_at  timestamp   [default: `now()`]

  Indexes {
    token
    (user_id, tipe)
  }
}

// ==========================================
// 5. IURAN — TAGIHAN & TRANSAKSI
// ==========================================

Table metode_pembayaran {
  id            varchar(35) [pk]
  nama_metode   varchar     [not null] // 'QRIS', 'Transfer BCA'
  tipe          varchar     [not null] // 'MANUAL', 'PAYMENT_GATEWAY'
  biaya_admin   bigint      [default: 0]
  instruksi     text        [null]
  is_active     boolean     [default: true]
}

Table tagihan_iuran {
  id              varchar(35) [pk]
  user_id         varchar(35) [not null, ref: > users.id]
  periode_iuran   int         [not null] // Format: YYYYMM (cth: 202606)
  status_tagihan  varchar     [not null, default: 'BELUM_BAYAR'] // 'BELUM_BAYAR', 'TUNGGAKAN', 'LUNAS'
  total_terbayar  bigint      [default: 0] // Mengakomodasi nominal bebas
  jatuh_tempo     date        [not null]
  created_at      timestamp   [default: `now()`]
  updated_at      timestamp   [null]

  Indexes {
    (user_id, periode_iuran) [unique] // 1 user = 1 tagihan per bulan
    (status_tagihan, jatuh_tempo)
  }
}

Table transaksi_iuran {
  id              varchar(35) [pk]
  tagihan_id      varchar(35) [not null, ref: > tagihan_iuran.id]
  metode_id       varchar(35) [not null, ref: > metode_pembayaran.id]
  nominal_bayar   bigint      [not null, note: 'CHECK (nominal_bayar > 0)']
  status_transaksi varchar    [not null, default: 'PENDING'] // 'PENDING', 'SUCCESS', 'FAILED'
  bukti_transfer  varchar     [null]
  waktu_bayar     timestamp   [null]
  created_at      timestamp   [default: `now()`]

  Indexes {
    tagihan_id
  }
}

// ==========================================
// 6. NOTIFIKASI
// ==========================================

Table notifikasi {
  id            int         [pk, increment]
  user_id       varchar(35) [not null, ref: > users.id]
  tipe_notif    varchar     [not null] // 'IURAN_SUCCESS', 'USER_BARU', dll.
  judul         varchar     [not null]
  pesan         text        [not null]
  is_read       boolean     [not null, default: false]
  data_payload  json        [null]
  sent_inapp    boolean     [default: false]
  sent_email    boolean     [default: false]
  sent_at       timestamp   [null]
  created_at    timestamp   [default: `now()`]

  Indexes {
    (user_id, is_read)
    (user_id, created_at)
    created_at
  }
}

Table pref_notifikasi {
  id                           int         [pk, increment]
  user_id                      varchar(35) [unique, not null, ref: - users.id] // 1:1 Relasi
  notif_iuran_sukses           boolean     [default: true]
  notif_iuran_gagal            boolean     [default: true]
  notif_pengingat_iuran        boolean     [default: true]
  notif_naik_peringkat         boolean     [default: true]
  notif_user_baru              boolean     [default: true]
  notif_ringkasan_harian       boolean     [default: false]
  notif_ringkasan_mingguan     boolean     [default: true]
  notif_laporan_siap           boolean     [default: true]
  notif_aktivitas_mencurigakan boolean     [default: true]
  via_inapp                    boolean     [default: true]
  via_email                    boolean     [default: true]
  updated_at                   timestamp   [null]
}

// ==========================================
// 7. LAPORAN & EXPORT
// ==========================================

Table laporan {
  id                varchar(35) [pk]
  dibuat_oleh       varchar(35) [not null, ref: > users.id]
  judul             varchar     [not null]
  tipe_file         varchar     [not null] // 'PDF', 'EXCEL'
  cakupan           varchar     [not null] // 'NASIONAL', 'PROVINSI'
  filter_params     json        [null]
  status            varchar     [not null, default: 'PROCESSING'] // 'READY', 'FAILED'
  file_path         varchar     [null]
  ukuran_file       bigint      [null]
  keterangan_error  varchar     [null]
  created_at        timestamp   [default: `now()`]
  selesai_at        timestamp   [null]

  Indexes {
    dibuat_oleh
    (status, created_at)
  }
}

// ==========================================
// 9. AUDIT TRAIL
// ==========================================

Table audit_logs {
  id           int         [pk, increment]
  user_id      varchar(35) [null, ref: > users.id]
  action       varchar     [not null] // 'CREATE', 'LOGIN_FAILED', dll.
  entity_name  varchar     [not null] // 'tagihan_iuran', 'users', dll.
  entity_id    varchar(35) [null]
  old_values   json        [null]
  new_values   json        [null]
  ip_address   varchar     [null]
  user_agent   varchar     [null]
  keterangan   varchar     [null]
  created_at   timestamp   [default: `now()`]

  Indexes {
    (entity_name, entity_id)
    (user_id, action)
    created_at
    action
  }
}

// ==========================================
// 10. SYSTEM CONFIGURATIONS
// ==========================================

Table system_settings {
  key         varchar(50) [pk]
  value       text        [not null]
  description varchar     [null]
  updated_at  timestamp   [null]
}

Table quick_pay_options {
  id          int         [pk, increment]
  nominal     bigint      [not null, unique]
  label       varchar     [null]
  created_at  timestamp   [default: `now()`]
}