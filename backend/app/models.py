from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Text, BigInteger, JSON, Date
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

class Role(Base):
    __tablename__ = "roles"
    id = Column(String(35), primary_key=True)
    nama_role = Column(String, nullable=False)
    deskripsi = Column(String, nullable=True)
    created_at = Column(DateTime, default=func.now())

class Provinsi(Base):
    __tablename__ = "provinsi"
    id_provinsi = Column(String(10), primary_key=True)
    nama_provinsi = Column(String, nullable=False)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, nullable=True)

class Kota(Base):
    __tablename__ = "kota"
    id_kota = Column(String(10), primary_key=True)
    id_provinsi = Column(String(10), ForeignKey("provinsi.id_provinsi"), nullable=False)
    nama_kota = Column(String, nullable=False)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, nullable=True)

class UserIdSequence(Base):
    __tablename__ = "user_id_sequences"
    id = Column(Integer, primary_key=True, autoincrement=True)
    kota_id = Column(String(35), ForeignKey("kota.id_kota"), nullable=False)
    tahun = Column(Integer, nullable=False)
    next_seq = Column(Integer, default=1, nullable=False)

class User(Base):
    __tablename__ = "users"
    id = Column(String(35), primary_key=True) # idKota/Tahun/Seq
    role_id = Column(String(35), ForeignKey("roles.id"), nullable=False)
    username = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    login_attempts = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime, nullable=True)
    last_login_at = Column(DateTime, nullable=True)
    email_verified_at = Column(DateTime, nullable=True)
    status = Column(String, default="ACTIVE", nullable=False)
    id_provinsi = Column(String(10), ForeignKey("provinsi.id_provinsi"), nullable=True)
    id_kota = Column(String(10), ForeignKey("kota.id_kota"), nullable=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, nullable=True, onupdate=func.now())
    deleted_at = Column(DateTime, nullable=True)

    profile = relationship("UserProfile", back_populates="user", uselist=False)

class UserProfile(Base):
    __tablename__ = "user_profiles"
    id = Column(String(35), primary_key=True)
    user_id = Column(String(35), ForeignKey("users.id"), unique=True, nullable=False)
    nama_lengkap = Column(String, nullable=False)
    nik = Column(String(16), unique=True, nullable=True)
    no_whatsapp = Column(String, nullable=True)
    foto_profil = Column(String, nullable=True)
    alamat = Column(Text, nullable=True)
    updated_at = Column(DateTime, nullable=True, onupdate=func.now())

    user = relationship("User", back_populates="profile")

class AuthToken(Base):
    __tablename__ = "auth_tokens"
    id = Column(String(35), primary_key=True)
    user_id = Column(String(35), ForeignKey("users.id"), nullable=False)
    tipe = Column(String, nullable=False)
    token = Column(String, unique=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=func.now())

class MetodePembayaran(Base):
    __tablename__ = "metode_pembayaran"
    id = Column(String(35), primary_key=True)
    nama_metode = Column(String, nullable=False)
    tipe = Column(String, nullable=False)
    biaya_admin = Column(BigInteger, default=0)
    instruksi = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)

class TagihanIuran(Base):
    __tablename__ = "tagihan_iuran"
    id = Column(String(35), primary_key=True)
    user_id = Column(String(35), ForeignKey("users.id"), nullable=False)
    periode_iuran = Column(Integer, nullable=False) # YYYYMM
    status_tagihan = Column(String, default="BELUM_BAYAR", nullable=False)
    total_terbayar = Column(BigInteger, default=0)
    jatuh_tempo = Column(Date, nullable=False)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, nullable=True, onupdate=func.now())

