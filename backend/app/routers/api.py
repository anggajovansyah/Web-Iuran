import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import Optional
from ..database import get_db
from .. import models, schemas
from ..core.security import get_current_user, get_current_admin, get_password_hash

router = APIRouter(prefix="/api/v1", tags=["Dashboard & Iuran"])


# ========================
# DASHBOARD SUMMARY
# ========================
@router.get("/dashboard/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    now = datetime.now()
    current_period = now.year * 100 + now.month

    total_tagihan = db.query(func.count(models.TagihanIuran.id)).filter(
        models.TagihanIuran.periode_iuran == current_period
    ).scalar() or 0

    total_lunas = db.query(func.count(models.TagihanIuran.id)).filter(
        models.TagihanIuran.periode_iuran == current_period,
        models.TagihanIuran.status_tagihan == "LUNAS"
    ).scalar() or 0

    total_tunggakan = db.query(func.count(models.TagihanIuran.id)).filter(
        models.TagihanIuran.status_tagihan.in_(["BELUM_BAYAR", "TUNGGAKAN"])
    ).scalar() or 0

    total_kontribusi = db.query(func.coalesce(func.sum(models.TransaksiIuran.nominal_bayar), 0)).filter(
        models.TransaksiIuran.status_transaksi == "SUCCESS"
    ).scalar()

    total_users = db.query(func.count(models.User.id)).filter(
        models.User.deleted_at == None, models.User.status == "ACTIVE"
    ).scalar() or 0

    pending_transaksi = db.query(func.count(models.TransaksiIuran.id)).filter(
        models.TransaksiIuran.status_transaksi == "PENDING"
    ).scalar() or 0

    persen = (total_lunas / total_tagihan * 100) if total_tagihan > 0 else 0

    # Top 5 Users this month
    top_users_query = db.query(
        models.User.id.label("user_id"),
        models.UserProfile.nama_lengkap,
        func.sum(models.TagihanIuran.total_terbayar).label("total")
    ).join(models.UserProfile, models.User.id == models.UserProfile.user_id)\
     .join(models.TagihanIuran, models.User.id == models.TagihanIuran.user_id)\
     .filter(models.TagihanIuran.periode_iuran == current_period)\
     .group_by(models.User.id, models.UserProfile.nama_lengkap)\
     .order_by(func.sum(models.TagihanIuran.total_terbayar).desc())\
     .limit(5).all()

    top_users = [{"user_id": u.user_id, "nama": u.nama_lengkap, "total": u.total or 0} for u in top_users_query]

    # Top 5 Regions this month
    top_regions_query = db.query(
        models.Kota.nama_kota,
        func.sum(models.TagihanIuran.total_terbayar).label("total")
    ).join(models.User, models.Kota.id_kota == models.User.id_kota)\
     .join(models.TagihanIuran, models.User.id == models.TagihanIuran.user_id)\
     .filter(models.TagihanIuran.periode_iuran == current_period)\
     .group_by(models.Kota.nama_kota)\
     .order_by(func.sum(models.TagihanIuran.total_terbayar).desc())\
     .limit(5).all()

    top_regions = [{"kota": r.nama_kota, "total": r.total or 0} for r in top_regions_query]

    return {
        "success": True,
        "data": {
            "total_users": total_users,
            "total_kontribusi": total_kontribusi,
            "total_tagihan_bulan_ini": total_tagihan,
            "total_lunas_bulan_ini": total_lunas,
            "total_tunggakan": total_tunggakan,
            "pending_transaksi": pending_transaksi,
            "persentase_lunas": round(persen, 1),
            "top_users": top_users,
            "top_regions": top_regions
        }
    }


# ========================
# USER: TAGIHAN & TRANSAKSI
# ========================
def ensure_current_month_tagihan(db: Session, user_id: str):
    import uuid
    from datetime import date, datetime
    
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        return
        
    start_date = user.created_at or datetime.now()
    start_year = start_date.year
    start_month = start_date.month
    
    now = datetime.now()
    end_year = now.year
    end_month = now.month
    
    year = start_year
    month = start_month
    
    # Fetch jatuh tempo day from settings
    due_day_setting = db.query(models.SystemSetting).filter(models.SystemSetting.key == "jatuh_tempo_hari").first()
    due_day = int(due_day_setting.value) if due_day_setting else 28
    due_day = max(1, min(28, due_day))
    
    while (year < end_year) or (year == end_year and month <= end_month):
        period = year * 100 + month
        
        tagihans = db.query(models.TagihanIuran).filter(
            models.TagihanIuran.user_id == user_id,
            models.TagihanIuran.periode_iuran == period
        ).all()
        
        if len(tagihans) == 0:
            new_tagihan = models.TagihanIuran(
                id=str(uuid.uuid4())[:15],
                user_id=user_id,
                periode_iuran=period,
                status_tagihan="BELUM_BAYAR",
                total_terbayar=0,
                jatuh_tempo=date(year, month, due_day)
            )
            db.add(new_tagihan)
            try:
                db.commit()
            except Exception:
                db.rollback()
        elif len(tagihans) > 1:
            for dup in tagihans[1:]:
                db.delete(dup)
            try:
                db.commit()
            except Exception:
                db.rollback()
                
        month += 1
        if month > 12:
            month = 1
            year += 1

@router.get("/tagihan/me")
def get_my_tagihan(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    from datetime import datetime
    
    # Pastikan tagihan bulan ini sudah ter-generate (mencegah duplikat karena race condition)
    ensure_current_month_tagihan(db, current_user.id)
    
    now = datetime.now()
    current_period = now.year * 100 + now.month

    tagihan_list = db.query(models.TagihanIuran).filter(
        models.TagihanIuran.user_id == current_user.id,
        models.TagihanIuran.periode_iuran <= current_period
    ).order_by(models.TagihanIuran.periode_iuran.desc()).all()

    result = []
    for t in tagihan_list:
        result.append({
            "id": t.id,
            "periode_iuran": t.periode_iuran,
            "status_tagihan": t.status_tagihan,
            "total_terbayar": t.total_terbayar,
            "jatuh_tempo": str(t.jatuh_tempo),
        })
    return {"success": True, "data": result}


@router.get("/tagihan/latest")
def get_latest_tagihan(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Pastikan tagihan bulan ini ada
    ensure_current_month_tagihan(db, current_user.id)
    
    # Cari tagihan yang belum dibayar (mulai dari yang paling lama menunggak)
    tagihan = db.query(models.TagihanIuran).filter(
        models.TagihanIuran.user_id == current_user.id,
        models.TagihanIuran.status_tagihan.in_(["BELUM_BAYAR", "TUNGGAKAN"])
    ).order_by(models.TagihanIuran.periode_iuran.asc()).first()

    # Jika tidak ada yang nunggak, ambil tagihan bulan ini atau yang paling baru (walaupun LUNAS, supaya bisa topup)
    if not tagihan:
        tagihan = db.query(models.TagihanIuran).filter(
            models.TagihanIuran.user_id == current_user.id
        ).order_by(models.TagihanIuran.periode_iuran.desc()).first()

    return {
        "success": True,
        "data": {
            "id": tagihan.id,
            "periode_iuran": tagihan.periode_iuran,
            "status_tagihan": tagihan.status_tagihan,
            "total_terbayar": tagihan.total_terbayar,
            "jatuh_tempo": str(tagihan.jatuh_tempo),
        }
    }


@router.post("/tagihan/{tagihan_id}/bayar")
def bayar_tagihan(
    tagihan_id: str,
    metode_id: str = Form(...),
    nominal_bayar: int = Form(...),
    bukti_transfer: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if nominal_bayar <= 0:
        raise HTTPException(status_code=400, detail="Nominal pembayaran harus lebih besar dari 0.")

    tagihan = db.query(models.TagihanIuran).filter(
        models.TagihanIuran.id == tagihan_id,
        models.TagihanIuran.user_id == current_user.id
    ).first()
    if not tagihan:
        raise HTTPException(status_code=404, detail="Tagihan tidak ditemukan.")

    # Enforce sequence payment
    earlier_unpaid = db.query(models.TagihanIuran).filter(
        models.TagihanIuran.user_id == current_user.id,
        models.TagihanIuran.status_tagihan.in_(["BELUM_BAYAR", "TUNGGAKAN"]),
        models.TagihanIuran.periode_iuran < tagihan.periode_iuran
    ).order_by(models.TagihanIuran.periode_iuran.asc()).first()
    
    if earlier_unpaid:
        period_str = str(earlier_unpaid.periode_iuran)
        year_str = period_str[:4]
        month_str = period_str[4:]
        months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
        try:
            m_idx = int(month_str) - 1
            friendly_period = f"{months[m_idx]} {year_str}"
        except Exception:
            friendly_period = period_str
            
        raise HTTPException(
            status_code=400, 
            detail=f"Pembayaran harus berurutan. Silakan bayar tagihan periode {friendly_period} terlebih dahulu."
        )

    # Save bukti transfer file if provided
    bukti_path = None
    if bukti_transfer:
        import os
        upload_dir = "uploads/bukti_transfer"
        os.makedirs(upload_dir, exist_ok=True)
        file_ext = bukti_transfer.filename.split(".")[-1] if bukti_transfer.filename else "jpg"
        filename = f"{uuid.uuid4()}.{file_ext}"
        file_path = os.path.join(upload_dir, filename)
        with open(file_path, "wb") as f:
            content = bukti_transfer.file.read()
            f.write(content)
        bukti_path = file_path

    # Create transaksi
    trx_id = f"TRX-{str(uuid.uuid4())[:8].upper()}"
    new_trx = models.TransaksiIuran(
        id=trx_id,
        tagihan_id=tagihan_id,
        metode_id=metode_id,
        nominal_bayar=nominal_bayar,
        status_transaksi="SUCCESS",
        bukti_transfer=bukti_path,
        waktu_bayar=datetime.utcnow(),
    )
    db.add(new_trx)
    
    # Auto update tagihan
    tagihan.total_terbayar = (tagihan.total_terbayar or 0) + nominal_bayar
    tagihan.status_tagihan = "LUNAS"
    tagihan.updated_at = datetime.utcnow()
    
    # Create success notification
    notif = models.Notifikasi(
        user_id=tagihan.user_id,
        tipe_notif="IURAN_SUCCESS",
        judul="Pembayaran Berhasil",
        pesan=f"Pembayaran sebesar Rp {nominal_bayar:,} untuk periode {tagihan.periode_iuran} telah otomatis terverifikasi.",
        sent_inapp=True,
    )
    db.add(notif)
    
    db.commit()

    return {
        "success": True,
        "message": "Pembayaran berhasil dan telah otomatis terverifikasi.",
        "data": {"transaksi_id": trx_id}
    }


@router.get("/transaksi/history")
def get_transaction_history(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Get all tagihan IDs for this user
    tagihan_ids = [t.id for t in db.query(models.TagihanIuran.id).filter(
        models.TagihanIuran.user_id == current_user.id
    ).all()]

    transaksi_list = db.query(models.TransaksiIuran).filter(
        models.TransaksiIuran.tagihan_id.in_(tagihan_ids)
    ).order_by(models.TransaksiIuran.created_at.desc()).all()

    result = []
    for trx in transaksi_list:
        metode = db.query(models.MetodePembayaran).filter(models.MetodePembayaran.id == trx.metode_id).first()
        result.append({
            "id": trx.id,
            "tagihan_id": trx.tagihan_id,
            "metode_id": trx.metode_id,
            "metode_pembayaran": {
                "id": metode.id,
                "nama_metode": metode.nama_metode
            } if metode else None,
            "nominal_bayar": trx.nominal_bayar,
            "status_transaksi": trx.status_transaksi,
            "waktu_bayar": str(trx.waktu_bayar) if trx.waktu_bayar else None,
            "created_at": str(trx.created_at),
        })
    return {"success": True, "data": result}


# ========================
# ADMIN: TRANSAKSI MANAGEMENT
# ========================
@router.get("/transaksi")
def get_all_transaksi(
    status_transaksi: Optional[str] = None,
    id_provinsi: Optional[str] = None,
    start_periode: Optional[int] = None,
    end_periode: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    query = db.query(models.TransaksiIuran)
    
    if id_provinsi or start_periode or end_periode:
        query = query.join(models.TagihanIuran, models.TransaksiIuran.tagihan_id == models.TagihanIuran.id)
        
    if id_provinsi:
        query = query.join(models.User, models.TagihanIuran.user_id == models.User.id)
        query = query.filter(models.User.id_provinsi == id_provinsi)
        
    if start_periode:
        query = query.filter(models.TagihanIuran.periode_iuran >= start_periode)
        
    if end_periode:
        query = query.filter(models.TagihanIuran.periode_iuran <= end_periode)
        
    if status_transaksi:
        query = query.filter(models.TransaksiIuran.status_transaksi == status_transaksi)
        
    transaksi_list = query.order_by(models.TransaksiIuran.created_at.desc()).all()

    result = []
    total_nominal = 0
    for trx in transaksi_list:
        tagihan = db.query(models.TagihanIuran).filter(models.TagihanIuran.id == trx.tagihan_id).first()
        user = db.query(models.User).filter(models.User.id == tagihan.user_id).first() if tagihan else None
        profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user.id).first() if user else None
        result.append({
            "id": trx.id,
            "tagihan_id": trx.tagihan_id,
            "user_id": user.id if user else None,
            "nama_user": profile.nama_lengkap if profile else "N/A",
            "nominal_bayar": trx.nominal_bayar,
            "status_transaksi": trx.status_transaksi,
            "bukti_transfer": trx.bukti_transfer,
            "waktu_bayar": str(trx.waktu_bayar) if trx.waktu_bayar else None,
            "created_at": str(trx.created_at),
        })
        total_nominal += trx.nominal_bayar
        
    return {"success": True, "data": result, "total_nominal": total_nominal}


@router.put("/transaksi/{transaksi_id}/verifikasi")
def verifikasi_transaksi(
    transaksi_id: str,
    body: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    trx = db.query(models.TransaksiIuran).filter(models.TransaksiIuran.id == transaksi_id).first()
    if not trx:
        raise HTTPException(status_code=404, detail="Transaksi tidak ditemukan.")

    new_status = body.get("status_transaksi", "")
    if new_status not in ["SUCCESS", "FAILED"]:
        raise HTTPException(status_code=400, detail="Status harus SUCCESS atau FAILED.")

    trx.status_transaksi = new_status

    # If SUCCESS, update tagihan
    if new_status == "SUCCESS":
        tagihan = db.query(models.TagihanIuran).filter(models.TagihanIuran.id == trx.tagihan_id).first()
        if tagihan:
            tagihan.total_terbayar = (tagihan.total_terbayar or 0) + trx.nominal_bayar
            tagihan.status_tagihan = "LUNAS"
            tagihan.updated_at = datetime.utcnow()

            # Create success notification for user
            notif = models.Notifikasi(
                user_id=tagihan.user_id,
                tipe_notif="IURAN_SUCCESS",
                judul="Pembayaran Berhasil Diverifikasi",
                pesan=f"Pembayaran sebesar Rp {trx.nominal_bayar:,} untuk periode {tagihan.periode_iuran} telah diverifikasi.",
                sent_inapp=True,
            )
            db.add(notif)

    # Log audit
    audit = models.AuditLog(
        user_id=current_user.id,
        action="VERIFIKASI_TRANSAKSI",
        entity_name="transaksi_iuran",
        entity_id=transaksi_id,
        new_values={"status": new_status},
        keterangan=body.get("keterangan", ""),
    )
    db.add(audit)
    db.commit()

    return {"success": True, "message": f"Transaksi berhasil diubah ke {new_status}."}


# ========================
# ADMIN: USER MANAGEMENT
# ========================
@router.post("/users", response_model=schemas.UserResponse)
def create_user_admin(
    user_data: schemas.AdminUserCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    from .auth import generate_user_id
    from ..core.security import get_password_hash
    import uuid
    from datetime import datetime
    
    existing_user = db.query(models.User).filter(
        (models.User.username == user_data.username) | (models.User.email == user_data.email)
    ).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username atau email sudah terdaftar.")

    # Generate user ID
    user_id = generate_user_id(db, user_data.id_provinsi or "00", user_data.id_kota or "000")

    new_user = models.User(
        id=user_id,
        role_id=user_data.role_id,
        username=user_data.username,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        id_provinsi=user_data.id_provinsi,
        id_kota=user_data.id_kota,
        email_verified_at=datetime.utcnow(),
    )
    db.add(new_user)

    profile_id = str(uuid.uuid4())[:15]
    new_profile = models.UserProfile(
        id=profile_id,
        user_id=user_id,
        nama_lengkap=user_data.nama_lengkap,
        nik=user_data.nik,
        no_whatsapp=user_data.no_whatsapp,
        alamat=user_data.alamat,
    )
    db.add(new_profile)

    pref = models.PrefNotifikasi(user_id=user_id)
    db.add(pref)

    db.commit()
    db.refresh(new_user)
    return new_user

@router.get("/users")
def get_all_users(
    status: Optional[str] = None,
    id_kota: Optional[str] = None,
    page: int = 1,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    query = db.query(models.User).filter(models.User.deleted_at == None)
    if status:
        query = query.filter(models.User.status == status)
    if id_kota:
        query = query.filter(models.User.id_kota == id_kota)

    total = query.count()
    users = query.offset((page - 1) * limit).limit(limit).all()

    result = []
    for u in users:
        profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == u.id).first()
        result.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "role_id": u.role_id,
            "status": u.status,
            "nama_lengkap": profile.nama_lengkap if profile else "N/A",
            "nik": profile.nik if profile else "",
            "no_whatsapp": profile.no_whatsapp if profile else "",
            "alamat": profile.alamat if profile else "",
            "id_kota": u.id_kota,
            "id_provinsi": u.id_provinsi,
            "created_at": str(u.created_at),
        })
    return {"success": True, "data": result, "total": total, "page": page, "limit": limit}

@router.put("/users/{user_id:path}/status")
def update_user_status(
    user_id: str,
    body: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User tidak ditemukan.")
    
    new_status = body.get("status")
    if new_status:
        user.status = new_status
        db.commit()
        
    return {"success": True, "message": "Status pengguna berhasil diperbarui."}

@router.put("/users/{user_id:path}")
def update_user_admin(
    user_id: str,
    profile_data: schemas.UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User tidak ditemukan.")

    if profile_data.id_provinsi is not None:
        user.id_provinsi = profile_data.id_provinsi
    if profile_data.id_kota is not None:
        user.id_kota = profile_data.id_kota
        
    profile = user.profile
    if profile:
        if profile_data.nama_lengkap is not None:
            profile.nama_lengkap = profile_data.nama_lengkap
        if profile_data.nik is not None:
            profile.nik = profile_data.nik
        if profile_data.no_whatsapp is not None:
            profile.no_whatsapp = profile_data.no_whatsapp
        if profile_data.alamat is not None:
            profile.alamat = profile_data.alamat
            
    db.commit()
    return {"success": True, "message": "Data pengguna berhasil diperbarui."}

@router.post("/users/{user_id:path}/reset-password")
def reset_user_password(
    user_id: str,
    data: schemas.AdminResetPassword,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User tidak ditemukan.")

    user.password_hash = get_password_hash(data.new_password)
    
    # Catat ke audit log
    audit_log = models.AuditLog(
        user_id=current_user.id,
        action="RESET_PASSWORD",
        entity_name="User",
        entity_id=user.id,
        keterangan="Admin forced password reset."
    )
    db.add(audit_log)
    db.commit()
    return {"success": True, "message": "Password pengguna berhasil di-reset."}

# ========================
# METODE PEMBAYARAN
# ========================
@router.get("/metode-pembayaran")
def get_metode_pembayaran(db: Session = Depends(get_db)):
    metode_list = db.query(models.MetodePembayaran).filter(
        models.MetodePembayaran.is_active == True
    ).all()
    result = []
    for m in metode_list:
        result.append({
            "id": m.id,
            "nama_metode": m.nama_metode,
            "tipe": m.tipe,
            "biaya_admin": m.biaya_admin,
            "instruksi": m.instruksi,
        })
    return {"success": True, "data": result}


# ========================
# NOTIFIKASI
# ========================
@router.get("/notifikasi")
def get_notifikasi(
    is_read: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.Notifikasi).filter(
        models.Notifikasi.user_id == current_user.id
    )
    if is_read is not None:
        query = query.filter(models.Notifikasi.is_read == is_read)

    notif_list = query.order_by(models.Notifikasi.created_at.desc()).limit(50).all()
    result = []
    for n in notif_list:
        result.append({
            "id": n.id,
            "tipe_notif": n.tipe_notif,
            "judul": n.judul,
            "pesan": n.pesan,
            "is_read": n.is_read,
            "created_at": str(n.created_at),
        })

    unread_count = db.query(func.count(models.Notifikasi.id)).filter(
        models.Notifikasi.user_id == current_user.id,
        models.Notifikasi.is_read == False
    ).scalar() or 0

    return {"success": True, "data": result, "unread_count": unread_count}


@router.put("/notifikasi/{notif_id}/read")
def mark_notif_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    notif = db.query(models.Notifikasi).filter(
        models.Notifikasi.id == notif_id,
        models.Notifikasi.user_id == current_user.id
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notifikasi tidak ditemukan.")
    notif.is_read = True
    db.commit()
    return {"success": True, "message": "Notifikasi ditandai telah dibaca."}


@router.put("/notifikasi/read-all")
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db.query(models.Notifikasi).filter(
        models.Notifikasi.user_id == current_user.id,
        models.Notifikasi.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"success": True, "message": "Semua notifikasi ditandai telah dibaca."}


# ========================
# AUDIT LOG
# ========================
@router.get("/audit-logs")
def get_audit_logs(
    entity_name: Optional[str] = None,
    action: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    query = db.query(models.AuditLog)
    if entity_name:
        query = query.filter(models.AuditLog.entity_name == entity_name)
    if action:
        query = query.filter(models.AuditLog.action == action)

    total = query.count()
    logs = query.order_by(models.AuditLog.created_at.desc()).offset((page - 1) * limit).limit(limit).all()

    result = []
    for log in logs:
        result.append({
            "id": log.id,
            "user_id": log.user_id,
            "action": log.action,
            "entity_name": log.entity_name,
            "entity_id": log.entity_id,
            "old_values": log.old_values,
            "new_values": log.new_values,
            "ip_address": log.ip_address,
            "keterangan": log.keterangan,
            "created_at": str(log.created_at),
        })
    return {"success": True, "data": result, "total": total}


# ========================
# ADMIN: USER TRANSACTION DETAIL
# ========================
@router.get("/admin/users/{user_id:path}/transactions")
def get_user_transactions(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User tidak ditemukan.")

    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    provinsi = db.query(models.Provinsi).filter(models.Provinsi.id_provinsi == user.id_provinsi).first() if user.id_provinsi else None
    kota = db.query(models.Kota).filter(models.Kota.id_kota == user.id_kota).first() if user.id_kota else None

    tagihan_list = db.query(models.TagihanIuran).filter(
        models.TagihanIuran.user_id == user_id
    ).order_by(models.TagihanIuran.periode_iuran.desc()).all()

    tagihan_result = []
    total_sudah_bayar = 0
    total_belum_bayar = 0

    for t in tagihan_list:
        transaksi_list = db.query(models.TransaksiIuran).filter(
            models.TransaksiIuran.tagihan_id == t.id
        ).order_by(models.TransaksiIuran.created_at.desc()).all()

        transaksi_data = []
        for trx in transaksi_list:
            metode = db.query(models.MetodePembayaran).filter(models.MetodePembayaran.id == trx.metode_id).first()
            transaksi_data.append({
                "id": trx.id,
                "metode_id": trx.metode_id,
                "nama_metode": metode.nama_metode if metode else "N/A",
                "nominal_bayar": trx.nominal_bayar,
                "status_transaksi": trx.status_transaksi,
                "bukti_transfer": trx.bukti_transfer,
                "waktu_bayar": str(trx.waktu_bayar) if trx.waktu_bayar else None,
                "created_at": str(trx.created_at),
            })

        if t.status_tagihan == "LUNAS":
            total_sudah_bayar += 1
        else:
            total_belum_bayar += 1

        tagihan_result.append({
            "id": t.id,
            "periode_iuran": t.periode_iuran,
            "status_tagihan": t.status_tagihan,
            "total_terbayar": t.total_terbayar,
            "jatuh_tempo": str(t.jatuh_tempo),
            "created_at": str(t.created_at),
            "transaksi": transaksi_data,
        })

    return {
        "success": True,
        "data": {
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "status": user.status,
                "nama_lengkap": profile.nama_lengkap if profile else "N/A",
                "nik": profile.nik if profile else None,
                "no_whatsapp": profile.no_whatsapp if profile else None,
                "alamat": profile.alamat if profile else None,
                "provinsi": provinsi.nama_provinsi if provinsi else None,
                "kota": kota.nama_kota if kota else None,
                "created_at": str(user.created_at),
            },
            "tagihan": tagihan_result,
            "summary": {
                "total_tagihan": len(tagihan_list),
                "total_lunas": total_sudah_bayar,
                "total_belum_bayar": total_belum_bayar,
            }
        }
    }


# ========================
# ADMIN: PROVINSI SUMMARY (User Count per Province)
# ========================
@router.get("/admin/provinsi-summary")
def get_provinsi_summary(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    results = db.query(
        models.Provinsi.id_provinsi,
        models.Provinsi.nama_provinsi,
        func.count(models.User.id).label("total_users")
    ).outerjoin(models.User, models.Provinsi.id_provinsi == models.User.id_provinsi)\
     .filter((models.User.deleted_at == None) | (models.User.id == None))\
     .group_by(models.Provinsi.id_provinsi, models.Provinsi.nama_provinsi)\
     .order_by(func.count(models.User.id).desc())\
     .all()

    data = []
    for r in results:
        data.append({
            "id_provinsi": r.id_provinsi,
            "nama_provinsi": r.nama_provinsi,
            "total_users": r.total_users or 0,
        })

    total_all = sum(d["total_users"] for d in data)

    return {
        "success": True,
        "data": data,
        "total_users": total_all,
    }


# ========================
# ADMIN: MONTHLY CONTRIBUTIONS SUMMARY
# ========================
@router.get("/admin/monthly-contributions")
def get_monthly_contributions(
    id_provinsi: Optional[str] = None,
    start_periode: Optional[int] = None,
    end_periode: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    query = db.query(
        models.TagihanIuran.periode_iuran,
        func.sum(models.TransaksiIuran.nominal_bayar).label("total_nominal")
    ).join(models.TransaksiIuran, models.TagihanIuran.id == models.TransaksiIuran.tagihan_id)\
     .filter(models.TransaksiIuran.status_transaksi == "SUCCESS")
     
    if id_provinsi:
        query = query.join(models.User, models.TagihanIuran.user_id == models.User.id)\
                     .filter(models.User.id_provinsi == id_provinsi)
                     
    if start_periode:
        query = query.filter(models.TagihanIuran.periode_iuran >= start_periode)
    if end_periode:
        query = query.filter(models.TagihanIuran.periode_iuran <= end_periode)
        
    results = query.group_by(models.TagihanIuran.periode_iuran)\
                   .order_by(models.TagihanIuran.periode_iuran.asc()).all()
                   
    data = []
    for r in results:
        data.append({
            "periode": r.periode_iuran,
            "total": r.total_nominal or 0
        })
        
    return {"success": True, "data": data}


# ========================
# WILAYAH
# ========================
@router.get("/wilayah/provinsi")
def get_provinsi(db: Session = Depends(get_db)):
    provinsi_list = db.query(models.Provinsi).all()
    return {"success": True, "data": [{"id_provinsi": p.id_provinsi, "nama_provinsi": p.nama_provinsi} for p in provinsi_list]}


@router.get("/wilayah/provinsi/{id_provinsi}/kota")
def get_kota_by_provinsi(id_provinsi: str, db: Session = Depends(get_db)):
    kota_list = db.query(models.Kota).filter(models.Kota.id_provinsi == id_provinsi).all()
    return {"success": True, "data": [{"id_kota": k.id_kota, "nama_kota": k.nama_kota} for k in kota_list]}

# ========================
# TOP CONTRIBUTOR
# ========================
@router.get("/top-contributors")
def get_top_contributors(
    scope: Optional[str] = "national",
    id_provinsi: Optional[str] = None,
    id_kota: Optional[str] = None,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    query = db.query(
        models.TagihanIuran.user_id,
        func.sum(models.TagihanIuran.total_terbayar).label("total")
    ).group_by(models.TagihanIuran.user_id).order_by(func.sum(models.TagihanIuran.total_terbayar).desc())

    if scope == "provinsi" and id_provinsi:
        user_ids = [u.id for u in db.query(models.User.id).filter(models.User.id_provinsi == id_provinsi).all()]
        query = query.filter(models.TagihanIuran.user_id.in_(user_ids))
    elif scope == "kota" and id_kota:
        user_ids = [u.id for u in db.query(models.User.id).filter(models.User.id_kota == id_kota).all()]
        query = query.filter(models.TagihanIuran.user_id.in_(user_ids))

    top_list = query.limit(limit).all()

    result = []
    for rank, (user_id, total) in enumerate(top_list, 1):
        profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
        user = db.query(models.User).filter(models.User.id == user_id).first()
        result.append({
            "rank": rank,
            "user_id": user_id,
            "nama": profile.nama_lengkap if profile else "N/A",
            "kota": user.id_kota if user else None,
            "total_kontribusi": total or 0,
        })

    return {"success": True, "data": result}


# ========================
# SYSTEM SETTINGS
# ========================
@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    settings = db.query(models.SystemSetting).all()
    return {
        "success": True,
        "data": {s.key: s.value for s in settings}
    }

@router.put("/settings")
def update_settings(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    for key, val in payload.items():
        setting = db.query(models.SystemSetting).filter(models.SystemSetting.key == key).first()
        if setting:
            setting.value = str(val)
        else:
            new_setting = models.SystemSetting(key=key, value=str(val))
            db.add(new_setting)
            
    # Log audit
    audit = models.AuditLog(
        user_id=current_user.id,
        action="UPDATE_SETTINGS",
        entity_name="system_settings",
        entity_id="bulk",
        new_values=payload,
        keterangan="Admin updated system settings.",
    )
    db.add(audit)
    db.commit()
    return {"success": True, "message": "Pengaturan sistem berhasil diperbarui."}


# ========================
# QUICK PAY OPTIONS
# ========================
@router.get("/quick-pay-options", response_model=None)
def get_quick_pay_options(db: Session = Depends(get_db)):
    options = db.query(models.QuickPayOption).order_by(models.QuickPayOption.nominal.asc()).all()
    return {
        "success": True,
        "data": [
            {
                "id": opt.id,
                "nominal": opt.nominal,
                "label": opt.label or (f"{opt.nominal // 1000000}M" if opt.nominal >= 1000000 else f"{opt.nominal // 1000}k" if opt.nominal % 1000 == 0 else str(opt.nominal)),
                "created_at": opt.created_at
            }
            for opt in options
        ]
    }

@router.post("/quick-pay-options")
def create_quick_pay_option(
    payload: schemas.QuickPayOptionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    existing = db.query(models.QuickPayOption).filter(models.QuickPayOption.nominal == payload.nominal).first()
    if existing:
        raise HTTPException(status_code=400, detail="Nominal Quick Pay sudah terdaftar.")
    
    label = payload.label
    if not label:
        if payload.nominal >= 1000000:
            label = f"{payload.nominal / 1000000:g}M"
        else:
            label = f"{payload.nominal / 1000:g}k"

    new_opt = models.QuickPayOption(
        nominal=payload.nominal,
        label=label
    )
    db.add(new_opt)
    db.flush()

    audit = models.AuditLog(
        user_id=current_user.id,
        action="CREATE_QUICK_PAY_OPTION",
        entity_name="quick_pay_options",
        entity_id=str(new_opt.id),
        new_values={"nominal": payload.nominal, "label": label},
        keterangan=f"Admin created quick pay option {payload.nominal} ({label}).",
    )
    db.add(audit)
    db.commit()

    return {"success": True, "message": "Nominal Quick Pay berhasil ditambahkan.", "data": {"id": new_opt.id}}

@router.put("/quick-pay-options/{option_id}")
def update_quick_pay_option(
    option_id: int,
    payload: schemas.QuickPayOptionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    opt = db.query(models.QuickPayOption).filter(models.QuickPayOption.id == option_id).first()
    if not opt:
        raise HTTPException(status_code=404, detail="Nominal Quick Pay tidak ditemukan.")

    existing = db.query(models.QuickPayOption).filter(
        models.QuickPayOption.nominal == payload.nominal,
        models.QuickPayOption.id != option_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Nominal Quick Pay sudah terdaftar.")

    old_values = {"nominal": opt.nominal, "label": opt.label}

    opt.nominal = payload.nominal
    label = payload.label
    if not label:
        if payload.nominal >= 1000000:
            label = f"{payload.nominal / 1000000:g}M"
        else:
            label = f"{payload.nominal / 1000:g}k"
    opt.label = label

    audit = models.AuditLog(
        user_id=current_user.id,
        action="UPDATE_QUICK_PAY_OPTION",
        entity_name="quick_pay_options",
        entity_id=str(option_id),
        old_values=old_values,
        new_values={"nominal": payload.nominal, "label": label},
        keterangan=f"Admin updated quick pay option {option_id}.",
    )
    db.add(audit)
    db.commit()

    return {"success": True, "message": "Nominal Quick Pay berhasil diperbarui."}

@router.delete("/quick-pay-options/{option_id}")
def delete_quick_pay_option(
    option_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    opt = db.query(models.QuickPayOption).filter(models.QuickPayOption.id == option_id).first()
    if not opt:
        raise HTTPException(status_code=404, detail="Nominal Quick Pay tidak ditemukan.")

    old_values = {"nominal": opt.nominal, "label": opt.label}
    db.delete(opt)

    audit = models.AuditLog(
        user_id=current_user.id,
        action="DELETE_QUICK_PAY_OPTION",
        entity_name="quick_pay_options",
        entity_id=str(option_id),
        old_values=old_values,
        keterangan=f"Admin deleted quick pay option {option_id}.",
    )
    db.add(audit)
    db.commit()

    return {"success": True, "message": "Nominal Quick Pay berhasil dihapus."}


# ========================
# METODE PEMBAYARAN CRUD
# ========================
@router.get("/admin/metode-pembayaran")
def get_admin_metode_pembayaran(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    metode_list = db.query(models.MetodePembayaran).all()
    return {
        "success": True,
        "data": [
            {
                "id": m.id,
                "nama_metode": m.nama_metode,
                "tipe": m.tipe,
                "biaya_admin": m.biaya_admin,
                "instruksi": m.instruksi,
                "is_active": m.is_active,
            }
            for m in metode_list
        ]
    }

@router.post("/metode-pembayaran")
def create_metode_pembayaran(
    payload: schemas.MetodePembayaranCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    existing = db.query(models.MetodePembayaran).filter(models.MetodePembayaran.id == payload.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="ID Metode Pembayaran sudah terdaftar.")

    new_metode = models.MetodePembayaran(
        id=payload.id,
        nama_metode=payload.nama_metode,
        tipe=payload.tipe,
        biaya_admin=payload.biaya_admin,
        instruksi=payload.instruksi,
        is_active=payload.is_active
    )
    db.add(new_metode)
    db.flush()

    audit = models.AuditLog(
        user_id=current_user.id,
        action="CREATE_METODE_PEMBAYARAN",
        entity_name="metode_pembayaran",
        entity_id=payload.id,
        new_values=payload.model_dump() if hasattr(payload, 'model_dump') else payload.dict(),
        keterangan=f"Admin created payment method {payload.nama_metode}.",
    )
    db.add(audit)
    db.commit()

    return {"success": True, "message": "Metode pembayaran berhasil ditambahkan.", "data": {"id": new_metode.id}}

@router.put("/metode-pembayaran/{metode_id}")
def update_metode_pembayaran(
    metode_id: str,
    payload: schemas.MetodePembayaranBase,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    metode = db.query(models.MetodePembayaran).filter(models.MetodePembayaran.id == metode_id).first()
    if not metode:
        raise HTTPException(status_code=404, detail="Metode pembayaran tidak ditemukan.")

    old_values = {
        "nama_metode": metode.nama_metode,
        "tipe": metode.tipe,
        "biaya_admin": metode.biaya_admin,
        "instruksi": metode.instruksi,
        "is_active": metode.is_active
    }

    metode.nama_metode = payload.nama_metode
    metode.tipe = payload.tipe
    metode.biaya_admin = payload.biaya_admin
    metode.instruksi = payload.instruksi
    if payload.is_active is not None:
        metode.is_active = payload.is_active

    audit = models.AuditLog(
        user_id=current_user.id,
        action="UPDATE_METODE_PEMBAYARAN",
        entity_name="metode_pembayaran",
        entity_id=metode_id,
        old_values=old_values,
        new_values=payload.model_dump() if hasattr(payload, 'model_dump') else payload.dict(),
        keterangan=f"Admin updated payment method {metode_id}.",
    )
    db.add(audit)
    db.commit()

    return {"success": True, "message": "Metode pembayaran berhasil diperbarui."}

@router.delete("/metode-pembayaran/{metode_id}")
def delete_metode_pembayaran(
    metode_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_admin)
):
    metode = db.query(models.MetodePembayaran).filter(models.MetodePembayaran.id == metode_id).first()
    if not metode:
        raise HTTPException(status_code=404, detail="Metode pembayaran tidak ditemukan.")

    old_values = {
        "nama_metode": metode.nama_metode,
        "tipe": metode.tipe,
        "biaya_admin": metode.biaya_admin,
        "instruksi": metode.instruksi,
        "is_active": metode.is_active
    }

    db.delete(metode)

    audit = models.AuditLog(
        user_id=current_user.id,
        action="DELETE_METODE_PEMBAYARAN",
        entity_name="metode_pembayaran",
        entity_id=metode_id,
        old_values=old_values,
        keterangan=f"Admin deleted payment method {metode_id}.",
    )
    db.add(audit)
    db.commit()

    return {"success": True, "message": "Metode pembayaran berhasil dihapus."}

