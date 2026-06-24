import { useState, useEffect } from 'react';
import api from '../../services/api';
import Swal from 'sweetalert2';

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState('umum'); // 'umum', 'quickpay', 'payment_methods'
  
  // General settings state
  const [generalSettings, setGeneralSettings] = useState({
    jatuh_tempo_hari: ''
  });
  const [generalLoading, setGeneralLoading] = useState(true);
  const [generalSaving, setGeneralSaving] = useState(false);

  // Quick Pay state
  const [quickPayList, setQuickPayList] = useState([]);
  const [quickPayLoading, setQuickPayLoading] = useState(true);
  const [quickPayModal, setQuickPayModal] = useState({ show: false, editId: null, nominal: '', label: '' });

  // Payment Methods state
  const [metodeList, setMetodeList] = useState([]);
  const [metodeLoading, setMetodeLoading] = useState(true);
  const [metodeModal, setMetodeModal] = useState({
    show: false,
    editId: null,
    id: '',
    nama_metode: '',
    tipe: 'MANUAL',
    biaya_admin: 0,
    instruksi: '',
    is_active: true
  });

  useEffect(() => {
    fetchGeneralSettings();
    fetchQuickPayOptions();
    fetchPaymentMethods();
  }, []);

  // ==========================================
  // GENERAL SETTINGS API
  // ==========================================
  const fetchGeneralSettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data.success) {
        setGeneralSettings({
          jatuh_tempo_hari: res.data.data.jatuh_tempo_hari || '28'
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Gagal memuat pengaturan umum.', 'error');
    } finally {
      setGeneralLoading(false);
    }
  };

  const handleGeneralSubmit = async (e) => {
    e.preventDefault();
    const dueDay = parseInt(generalSettings.jatuh_tempo_hari);
    if (isNaN(dueDay) || dueDay < 1 || dueDay > 28) {
      Swal.fire('Validasi Gagal', 'Tanggal Jatuh Tempo harus berkisar antara 1 sampai 28.', 'warning');
      return;
    }

    setGeneralSaving(true);
    try {
      const payload = {
        jatuh_tempo_hari: dueDay.toString()
      };
      const res = await api.put('/settings', payload);
      if (res.data.success) {
        Swal.fire('Berhasil', 'Pengaturan umum berhasil disimpan.', 'success');
        fetchGeneralSettings();
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', err.response?.data?.detail || 'Gagal menyimpan pengaturan.', 'error');
    } finally {
      setGeneralSaving(false);
    }
  };

  // ==========================================
  // QUICK PAY API
  // ==========================================
  const fetchQuickPayOptions = async () => {
    try {
      setQuickPayLoading(true);
      const res = await api.get('/quick-pay-options');
      if (res.data.success) {
        setQuickPayList(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Gagal memuat pilihan Quick Pay.', 'error');
    } finally {
      setQuickPayLoading(false);
    }
  };

  const handleSaveQuickPay = async (e) => {
    e.preventDefault();
    const nominal = parseInt(quickPayModal.nominal);
    if (isNaN(nominal) || nominal <= 0) {
      Swal.fire('Validasi Gagal', 'Nominal harus berupa angka lebih besar dari 0.', 'warning');
      return;
    }

    try {
      const payload = { nominal, label: quickPayModal.label || null };
      if (quickPayModal.editId) {
        const res = await api.put(`/quick-pay-options/${quickPayModal.editId}`, payload);
        if (res.data.success) {
          Swal.fire('Berhasil', 'Pilihan Quick Pay berhasil diperbarui.', 'success');
        }
      } else {
        const res = await api.post('/quick-pay-options', payload);
        if (res.data.success) {
          Swal.fire('Berhasil', 'Pilihan Quick Pay berhasil ditambahkan.', 'success');
        }
      }
      setQuickPayModal({ show: false, editId: null, nominal: '', label: '' });
      fetchQuickPayOptions();
    } catch (err) {
      console.error(err);
      Swal.fire('Error', err.response?.data?.detail || 'Gagal menyimpan Quick Pay.', 'error');
    }
  };

  const handleDeleteQuickPay = async (id, nominal) => {
    Swal.fire({
      title: 'Hapus Nominal?',
      text: `Apakah Anda yakin ingin menghapus pilihan Quick Pay sebesar Rp ${nominal.toLocaleString('id-ID')}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await api.delete(`/quick-pay-options/${id}`);
          if (res.data.success) {
            Swal.fire('Dihapus', 'Pilihan Quick Pay berhasil dihapus.', 'success');
            fetchQuickPayOptions();
          }
        } catch (err) {
          console.error(err);
          Swal.fire('Error', err.response?.data?.detail || 'Gagal menghapus Quick Pay.', 'error');
        }
      }
    });
  };

  // ==========================================
  // PAYMENT METHODS API
  // ==========================================
  const fetchPaymentMethods = async () => {
    try {
      setMetodeLoading(true);
      const res = await api.get('/admin/metode-pembayaran');
      if (res.data.success) {
        setMetodeList(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Gagal memuat metode pembayaran.', 'error');
    } finally {
      setMetodeLoading(false);
    }
  };

  const handleSaveMetode = async (e) => {
    e.preventDefault();
    if (!metodeModal.id.trim()) {
      Swal.fire('Validasi Gagal', 'ID Metode Pembayaran wajib diisi.', 'warning');
      return;
    }
    if (!metodeModal.nama_metode.trim()) {
      Swal.fire('Validasi Gagal', 'Nama Metode wajib diisi.', 'warning');
      return;
    }
    const adminFee = parseInt(metodeModal.biaya_admin);
    if (isNaN(adminFee) || adminFee < 0) {
      Swal.fire('Validasi Gagal', 'Biaya Admin tidak boleh negatif.', 'warning');
      return;
    }

    try {
      const payload = {
        nama_metode: metodeModal.nama_metode,
        tipe: metodeModal.tipe,
        biaya_admin: adminFee,
        instruksi: metodeModal.instruksi,
        is_active: metodeModal.is_active
      };

      if (metodeModal.editId) {
        const res = await api.put(`/metode-pembayaran/${metodeModal.editId}`, payload);
        if (res.data.success) {
          Swal.fire('Berhasil', 'Metode pembayaran berhasil diperbarui.', 'success');
        }
      } else {
        const createPayload = { ...payload, id: metodeModal.id };
        const res = await api.post('/metode-pembayaran', createPayload);
        if (res.data.success) {
          Swal.fire('Berhasil', 'Metode pembayaran berhasil ditambahkan.', 'success');
        }
      }
      setMetodeModal({
        show: false,
        editId: null,
        id: '',
        nama_metode: '',
        tipe: 'MANUAL',
        biaya_admin: 0,
        instruksi: '',
        is_active: true
      });
      fetchPaymentMethods();
    } catch (err) {
      console.error(err);
      Swal.fire('Error', err.response?.data?.detail || 'Gagal menyimpan metode pembayaran.', 'error');
    }
  };

  const handleDeleteMetode = async (id, nama) => {
    Swal.fire({
      title: 'Hapus Metode?',
      text: `Apakah Anda yakin ingin menghapus metode pembayaran "${nama}" (${id})?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await api.delete(`/metode-pembayaran/${id}`);
          if (res.data.success) {
            Swal.fire('Dihapus', 'Metode pembayaran berhasil dihapus.', 'success');
            fetchPaymentMethods();
          }
        } catch (err) {
          console.error(err);
          Swal.fire('Error', err.response?.data?.detail || 'Gagal menghapus metode pembayaran.', 'error');
        }
      }
    });
  };

  const handleToggleMetodeStatus = async (metode) => {
    try {
      const payload = {
        nama_metode: metode.nama_metode,
        tipe: metode.tipe,
        biaya_admin: metode.biaya_admin,
        instruksi: metode.instruksi,
        is_active: !metode.is_active
      };
      const res = await api.put(`/metode-pembayaran/${metode.id}`, payload);
      if (res.data.success) {
        Swal.fire('Berhasil', `Status ${metode.nama_metode} berhasil diubah.`, 'success');
        fetchPaymentMethods();
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Gagal merubah status metode pembayaran.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Pengaturan Sistem</h1>
        <p className="text-sm text-gray-500">Konfigurasi parameter tagihan, tombol cepat Quick Pay, dan daftar metode pembayaran resmi.</p>
      </div>

      {/* Tabs Layout */}
      <div className="flex border-b border-gray-200 mb-6 gap-2">
        <button
          onClick={() => setActiveTab('umum')}
          className={`py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'umum'
              ? 'border-blue-900 text-blue-900 font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-750'
          }`}
        >
          ⚙️ Pengaturan Umum
        </button>
        <button
          onClick={() => setActiveTab('quickpay')}
          className={`py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'quickpay'
              ? 'border-blue-900 text-blue-900 font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-750'
          }`}
        >
          ⚡ Nominal Quick Pay
        </button>
        <button
          onClick={() => setActiveTab('payment_methods')}
          className={`py-3 px-4 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'payment_methods'
              ? 'border-blue-900 text-blue-900 font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-755'
          }`}
        >
          💳 Metode Pembayaran
        </button>
      </div>

      {/* TAB 1: PENGATURAN UMUM */}
      {activeTab === 'umum' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-3xl">
          {generalLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <form onSubmit={handleGeneralSubmit} className="space-y-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold">
                  📅
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">Siklus Tagihan Bulanan</h2>
                  <p className="text-xs text-gray-400">Atur batas tanggal jatuh tempo untuk penagihan bulanan Citizen.</p>
                </div>
              </div>

              <div className="max-w-md">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Jatuh Tempo Tagihan</label>
                <input
                  type="number"
                  value={generalSettings.jatuh_tempo_hari}
                  onChange={(e) => setGeneralSettings(prev => ({ ...prev, jatuh_tempo_hari: e.target.value }))}
                  min="1"
                  max="28"
                  placeholder="28"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                  required
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Pilih batas tanggal jatuh tempo bulanan (tanggal 1 sampai 28).
                </p>
              </div>

              <div className="flex justify-end pt-4 max-w-md">
                <button
                  type="submit"
                  disabled={generalSaving}
                  className="px-6 py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition shadow-md flex items-center gap-2"
                >
                  {generalSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: NOMINAL QUICK PAY */}
      {activeTab === 'quickpay' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Daftar Nominal Quick Pay</h2>
              <p className="text-sm text-gray-500">Tombol-tombol jalan pintas nominal kontribusi yang dapat dipilih user di dashboard.</p>
            </div>
            <button
              onClick={() => setQuickPayModal({ show: true, editId: null, nominal: '', label: '' })}
              className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-semibold hover:bg-blue-800 transition shadow"
            >
              + Tambah Nominal
            </button>
          </div>

          {quickPayLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="overflow-x-auto border border-gray-100 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                  <tr>
                    <th className="py-3 px-4">Nominal</th>
                    <th className="py-3 px-4">Label Tampilan</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {quickPayList.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="py-8 text-center text-gray-400">Tidak ada nominal Quick Pay terdaftar.</td>
                    </tr>
                  ) : (
                    quickPayList.map((opt) => (
                      <tr key={opt.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4 font-bold text-gray-800">
                          Rp {opt.nominal.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-1 bg-yellow-50 text-yellow-800 font-semibold rounded text-xs">
                            {opt.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            onClick={() => setQuickPayModal({ show: true, editId: opt.id, nominal: opt.nominal.toString(), label: opt.label })}
                            className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition text-xs font-semibold"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteQuickPay(opt.id, opt.nominal)}
                            className="px-3 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100 transition text-xs font-semibold"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: METODE PEMBAYARAN */}
      {activeTab === 'payment_methods' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Daftar Metode Pembayaran</h2>
              <p className="text-sm text-gray-500">Konfigurasi channel pembayaran, admin fee, dan panduan transfer untuk Citizen.</p>
            </div>
            <button
              onClick={() => setMetodeModal({
                show: true,
                editId: null,
                id: '',
                nama_metode: '',
                tipe: 'MANUAL',
                biaya_admin: 0,
                instruksi: '',
                is_active: true
              })}
              className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-semibold hover:bg-blue-800 transition shadow"
            >
              + Tambah Metode
            </button>
          </div>

          {metodeLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="overflow-x-auto border border-gray-100 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                  <tr>
                    <th className="py-3 px-4">ID / Kode</th>
                    <th className="py-3 px-4">Metode</th>
                    <th className="py-3 px-4">Tipe</th>
                    <th className="py-3 px-4">Biaya Admin</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {metodeList.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-gray-400">Tidak ada metode pembayaran terdaftar.</td>
                    </tr>
                  ) : (
                    metodeList.map((m) => (
                      <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-gray-500">{m.id}</td>
                        <td className="py-3 px-4 font-semibold text-gray-800">{m.nama_metode}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            m.tipe === 'MANUAL' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {m.tipe}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium">
                          Rp {m.biaya_admin.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleMetodeStatus(m)}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                              m.is_active 
                                ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                                : 'bg-red-100 text-red-700 hover:bg-red-200'
                            }`}
                          >
                            {m.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            onClick={() => setMetodeModal({
                              show: true,
                              editId: m.id,
                              id: m.id,
                              nama_metode: m.nama_metode,
                              tipe: m.tipe,
                              biaya_admin: m.biaya_admin,
                              instruksi: m.instruksi || '',
                              is_active: m.is_active
                            })}
                            className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition text-xs font-semibold"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteMetode(m.id, m.nama_metode)}
                            className="px-3 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100 transition text-xs font-semibold"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* QUICK PAY MODAL OVERLAY */}
      {quickPayModal.show && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md border border-gray-100 shadow-xl">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              {quickPayModal.editId ? 'Edit Nominal Quick Pay' : 'Tambah Nominal Quick Pay'}
            </h3>
            <form onSubmit={handleSaveQuickPay} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Nominal (Rupiah)</label>
                <input
                  type="number"
                  required
                  value={quickPayModal.nominal}
                  onChange={(e) => setQuickPayModal(prev => ({ ...prev, nominal: e.target.value }))}
                  placeholder="e.g. 200000"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Label Tampilan (Opsional)</label>
                <input
                  type="text"
                  value={quickPayModal.label}
                  onChange={(e) => setQuickPayModal(prev => ({ ...prev, label: e.target.value }))}
                  placeholder="e.g. 200k (Kosongkan untuk auto)"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickPayModal({ show: false, editId: null, nominal: '', label: '' })}
                  className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 transition shadow"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT METHOD MODAL OVERLAY */}
      {metodeModal.show && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg border border-gray-100 shadow-xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              {metodeModal.editId ? 'Edit Metode Pembayaran' : 'Tambah Metode Pembayaran'}
            </h3>
            <form onSubmit={handleSaveMetode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">ID / Kode Unik</label>
                <input
                  type="text"
                  required
                  disabled={!!metodeModal.editId}
                  value={metodeModal.id}
                  onChange={(e) => setMetodeModal(prev => ({ ...prev, id: e.target.value.toUpperCase().replace(/\s+/g, '_') }))}
                  placeholder="e.g. MP_MANDIRI"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition font-mono disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Nama Metode Pembayaran</label>
                <input
                  type="text"
                  required
                  value={metodeModal.nama_metode}
                  onChange={(e) => setMetodeModal(prev => ({ ...prev, nama_metode: e.target.value }))}
                  placeholder="e.g. Bank Mandiri"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Tipe</label>
                  <select
                    value={metodeModal.tipe}
                    onChange={(e) => setMetodeModal(prev => ({ ...prev, tipe: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                  >
                    <option value="MANUAL">MANUAL</option>
                    <option value="PAYMENT_GATEWAY">PAYMENT_GATEWAY</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Biaya Admin (Rp)</label>
                  <input
                    type="number"
                    required
                    value={metodeModal.biaya_admin}
                    onChange={(e) => setMetodeModal(prev => ({ ...prev, biaya_admin: e.target.value }))}
                    placeholder="0"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Instruksi Pembayaran</label>
                <textarea
                  value={metodeModal.instruksi}
                  onChange={(e) => setMetodeModal(prev => ({ ...prev, instruksi: e.target.value }))}
                  placeholder="Panduan bagi user untuk mengirimkan dana iuran..."
                  rows="4"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active_cb"
                  checked={metodeModal.is_active}
                  onChange={(e) => setMetodeModal(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="h-4 w-4 text-blue-900 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="is_active_cb" className="text-sm font-semibold text-gray-700 select-none">
                  Aktifkan Metode Pembayaran ini
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMetodeModal({
                    show: false,
                    editId: null,
                    id: '',
                    nama_metode: '',
                    tipe: 'MANUAL',
                    biaya_admin: 0,
                    instruksi: '',
                    is_active: true
                  })}
                  className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 transition shadow"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
