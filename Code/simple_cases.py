# 1. Case Nilai Akademik
nilai_ujian = 85
print(f"1. Nilai Ujian: {nilai_ujian}")
if nilai_ujian >= 80:
    print("   Grade: A (Sangat Baik)")
elif nilai_ujian >= 70:
    print("   Grade: B (Baik)")
elif nilai_ujian >= 60:
    print("   Grade: C (Cukup)")
else:
    print("   Grade: D/E (Kurang)")


# 2. Case Lampu Lalu Lintas
warna_lampu = "kuning"
print(f"2. Warna Lampu: {warna_lampu}")
if warna_lampu == "merah":
    print("   Instruksi: BERHENTI!")
elif warna_lampu == "kuning":
    print("   Instruksi: Hati-hati / Bersiap")
elif warna_lampu == "hijau":
    print("   Instruksi: Jalan")
else:
    print("   Instruksi: Lampu Rusak")

# 3. Case Suhu Air
suhu_air = 105
print(f"3. Suhu Air: {suhu_air} Derajat Celcius")
if suhu_air <= 0:
    print("   Fase: Padat (Es)")
elif suhu_air >= 100:
    print("   Fase: Gas (Uap)")
else:
    print("   Fase: Cair (Air biasa)")

# 4. Case Kategori Usia
umur = 17
print(f"4. Umur: {umur} tahun")
if umur < 12:
    print("   Kategori: Anak-anak")
elif umur < 18:
    print("   Kategori: Remaja")
elif umur < 60:
    print("   Kategori: Dewasa")
else:
    print("   Kategori: Lansia")

# 5. Case Diskon Belanja
total_belanja = 150000
print(f"5. Total Belanja: Rp {total_belanja}")
if total_belanja > 500000:
    print("   Diskon: Mendapat potongan 20%")
elif total_belanja > 100000:
    print("   Diskon: Mendapat potongan 10%")
else:
    print("   Diskon: Tidak ada diskon")


# 6. Case Bilangan (Positif/Negatif/Nol)
angka = -5
print(f"6. Angka: {angka}")
if angka > 0:
    print("   Status: Bilangan Positif")
elif angka < 0:
    print("   Status: Bilangan Negatif")
else:
    print("   Status: Bilangan Nol")

# 7. Case Ukuran Baju
lebar_dada_cm = 54
print(f"7. Lebar Dada: {lebar_dada_cm} cm")
if lebar_dada_cm < 48:
    print("   Size: S")
elif lebar_dada_cm < 52:
    print("   Size: M")
elif lebar_dada_cm < 56:
    print("   Size: L")
else:
    print("   Size: XL")

# 8. Case Status Baterai HP
persen_baterai = 15
print(f"8. Baterai: {persen_baterai}%")
if persen_baterai > 80:
    print("   Indikator: Baterai Sehat/Penuh")
elif persen_baterai > 20:
    print("   Indikator: Baterai Normal")
else:
    print("   Indikator: Low Battery (Segera Charge!)")

# 9. Case Kecepatan Kendaraan
speed_kmh = 130
print(f"9. Kecepatan: {speed_kmh} km/jam")
if speed_kmh > 100:
    print("   Warning: Terlalu Cepat (Bahaya)")
elif speed_kmh > 40:
    print("   Warning: Kecepatan Normal")
else:
    print("   Warning: Terlalu Lambat")

# 10. Case Waktu (Pagi/Siang/Malam)
jam = 14
print(f"10. Jam saat ini: {jam}:00")
if 5 <= jam < 11:
    print("    Sapaan: Selamat Pagi")
elif 11 <= jam < 15:
    print("    Sapaan: Selamat Siang")
elif 15 <= jam < 18:
    print("    Sapaan: Selamat Sore")
else:
    print("    Sapaan: Selamat Malam")