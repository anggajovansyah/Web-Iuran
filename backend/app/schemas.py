from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime, date

class UserBase(BaseModel):
    username: str
    email: EmailStr
    id_provinsi: Optional[str] = None
    id_kota: Optional[str] = None

class UserCreate(UserBase):
    password: str
    nama_lengkap: str
    nik: Optional[str] = None
    no_whatsapp: Optional[str] = None
    alamat: Optional[str] = None

class UserChangePassword(BaseModel):
    old_password: str
    new_password: str

class AdminResetPassword(BaseModel):
    new_password: str

class AdminUserCreate(UserCreate):
    role_id: str

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user_id: str
    role_id: str

class UserProfileResponse(BaseModel):
    id: str
    nama_lengkap: str
    nik: Optional[str] = None
    no_whatsapp: Optional[str] = None
    foto_profil: Optional[str] = None
    alamat: Optional[str] = None

    class Config:
        from_attributes = True

class UserProfileUpdate(BaseModel):
    nama_lengkap: Optional[str] = None
    nik: Optional[str] = None
    no_whatsapp: Optional[str] = None
    alamat: Optional[str] = None
    id_provinsi: Optional[str] = None
    id_kota: Optional[str] = None

class UserResponse(UserBase):
    id: str
    role_id: str
    status: str
    created_at: datetime
    profile: Optional[UserProfileResponse] = None

    class Config:
        from_attributes = True

class TagihanIuranBase(BaseModel):
    periode_iuran: int
    status_tagihan: str
    total_terbayar: int
    jatuh_tempo: date

class TagihanIuranResponse(TagihanIuranBase):
    id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True

class TransaksiIuranBase(BaseModel):
    metode_id: str
    nominal_bayar: int
    bukti_transfer: Optional[str] = None

class TransaksiIuranResponse(TransaksiIuranBase):
    id: str
    tagihan_id: str
    status_transaksi: str
    waktu_bayar: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class DashboardSummaryResponse(BaseModel):
    total_tagihan_bulan_ini: int
    total_lunas_bulan_ini: int
    total_tunggakan: int
    persentase_lunas: float

class WilayahBase(BaseModel):
    id: str
    nama: str

class ErrorResponse(BaseModel):
    success: bool
    message: str
    errors: Optional[Dict[str, str]] = None

class SystemSettingResponse(BaseModel):
    key: str
    value: str
    description: Optional[str] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class SystemSettingUpdate(BaseModel):
    value: str

class QuickPayOptionBase(BaseModel):
    nominal: int
    label: Optional[str] = None

class QuickPayOptionCreate(QuickPayOptionBase):
    pass

class QuickPayOptionResponse(QuickPayOptionBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class MetodePembayaranBase(BaseModel):
    nama_metode: str
    tipe: str
    biaya_admin: int
    instruksi: Optional[str] = None
    is_active: Optional[bool] = True

class MetodePembayaranCreate(MetodePembayaranBase):
    id: str

class MetodePembayaranResponse(MetodePembayaranBase):
    id: str

    class Config:
        from_attributes = True

