import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Swal from 'sweetalert2';
import { useTableToolbar } from '../../components/TableToolbar';

// =====================
// VALIDATION HELPERS
// =====================
const validateNamaLengkap = (val) => {
  if (!val) return 'Nama lengkap wajib diisi.';
  if (/[0-9]/.test(val)) return 'Nama tidak boleh mengandung angka.';
  return '';
};

const validateEmail = (val) => {
  if (!val) return 'Email wajib diisi.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'Format email tidak valid (contoh: nama@email.com).';
  return '';
};

const validateNik = (val) => {
  if (!val) return ''; // optional in some forms
  if (!/^\d+$/.test(val)) return 'NIK harus berupa angka.';
  if (val.length !== 16) return 'NIK harus 16 digit.';
  return '';
};

const validateNoWhatsapp = (val) => {
  if (!val) return '';
  if (!/^\d+$/.test(val)) return 'No. WhatsApp harus berupa angka.';
  return '';
};

const filterNumericOnly = (val) => val.replace(/[^0-9]/g, '');

export default function AdminUserManagement() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [loading, setLoading] = useState(true);

  // Province Summary
  const [provinsiSummary, setProvinsiSummary] = useState([]);
  const [totalAllUsers, setTotalAllUsers] = useState(0);
  const [showAllProvinsi, setShowAllProvinsi] = useState(false);

  // Cities State for Modals
  const [editCities, setEditCities] = useState([]);
  const [addCities, setAddCities] = useState([]);

  // Edit Modal State
  const [isEditing, setIsEditing] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [formData, setFormData] = useState({
    nama_lengkap: '',
    nik: '',
    no_whatsapp: '',
    alamat: '',
    id_provinsi: '',
    id_kota: ''
  });
  const [editErrors, setEditErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Add User State
  const [isAdding, setIsAdding] = useState(false);
  const [addUserForm, setAddUserForm] = useState({
    username: '',
    email: '',
    nama_lengkap: '',
    nik: '',
    no_whatsapp: '',
    alamat: '',
    password: '',
    role_id: 'ROLE_USER',
    id_provinsi: '',
    id_kota: ''
  });
  const [addErrors, setAddErrors] = useState({});
  const [addingUser, setAddingUser] = useState(false);

  const { displayedData, toolbarElement, SortButton } = useTableToolbar({
    data: users,
    searchKeys: ['id', 'username', 'email', 'nama_lengkap', 'nik', 'no_whatsapp', 'alamat', 'status'],
    defaultSortKey: 'id',
    defaultSortDir: 'asc',
  });

  useEffect(() => {
    fetchUsers();
    fetchProvinces();
    fetchProvinsiSummary();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users?limit=1000');
      setUsers(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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

  const fetchProvinsiSummary = async () => {
    try {
      const res = await api.get('/admin/provinsi-summary');
      setProvinsiSummary(res.data.data || []);
      setTotalAllUsers(res.data.total_users || 0);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCities = async (id_provinsi, isEdit = false) => {
    try {
      const res = await api.get(`/wilayah/provinsi/${id_provinsi}/kota`);
      if (isEdit) {
        setEditCities(res.data.data || []);
      } else {
        setAddCities(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      const result = await Swal.fire({
        title: 'Konfirmasi',
        text: `Ubah status user menjadi ${newStatus}?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#1e3a5f',
      });

      if (result.isConfirmed) {
        await api.put(`/users/${encodeURIComponent(id)}/status`, { status: newStatus });
        Swal.fire('Berhasil', 'Status user diperbarui.', 'success');
        fetchUsers();
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.detail || 'Gagal mengubah status', 'error');
    }
  };

  // =====================
  // EDIT USER
  // =====================
  const openEditModal = (u) => {
    setEditUser(u);
    setFormData({
      nama_lengkap: u.nama_lengkap !== 'N/A' ? u.nama_lengkap : '',
      nik: u.nik || '',
      no_whatsapp: u.no_whatsapp || '',
      alamat: u.alamat || '',
      id_provinsi: u.id_provinsi || '',
      id_kota: u.id_kota || ''
    });
    setEditErrors({});
    if (u.id_provinsi) {
      fetchCities(u.id_provinsi, true);
    } else {
      setEditCities([]);
    }
    setIsEditing(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;
    if (name === 'nik' || name === 'no_whatsapp') {
      processedValue = filterNumericOnly(value);
    }
    setFormData(prev => ({ ...prev, [name]: processedValue }));
    // Clear error on change
    setEditErrors(prev => ({ ...prev, [name]: '' }));
    if (name === 'id_provinsi') {
      setFormData(prev => ({ ...prev, id_kota: '' }));
      if (value) {
        fetchCities(value, true);
      } else {
        setEditCities([]);
      }
    }
  };

  const validateEditForm = () => {
    const errors = {};
    const nameErr = validateNamaLengkap(formData.nama_lengkap);
    if (nameErr) errors.nama_lengkap = nameErr;
    const nikErr = validateNik(formData.nik);
    if (nikErr) errors.nik = nikErr;
    const waErr = validateNoWhatsapp(formData.no_whatsapp);
    if (waErr) errors.no_whatsapp = waErr;
    return errors;
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const errors = validateEditForm();
    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await api.put(`/users/${encodeURIComponent(editUser.id)}`, formData);
      setIsEditing(false);
      Swal.fire('Berhasil', 'Data pengguna berhasil diperbarui.', 'success');
      fetchUsers();
    } catch (err) {
      Swal.fire('Error', err.response?.data?.detail || 'Gagal memperbarui data', 'error');
    } finally {
      setSaving(false);
    }
  };

  // =====================
  // ADD USER
  // =====================
  const handleAddUserChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;
    if (name === 'nik' || name === 'no_whatsapp') {
      processedValue = filterNumericOnly(value);
    }
    setAddUserForm(prev => ({ ...prev, [name]: processedValue }));
    setAddErrors(prev => ({ ...prev, [name]: '' }));
    if (name === 'id_provinsi') {
      setAddUserForm(prev => ({ ...prev, id_kota: '' }));
      if (value) {
        fetchCities(value, false);
      } else {
        setAddCities([]);
      }
    }
  };

  const validateAddForm = () => {
    const errors = {};
    if (!addUserForm.username) errors.username = 'Username wajib diisi.';
    const emailErr = validateEmail(addUserForm.email);
    if (emailErr) errors.email = emailErr;
    const nameErr = validateNamaLengkap(addUserForm.nama_lengkap);
    if (nameErr) errors.nama_lengkap = nameErr;
    const nikErr = validateNik(addUserForm.nik);
    if (addUserForm.nik && nikErr) errors.nik = nikErr;
    const waErr = validateNoWhatsapp(addUserForm.no_whatsapp);
    if (addUserForm.no_whatsapp && waErr) errors.no_whatsapp = waErr;
    if (!addUserForm.password) errors.password = 'Password wajib diisi.';
    else if (addUserForm.password.length < 6) errors.password = 'Password minimal 6 karakter.';
    return errors;
  };

  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    const errors = validateAddForm();
    setAddErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setAddingUser(true);
    try {
      await api.post('/users', addUserForm);
      setIsAdding(false);
      setAddUserForm({
        username: '',
        email: '',
        nama_lengkap: '',
        nik: '',
        no_whatsapp: '',
        alamat: '',
        password: '',
        role_id: 'ROLE_USER',
        id_provinsi: '',
        id_kota: ''
      });
      setAddErrors({});
      Swal.fire('Berhasil', 'Pengguna berhasil ditambahkan.', 'success');
      fetchUsers();
      fetchProvinsiSummary();
    } catch (err) {
      Swal.fire('Error', err.response?.data?.detail || 'Gagal menambahkan pengguna', 'error');
    } finally {
      setAddingUser(false);
    }
  };

  const handleResetPassword = async (user_id) => {
    const { value: newPassword } = await Swal.fire({
      title: 'Reset Password',
      input: 'password',
      inputLabel: 'Masukkan Password Baru',
      inputPlaceholder: 'Minimal 6 karakter',
      showCancelButton: true,
      confirmButtonText: 'Reset',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#1e3a5f',
      inputValidator: (value) => {
        if (!value) return 'Password tidak boleh kosong!';
        if (value.length < 6) return 'Password minimal 6 karakter!';
      }
    });

    if (newPassword) {
      try {
        await api.post(`/users/${encodeURIComponent(user_id)}/reset-password`, { new_password: newPassword });
        Swal.fire('Berhasil', 'Password pengguna berhasil di-reset.', 'success');
      } catch (err) {
        Swal.fire('Error', err.response?.data?.detail || 'Gagal me-reset password', 'error');
      }
    }
  };

  // Inline error component
  const FieldError = ({ message }) => message ? (
    <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
      {message}
    </p>
  ) : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const displayedProvinsi = showAllProvinsi ? provinsiSummary : provinsiSummary.slice(0, 6);

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Manajemen Pengguna</h1>
          <p className="text-sm text-gray-500">Kelola data penduduk/kontributor dan admin sistem.</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 transition flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Tambah Pengguna
        </button>
      </div>

      {/* Province Summary Section */}
      {provinsiSummary.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Distribusi User per Provinsi</h2>
              <p className="text-sm text-gray-500">Total <span className="font-semibold text-blue-700">{totalAllUsers}</span> pengguna terdaftar</p>
            </div>
            {provinsiSummary.length > 6 && (
              <button
                onClick={() => setShowAllProvinsi(!showAllProvinsi)}
                className="text-sm text-blue-700 font-medium hover:text-blue-800 transition"
              >
                {showAllProvinsi ? 'Tampilkan Sedikit' : `Lihat Semua (${provinsiSummary.length})`}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {displayedProvinsi.map((p) => {
              const percentage = totalAllUsers > 0 ? ((p.total_users / totalAllUsers) * 100).toFixed(1) : 0;
              return (
                <div key={p.id_provinsi} className="bg-gradient-to-br from-gray-50 to-white border border-gray-100 rounded-xl p-3 hover:shadow-md hover:border-blue-200 transition-all duration-200 cursor-default">
                  <p className="text-xs text-gray-500 font-medium truncate" title={p.nama_provinsi}>{p.nama_provinsi}</p>
                  <p className="text-xl font-bold text-gray-800 mt-1">{p.total_users}</p>
                  <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-700 h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{percentage}%</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* User Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-4">
        <div className="mb-4">
          {toolbarElement}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="id">User ID</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="nama_lengkap">Profil</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="nik">Kontak & NIK</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="role_id">Role</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="id_provinsi">Wilayah</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="status">Status</SortButton>
                </th>
                <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayedData.map(u => (
                <tr key={u.id} className="hover:bg-gray-50 transition">
                  <td className="py-4 px-6">
                    <span className="text-sm font-mono text-blue-700 font-medium">{u.id}</span>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-sm font-semibold text-gray-800">{u.nama_lengkap !== 'N/A' ? u.nama_lengkap : u.username}</p>
                    <p className="text-xs text-gray-500 mt-0.5 font-medium">@{u.username}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-xs text-gray-800"><span className="font-medium text-gray-500">NIK:</span> {u.nik || '-'}</p>
                    <p className="text-xs text-gray-800"><span className="font-medium text-gray-500">WA:</span> {u.no_whatsapp || '-'}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-medium ${
                      u.role_id === 'ROLE_USER' ? 'bg-gray-100 text-gray-600' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {u.role_id}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-sm text-gray-800">{u.id_provinsi ? provinces.find(p => p.id_provinsi === u.id_provinsi)?.nama_provinsi || u.id_provinsi : '-'}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                      u.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                      u.status === 'SUSPENDED' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        u.status === 'ACTIVE' ? 'bg-green-500' :
                        u.status === 'SUSPENDED' ? 'bg-red-500' :
                        'bg-gray-500'
                      }`}></span>
                      {u.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right font-medium">
                    <button
                      onClick={() => navigate(`/admin/users/${encodeURIComponent(u.id)}/transactions`)}
                      className="text-xs text-indigo-600 font-medium hover:text-indigo-800 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition mr-1"
                      title="Lihat Detail Transaksi"
                    >
                      Transaksi
                    </button>
                    <button 
                      onClick={() => handleResetPassword(u.id)}
                      className="text-xs text-orange-600 font-medium hover:text-orange-800 hover:bg-orange-50 px-3 py-1.5 rounded-lg transition mr-1"
                      title="Force Reset Password"
                    >
                      Reset Pass
                    </button>
                    <button 
                      onClick={() => openEditModal(u)}
                      className="text-xs text-blue-600 font-medium hover:text-blue-800 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition mr-1"
                    >
                      Edit
                    </button>
                    {u.status === 'ACTIVE' ? (
                      <button 
                        onClick={() => handleUpdateStatus(u.id, 'SUSPENDED')}
                        className="text-xs text-red-600 font-medium hover:text-red-800 hover:bg-red-50 px-3 py-1.5 rounded-lg transition"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleUpdateStatus(u.id, 'ACTIVE')}
                        className="text-xs text-green-600 font-medium hover:text-green-800 hover:bg-green-50 px-3 py-1.5 rounded-lg transition"
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit User Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-800">Edit Pengguna</h3>
              <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  name="nama_lengkap"
                  value={formData.nama_lengkap}
                  onChange={handleEditChange}
                  required
                  className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${editErrors.nama_lengkap ? 'border-red-400' : 'border-gray-200'}`}
                />
                <FieldError message={editErrors.nama_lengkap} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">NIK</label>
                <input
                  type="text"
                  name="nik"
                  value={formData.nik}
                  onChange={handleEditChange}
                  maxLength="16"
                  inputMode="numeric"
                  placeholder="16 digit angka"
                  className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${editErrors.nik ? 'border-red-400' : 'border-gray-200'}`}
                />
                <FieldError message={editErrors.nik} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Provinsi</label>
                  <select
                    name="id_provinsi"
                    value={formData.id_provinsi}
                    onChange={handleEditChange}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                  >
                    <option value="">-- Pilih Provinsi --</option>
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
                    onChange={handleEditChange}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                    disabled={!formData.id_provinsi}
                  >
                    <option value="">-- Pilih Kota/Kab --</option>
                    {editCities.map(c => (
                      <option key={c.id_kota} value={c.id_kota}>{c.nama_kota}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">No. WhatsApp</label>
                <input
                  type="text"
                  name="no_whatsapp"
                  value={formData.no_whatsapp}
                  onChange={handleEditChange}
                  inputMode="numeric"
                  placeholder="Contoh: 08123456789"
                  className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${editErrors.no_whatsapp ? 'border-red-400' : 'border-gray-200'}`}
                />
                <FieldError message={editErrors.no_whatsapp} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                <textarea
                  name="alamat"
                  value={formData.alamat}
                  onChange={handleEditChange}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                  rows="2"
                ></textarea>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800">Tambah Pengguna Baru</h3>
              <button onClick={() => { setIsAdding(false); setAddErrors({}); }} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <form id="addUserForm" onSubmit={handleAddUserSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Username <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="username"
                    value={addUserForm.username}
                    onChange={handleAddUserChange}
                    required
                    className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${addErrors.username ? 'border-red-400' : 'border-gray-200'}`}
                  />
                  <FieldError message={addErrors.username} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                  <input
                    type="email"
                    name="email"
                    value={addUserForm.email}
                    onChange={handleAddUserChange}
                    required
                    placeholder="nama@email.com"
                    className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${addErrors.email ? 'border-red-400' : 'border-gray-200'}`}
                  />
                  <FieldError message={addErrors.email} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="nama_lengkap"
                    value={addUserForm.nama_lengkap}
                    onChange={handleAddUserChange}
                    required
                    placeholder="Nama tanpa angka"
                    className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${addErrors.nama_lengkap ? 'border-red-400' : 'border-gray-200'}`}
                  />
                  <FieldError message={addErrors.nama_lengkap} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">NIK <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      name="nik"
                      value={addUserForm.nik}
                      onChange={handleAddUserChange}
                      required
                      maxLength="16"
                      inputMode="numeric"
                      placeholder="16 digit angka"
                      className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${addErrors.nik ? 'border-red-400' : 'border-gray-200'}`}
                    />
                    <FieldError message={addErrors.nik} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">No. WhatsApp <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      name="no_whatsapp"
                      value={addUserForm.no_whatsapp}
                      onChange={handleAddUserChange}
                      required
                      inputMode="numeric"
                      placeholder="Contoh: 08123456789"
                      className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${addErrors.no_whatsapp ? 'border-red-400' : 'border-gray-200'}`}
                    />
                    <FieldError message={addErrors.no_whatsapp} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password <span className="text-red-500">*</span></label>
                  <input
                    type="password"
                    name="password"
                    value={addUserForm.password}
                    onChange={handleAddUserChange}
                    required
                    minLength="6"
                    placeholder="Minimal 6 karakter"
                    className={`w-full bg-gray-50 border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition ${addErrors.password ? 'border-red-400' : 'border-gray-200'}`}
                  />
                  <FieldError message={addErrors.password} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Alamat Lengkap <span className="text-red-500">*</span></label>
                  <textarea
                    name="alamat"
                    value={addUserForm.alamat}
                    onChange={handleAddUserChange}
                    required
                    rows="2"
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition resize-none"
                  ></textarea>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role <span className="text-red-500">*</span></label>
                    <select
                      name="role_id"
                      value={addUserForm.role_id}
                      onChange={handleAddUserChange}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                    >
                      <option value="ROLE_USER">User (Penduduk)</option>
                      <option value="ROLE_ADMIN_PUSAT">Admin Pusat</option>
                      <option value="ROLE_ADMIN_PROV">Admin Provinsi</option>
                      <option value="ROLE_SUPERADMIN">Superadmin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Provinsi <span className="text-red-500">*</span></label>
                    <select
                      name="id_provinsi"
                      value={addUserForm.id_provinsi}
                      onChange={handleAddUserChange}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                      required
                    >
                      <option value="">-- Pilih Provinsi --</option>
                      {provinces.map(p => (
                        <option key={p.id_provinsi} value={p.id_provinsi}>{p.nama_provinsi}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Kota / Kabupaten <span className="text-red-500">*</span></label>
                    <select
                      name="id_kota"
                      value={addUserForm.id_kota}
                      onChange={handleAddUserChange}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                      disabled={!addUserForm.id_provinsi}
                      required
                    >
                      <option value="">-- Pilih Kota/Kab --</option>
                      {addCities.map(c => (
                        <option key={c.id_kota} value={c.id_kota}>{c.nama_kota}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </form>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
              <button
                type="button"
                onClick={() => { setIsAdding(false); setAddErrors({}); }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition"
              >
                Batal
              </button>
              <button
                type="submit"
                form="addUserForm"
                disabled={addingUser}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition flex items-center gap-2"
              >
                {addingUser ? 'Menyimpan...' : 'Tambah Pengguna'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
