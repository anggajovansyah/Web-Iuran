import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..core.security import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, MAX_LOGIN_ATTEMPTS, LOCK_DURATION_MINUTES
)

router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])


def generate_user_id(db: Session, id_provinsi: str, id_kota: str):
    """Generate ID unik: idProvinsi-idKota-Tahun-Seq"""
    tahun = datetime.now().year
    seq_record = db.query(models.UserIdSequence).filter(
        models.UserIdSequence.kota_id == id_kota,
        models.UserIdSequence.tahun == tahun
    ).first()

    if not seq_record:
        seq_record = models.UserIdSequence(
            kota_id=id_kota,
            tahun=tahun,
            next_seq=1
        )
        db.add(seq_record)
        db.flush()

    seq_num = seq_record.next_seq
    seq_record.next_seq += 1

    # Format: idProvinsi-idKota-Tahun-Seq (zero-padded to 3 digits)
    seq_str = str(seq_num).zfill(3)
    user_id = f"{id_provinsi}-{id_kota}-{tahun}-{seq_str}"
    return user_id


@router.post("/register", response_model=schemas.UserResponse)
def register(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    # Cek duplikasi username/email
    existing_user = db.query(models.User).filter(
        (models.User.username == user_data.username) | (models.User.email == user_data.email)
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username atau email sudah terdaftar."
        )

    # Validasi kota exists
    if user_data.id_kota:
        kota = db.query(models.Kota).filter(models.Kota.id_kota == user_data.id_kota).first()
        if not kota:
            raise HTTPException(status_code=400, detail="ID Kota tidak valid.")

    # Generate user ID
    user_id = generate_user_id(db, user_data.id_provinsi or "00", user_data.id_kota or "000")

    # Create user
    new_user = models.User(
        id=user_id,
        role_id="ROLE_USER",
        username=user_data.username,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        id_provinsi=user_data.id_provinsi,
        id_kota=user_data.id_kota,
        email_verified_at=datetime.utcnow(),  # Auto-verify for now
    )
    db.add(new_user)

    # Create user profile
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

    # Create notification preferences
    pref = models.PrefNotifikasi(user_id=user_id)
    db.add(pref)

    db.commit()
    db.refresh(new_user)
    return new_user


@router.post("/login", response_model=schemas.Token)
def login(credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    # Cari user berdasarkan username, email, atau NIK di UserProfile
    user = db.query(models.User).outerjoin(models.UserProfile).filter(
        ((models.User.username == credentials.username) | 
         (models.User.email == credentials.username) | 
         (models.UserProfile.nik == credentials.username)),
        models.User.deleted_at == None
    ).first()

    if not user:
        raise HTTPException(status_code=401, detail="Akun tidak ditemukan atau password salah.")

    # Check if account is locked
    if user.locked_until and user.locked_until > datetime.utcnow():
        remaining = (user.locked_until - datetime.utcnow()).seconds // 60
        raise HTTPException(
            status_code=403,
            detail=f"Akun terkunci. Coba lagi dalam {remaining + 1} menit."
        )

    # Verify password
    if not verify_password(credentials.password, user.password_hash):
        user.login_attempts += 1
        if user.login_attempts >= MAX_LOGIN_ATTEMPTS:
            user.locked_until = datetime.utcnow() + timedelta(minutes=LOCK_DURATION_MINUTES)
            user.login_attempts = 0
        db.commit()
        raise HTTPException(status_code=401, detail="Username atau password salah.")

    if user.status != "ACTIVE":
        raise HTTPException(status_code=403, detail="Akun Anda sedang ditangguhkan.")

    # Reset login attempts on success
    user.login_attempts = 0
    user.locked_until = None
    user.last_login_at = datetime.utcnow()
    db.commit()

    access_token = create_access_token(data={"sub": user.id, "role": user.role_id})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": user.id,
        "role_id": user.role_id,
    }


@router.get("/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=schemas.UserResponse)
def update_me(
    profile_data: schemas.UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Update base user fields
    if profile_data.id_provinsi is not None:
        current_user.id_provinsi = profile_data.id_provinsi
    if profile_data.id_kota is not None:
        current_user.id_kota = profile_data.id_kota
        
    # Update profile fields
    profile = current_user.profile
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
    db.refresh(current_user)
    return current_user

@router.post("/change-password")
def change_password(
    data: schemas.UserChangePassword,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if not verify_password(data.old_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Password lama salah.")
    
    current_user.password_hash = get_password_hash(data.new_password)
    db.commit()
    return {"success": True, "message": "Password berhasil diubah."}