class TransaksiIuran(Base):
    __tablename__ = "transaksi_iuran"
    id = Column(String(35), primary_key=True)
    tagihan_id = Column(String(35), ForeignKey("tagihan_iuran.id"), nullable=False)
    metode_id = Column(String(35), ForeignKey("metode_pembayaran.id"), nullable=False)
    nominal_bayar = Column(BigInteger, nullable=False)
    status_transaksi = Column(String, default="PENDING", nullable=False)
    bukti_transfer = Column(String, nullable=True)
    waktu_bayar = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=func.now())

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(35), ForeignKey("users.id"), nullable=True)
    action = Column(String, nullable=False)
    entity_name = Column(String, nullable=False)
    entity_id = Column(String(35), nullable=True)
    old_values = Column(JSON, nullable=True)
    new_values = Column(JSON, nullable=True)
    ip_address = Column(String, nullable=True)
    user_agent = Column(String, nullable=True)
    keterangan = Column(String, nullable=True)
    created_at = Column(DateTime, default=func.now())

class Notifikasi(Base):
    __tablename__ = "notifikasi"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(35), ForeignKey("users.id"), nullable=False)
    tipe_notif = Column(String, nullable=False)
    judul = Column(String, nullable=False)
    pesan = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    data_payload = Column(JSON, nullable=True)
    sent_inapp = Column(Boolean, default=False)
    sent_email = Column(Boolean, default=False)
    sent_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=func.now())

class PrefNotifikasi(Base):
    __tablename__ = "pref_notifikasi"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(35), ForeignKey("users.id"), unique=True, nullable=False)
    notif_iuran_sukses = Column(Boolean, default=True)
    notif_iuran_gagal = Column(Boolean, default=True)
    notif_pengingat_iuran = Column(Boolean, default=True)
    notif_naik_peringkat = Column(Boolean, default=True)
    notif_user_baru = Column(Boolean, default=True)
    notif_ringkasan_harian = Column(Boolean, default=False)
    notif_ringkasan_mingguan = Column(Boolean, default=True)
    notif_laporan_siap = Column(Boolean, default=True)
    notif_aktivitas_mencurigakan = Column(Boolean, default=True)
    via_inapp = Column(Boolean, default=True)
    via_email = Column(Boolean, default=True)
    updated_at = Column(DateTime, nullable=True, onupdate=func.now())

class Menu(Base):
    __tablename__ = "menus"
    id = Column(String(35), primary_key=True)
    parent_id = Column(String(35), ForeignKey("menus.id"), nullable=True)
    judul_menu = Column(String, nullable=False)
    url_path = Column(String, nullable=False)
    icon = Column(String, nullable=True)
    urutan = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)

class RoleMenu(Base):
    __tablename__ = "role_menus"
    role_id = Column(String(35), ForeignKey("roles.id"), primary_key=True)
    menu_id = Column(String(35), ForeignKey("menus.id"), primary_key=True)

class Laporan(Base):
    __tablename__ = "laporan"
    id = Column(String(35), primary_key=True)
    dibuat_oleh = Column(String(35), ForeignKey("users.id"), nullable=False)
    judul = Column(String, nullable=False)
    tipe_file = Column(String, nullable=False)
    cakupan = Column(String, nullable=False)
    filter_params = Column(JSON, nullable=True)
    status = Column(String, default="PROCESSING", nullable=False)
    file_path = Column(String, nullable=True)
    ukuran_file = Column(BigInteger, nullable=True)
    keterangan_error = Column(String, nullable=True)
    created_at = Column(DateTime, default=func.now())
    selesai_at = Column(DateTime, nullable=True)

class SystemSetting(Base):
    __tablename__ = "system_settings"
    key = Column(String(50), primary_key=True)
    value = Column(Text, nullable=False)
    description = Column(String, nullable=True)
    updated_at = Column(DateTime, nullable=True, onupdate=func.now())

class QuickPayOption(Base):
    __tablename__ = "quick_pay_options"
    id = Column(Integer, primary_key=True, autoincrement=True)
    nominal = Column(BigInteger, nullable=False, unique=True)
    label = Column(String, nullable=True)
    created_at = Column(DateTime, default=func.now())

