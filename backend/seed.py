"""Seed script to populate initial data: roles, wilayah, admin user, metode pembayaran"""
from datetime import datetime, date
from app.database import SessionLocal, engine, Base
from app.models import (
    Role, Provinsi, Kota, User, UserProfile,
    MetodePembayaran, TagihanIuran, PrefNotifikasi, UserIdSequence,
    SystemSetting, QuickPayOption
)
from app.core.security import get_password_hash
import uuid

Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    # === ROLES ===
    roles = [
        Role(id="ROLE_SUPERADMIN", nama_role="Super Admin", deskripsi="Akses penuh ke seluruh sistem"),
        Role(id="ROLE_ADMIN_PUSAT", nama_role="Admin Pusat", deskripsi="Admin tingkat nasional"),
        Role(id="ROLE_ADMIN_PROV", nama_role="Admin Provinsi", deskripsi="Admin tingkat provinsi"),
        Role(id="ROLE_ADMIN_KOTA", nama_role="Admin Kota", deskripsi="Admin tingkat kota (read-only)"),
        Role(id="ROLE_ADMIN_KAB", nama_role="Admin Kabupaten", deskripsi="Admin tingkat kabupaten (read-only)"),
        Role(id="ROLE_USER", nama_role="User / Contributor", deskripsi="Pengguna biasa yang melakukan iuran"),
    ]
    for r in roles:
        existing = db.query(Role).filter(Role.id == r.id).first()
        if not existing:
            db.add(r)

    db.flush()

    # === PROVINSI ===
    provinsi_data = [
        ("11", "Aceh"), ("12", "Sumatera Utara"), ("13", "Sumatera Barat"),
        ("14", "Riau"), ("15", "Jambi"), ("16", "Sumatera Selatan"),
        ("17", "Bengkulu"), ("18", "Lampung"), ("19", "Kep. Bangka Belitung"),
        ("21", "Kep. Riau"), ("31", "DKI Jakarta"), ("32", "Jawa Barat"),
        ("33", "Jawa Tengah"), ("34", "DI Yogyakarta"), ("35", "Jawa Timur"),
        ("36", "Banten"), ("51", "Bali"), ("52", "Nusa Tenggara Barat"),
        ("53", "Nusa Tenggara Timur"), ("61", "Kalimantan Barat"),
        ("62", "Kalimantan Tengah"), ("63", "Kalimantan Selatan"),
        ("64", "Kalimantan Timur"), ("65", "Kalimantan Utara"),
        ("71", "Sulawesi Utara"), ("72", "Sulawesi Tengah"),
        ("73", "Sulawesi Selatan"), ("74", "Sulawesi Tenggara"),
        ("75", "Gorontalo"), ("76", "Sulawesi Barat"),
        ("81", "Maluku"), ("82", "Maluku Utara"),
        ("91", "Papua"), ("92", "Papua Barat"),
    ]
    for pid, nama in provinsi_data:
        existing = db.query(Provinsi).filter(Provinsi.id_provinsi == pid).first()
        if not existing:
            db.add(Provinsi(id_provinsi=pid, nama_provinsi=nama))

    db.flush()

    # === KOTA & KABUPATEN (BULK) ===
    kota_data = [
        # Aceh (11)
        ("1101", "11", "Kabupaten Aceh Selatan"), ("1171", "11", "Kota Banda Aceh"),
        # Sumut (12)
        ("1201", "12", "Kabupaten Nias"), ("1271", "12", "Kota Medan"), ("1272", "12", "Kota Pematangsiantar"),
        # Sumbar (13)
        ("1301", "13", "Kabupaten Pesisir Selatan"), ("1371", "13", "Kota Padang"), ("1372", "13", "Kota Solok"),
        # Riau (14)
        ("1401", "14", "Kabupaten Kampar"), ("1471", "14", "Kota Pekanbaru"),
        # Sumsel (16)
        ("1601", "16", "Kabupaten Ogan Komering Ulu"), ("1671", "16", "Kota Palembang"),
        # Lampung (18)
        ("1801", "18", "Kabupaten Lampung Selatan"), ("1871", "18", "Kota Bandar Lampung"),
        # DKI Jakarta (31)
        ("3171", "31", "Kota Jakarta Pusat"), ("3172", "31", "Kota Jakarta Utara"),
        ("3173", "31", "Kota Jakarta Barat"), ("3174", "31", "Kota Jakarta Selatan"),
        ("3175", "31", "Kota Jakarta Timur"), ("3101", "31", "Kabupaten Kepulauan Seribu"),
        # Jawa Barat (32)
        ("3201", "32", "Kabupaten Bogor"), ("3202", "32", "Kabupaten Sukabumi"),
        ("3203", "32", "Kabupaten Cianjur"), ("3204", "32", "Kabupaten Bandung"),
        ("3205", "32", "Kabupaten Garut"), ("3206", "32", "Kabupaten Tasikmalaya"),
        ("3271", "32", "Kota Bogor"), ("3272", "32", "Kota Sukabumi"),
        ("3273", "32", "Kota Bandung"), ("3274", "32", "Kota Cirebon"),
        ("3275", "32", "Kota Bekasi"), ("3276", "32", "Kota Depok"),
        ("3277", "32", "Kota Cimahi"), ("3278", "32", "Kota Tasikmalaya"),
        # Jawa Tengah (33)
        ("3301", "33", "Kabupaten Cilacap"), ("3302", "33", "Kabupaten Banyumas"),
        ("3371", "33", "Kota Magelang"), ("3372", "33", "Kota Surakarta"),
        ("3373", "33", "Kota Salatiga"), ("3374", "33", "Kota Semarang"),
        # DI Yogyakarta (34)
        ("3401", "34", "Kabupaten Kulon Progo"), ("3402", "34", "Kabupaten Bantul"),
        ("3403", "34", "Kabupaten Gunungkidul"), ("3404", "34", "Kabupaten Sleman"),
        ("3471", "34", "Kota Yogyakarta"),
        # Jawa Timur (35)
        ("3501", "35", "Kabupaten Pacitan"), ("3502", "35", "Kabupaten Ponorogo"),
        ("3509", "35", "Kabupaten Jember"), ("3515", "35", "Kabupaten Sidoarjo"),
        ("3571", "35", "Kota Kediri"), ("3572", "35", "Kota Blitar"),
        ("3573", "35", "Kota Malang"), ("3578", "35", "Kota Surabaya"),
        # Banten (36)
        ("3601", "36", "Kabupaten Pandeglang"), ("3602", "36", "Kabupaten Lebak"),
        ("3603", "36", "Kabupaten Tangerang"), ("3604", "36", "Kabupaten Serang"),
        ("3671", "36", "Kota Tangerang"), ("3672", "36", "Kota Cilegon"),
        ("3673", "36", "Kota Serang"), ("3674", "36", "Kota Tangerang Selatan"),
        # Bali (51)
        ("5101", "51", "Kabupaten Jembrana"), ("5103", "51", "Kabupaten Badung"),
        ("5104", "51", "Kabupaten Gianyar"), ("5171", "51", "Kota Denpasar"),
        # Sulawesi Selatan (73)
        ("7301", "73", "Kabupaten Kepulauan Selayar"), ("7371", "73", "Kota Makassar"),
    ]
    for kid, prov_id, nama in kota_data:
        existing = db.query(Kota).filter(Kota.id_kota == kid).first()
        if not existing:
            db.add(Kota(id_kota=kid, id_provinsi=prov_id, nama_kota=nama))

    db.flush()

    # === METODE PEMBAYARAN ===
    metode_data = [
        ("MP_TRANSFER", "Bank Transfer", "MANUAL", 0, "Transfer ke rekening BCA 1234567890 a.n Sistem Iuran"),
        ("MP_VIRTUAL", "Virtual Account", "PAYMENT_GATEWAY", 2500, "Bayar via Virtual Account yang digenerate otomatis"),
        ("MP_EWALLET", "E-Wallet", "PAYMENT_GATEWAY", 1000, "Bayar via OVO, GoPay, atau Dana"),
        ("MP_QRIS", "QRIS", "PAYMENT_GATEWAY", 0, "Pindai kode QR untuk pembayaran"),
    ]
    for mid, nama, tipe, biaya, instruksi in metode_data:
        existing = db.query(MetodePembayaran).filter(MetodePembayaran.id == mid).first()
        if not existing:
            db.add(MetodePembayaran(id=mid, nama_metode=nama, tipe=tipe, biaya_admin=biaya, instruksi=instruksi))

    db.flush()

    # === SYSTEM SETTINGS ===
    settings = [
        SystemSetting(
            key="quick_pay_options",
            value="100000,250000,500000,1000000",
            description="Nominal tombol Quick Pay di halaman user (pisahkan dengan koma)"
        ),
        SystemSetting(
            key="default_iuran_nominal",
            value="500000",
            description="Nominal iuran bulanan standar untuk tagihan baru"
        ),
        SystemSetting(
            key="jatuh_tempo_hari",
            value="28",
            description="Hari jatuh tempo tagihan iuran bulanan (tanggal 1-28)"
        ),
    ]
    for s in settings:
        existing = db.query(SystemSetting).filter(SystemSetting.key == s.key).first()
        if not existing:
            db.add(s)

    db.flush()

    # === QUICK PAY OPTIONS ===
    quick_pay_data = [
        (100000, "100k"),
        (250000, "250k"),
        (500000, "500k"),
        (1000000, "1M"),
    ]
    for nominal, label in quick_pay_data:
        existing = db.query(QuickPayOption).filter(QuickPayOption.nominal == nominal).first()
        if not existing:
            db.add(QuickPayOption(nominal=nominal, label=label))

    db.flush()

    # === ADMIN USER ===
    admin_id = "31-3174-2026-001"
    existing_admin = db.query(User).filter(User.id == admin_id).first()
    if not existing_admin:
        admin_user = User(
            id=admin_id,
            role_id="ROLE_ADMIN_PUSAT",
            username="admin",
            email="admin@iuran.id",
            password_hash=get_password_hash("admin123"),
            status="ACTIVE",
            id_provinsi="31",
            id_kota="3174",
            email_verified_at=datetime.utcnow(),
        )
        db.add(admin_user)
        db.flush()

        admin_profile = UserProfile(
            id=str(uuid.uuid4())[:15],
            user_id=admin_id,
            nama_lengkap="Admin Pusat",
        )
        db.add(admin_profile)

        admin_pref = PrefNotifikasi(user_id=admin_id)
        db.add(admin_pref)

    # === SAMPLE USER ===
    user_id = "32-3275-2026-001"
    existing_user = db.query(User).filter(User.id == user_id).first()
    if not existing_user:
        sample_user = User(
            id=user_id,
            role_id="ROLE_USER",
            username="angga",
            email="angga@example.com",
            password_hash=get_password_hash("user123"),
            status="ACTIVE",
            id_provinsi="32",
            id_kota="3275",
            email_verified_at=datetime.utcnow(),
        )
        db.add(sample_user)
        db.flush()

        user_profile = UserProfile(
            id=str(uuid.uuid4())[:15],
            user_id=user_id,
            nama_lengkap="Angga Jovansyah",
        )
        db.add(user_profile)

        user_pref = PrefNotifikasi(user_id=user_id)
        db.add(user_pref)

        # Create sample tagihan for multiple periods
        periods = [202601, 202602, 202603, 202604, 202605, 202606]
        for i, period in enumerate(periods):
            year = period // 100
            month = period % 100
            tagihan = TagihanIuran(
                id=f"TAG-{period}-{user_id.replace('/', '')}",
                user_id=user_id,
                periode_iuran=period,
                status_tagihan="LUNAS" if i < 4 else "BELUM_BAYAR",
                total_terbayar=500000 if i < 4 else 0,
                jatuh_tempo=date(year, month, 28),
            )
            db.add(tagihan)

        # Create user id sequence
        seq = UserIdSequence(kota_id="3275", tahun=2026, next_seq=2)
        db.add(seq)

    db.commit()
    print("[SUCCESS] Seed data berhasil dimasukkan!")
    print("   Admin: username=admin, password=admin123")
    print("   User:  username=angga, password=user123")

except Exception as e:
    db.rollback()
    print(f"[ERROR] Error saat seeding: {e}")
    import traceback
    traceback.print_exc()
finally:
    db.close()
