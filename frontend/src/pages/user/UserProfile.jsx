import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import Swal from 'sweetalert2';

export default function UserProfile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  
  const [formData, setFormData] = useState({
    nama_lengkap: '',
    nik: '',
    no_whatsapp: '',
    alamat: '',
    id_provinsi: '',
    id_kota: '',
  });

  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    fetchProvinces();
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/auth/me');
      const data = res.data;
      setFormData({
        nama_lengkap: data.profile?.nama_lengkap || '',
        nik: data.profile?.nik || '',
        no_whatsapp: data.profile?.no_whatsapp || '',
        alamat: data.profile?.alamat || '',
        id_provinsi: data.id_provinsi || '',
        id_kota: data.id_kota || '',
      });
      if (data.id_provinsi) {
        fetchCities(data.id_provinsi);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProvinces = async () => {
    try {
      const res = await api.get('/wilayah/provinsi');
      setProvinces(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCities = async (id_provinsi) => {
    try {
      const res = await api.get(`/wilayah/provinsi/${id_provinsi}/kota`);
      setCities(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'id_provinsi') {
      setFormData(prev => ({ ...prev, id_kota: '' }));
      if (value) {
        fetchCities(value);
      } else {
        setCities([]);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.id_provinsi) {
      return Swal.fire('Error', 'Provinsi wajib dipilih.', 'error');
    }
    
    setLoading(true);
    try {
      const res = await api.put('/auth/me', formData);
      const savedUserStr = localStorage.getItem('user');
      if (savedUserStr) {
        const oldUser = JSON.parse(savedUserStr);
        const updatedUser = { ...oldUser, ...res.data };
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
      await Swal.fire('Berhasil', 'Profil berhasil diperbarui', 'success');
      // Reload to update the user context properly across the app
      window.location.reload();
    } catch (err) {
      Swal.fire('Error', err.response?.data?.detail || 'Gagal menyimpan profil', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      return Swal.fire('Error', 'Konfirmasi password baru tidak cocok.', 'error');
    }
    
    setPasswordLoading(true);
    try {
      await api.post('/auth/change-password', {
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
      });
      Swal.fire('Berhasil', 'Password berhasil diubah.', 'success');
      setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      Swal.fire('Error', err.response?.data?.detail || 'Gagal mengubah password.', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Profil Saya</h1>
        <p className="text-sm text-gray-500">Lengkapi data diri Anda, terutama pilihan provinsi.</p>
        <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-900 rounded-full flex items-center justify-center text-white font-bold text-xl">
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-lg font-bold text-blue-900">@{user?.username}</h2>
            <p className="text-sm text-blue-700">{user?.email}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
          <input
            type="text"
            name="nama_lengkap"
            value={formData.nama_lengkap}
            onChange={handleChange}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">NIK</label>
          <input
            type="text"
            name="nik"
            value={formData.nik}
            onChange={handleChange}
            placeholder="Nomor Induk Kependudukan"
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
          />
        </div>

        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Provinsi <span className="text-red-500">*</span></label>
              <select
                name="id_provinsi"
                value={formData.id_provinsi}
                onChange={handleChange}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                required
              >
                <option value="" disabled>-- Pilih Provinsi --</option>
                {provinces.map(p => (
                  <option key={p.id_provinsi} value={p.id_provinsi}>{p.nama_provinsi}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kota / Kabupaten</label>
              <select
                name="id_kota"
                value={formData.id_kota}
                onChange={handleChange}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                disabled={!formData.id_provinsi}
              >
                <option value="">-- Pilih Kota/Kab --</option>
                {cities.map(c => (
                  <option key={c.id_kota} value={c.id_kota}>{c.nama_kota}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-xs text-red-500 mt-1">Provinsi wajib diisi agar dapat melakukan pembayaran.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nomor WhatsApp</label>
          <input
            type="text"
            name="no_whatsapp"
            value={formData.no_whatsapp}
            onChange={handleChange}
            placeholder="08123456789"
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Alamat Lengkap</label>
          <textarea
            name="alamat"
            value={formData.alamat}
            onChange={handleChange}
            rows="3"
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
          />
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={loading}
            className={`px-6 py-2.5 rounded-lg text-sm font-medium text-white transition ${
              loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-900 hover:bg-blue-800 shadow-md hover:shadow-lg'
            }`}
          >
            {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>

      {/* Keamanan */}
      <div className="mt-8 mb-6">
        <h2 className="text-xl font-bold text-gray-800">Keamanan</h2>
        <p className="text-sm text-gray-500">Ganti kata sandi akun Anda.</p>
      </div>

      <form onSubmit={handlePasswordSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Password Lama</label>
          <input
            type="password"
            name="old_password"
            value={passwordData.old_password}
            onChange={handlePasswordChange}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
            required
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password Baru</label>
            <input
              type="password"
              name="new_password"
              value={passwordData.new_password}
              onChange={handlePasswordChange}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Konfirmasi Password Baru</label>
            <input
              type="password"
              name="confirm_password"
              value={passwordData.confirm_password}
              onChange={handlePasswordChange}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              required
            />
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={passwordLoading}
            className={`px-6 py-2.5 rounded-lg text-sm font-medium text-white transition ${
              passwordLoading ? 'bg-red-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 shadow-md hover:shadow-lg'
            }`}
          >
            {passwordLoading ? 'Memproses...' : 'Ganti Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
