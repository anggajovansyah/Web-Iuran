import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useTableToolbar } from '../../components/TableToolbar';

export default function AdminUserTransactions() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedTagihan, setExpandedTagihan] = useState({});

  useEffect(() => {
    fetchData();
  }, [userId]);

  const { displayedData, toolbarElement } = useTableToolbar({
    data: data?.tagihan || [],
    searchKeys: ['id', 'periode_iuran', 'status_tagihan', 'total_terbayar', 'jatuh_tempo'],
    defaultSortKey: 'periode_iuran',
    defaultSortDir: 'desc',
  });

  const fetchData = async () => {
    try {
      const res = await api.get(`/admin/users/${encodeURIComponent(userId)}/transactions`);
      setData(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleTagihan = (id) => {
    setExpandedTagihan(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const formatCurrency = (num) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num || 0);
  };

  const formatPeriode = (periode) => {
    const year = Math.floor(periode / 100);
    const month = periode % 100;
    const months = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return `${months[month] || month} ${year}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Data user tidak ditemukan.</p>
        <button onClick={() => navigate('/admin/users')} className="mt-4 text-blue-700 font-medium hover:underline">
          ← Kembali ke User Management
        </button>
      </div>
    );
  }

  const { user, summary } = data;

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/admin/users')}
            className="p-2 rounded-lg hover:bg-gray-100 transition text-gray-500 hover:text-gray-800"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Detail Transaksi Pengguna</h1>
            <p className="text-sm text-gray-500">Riwayat tagihan dan pembayaran iuran</p>
          </div>
        </div>
      </div>

      {/* User Profile Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-shrink-0">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-900 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-blue-900/20">
              {user.nama_lengkap ? user.nama_lengkap.charAt(0).toUpperCase() : '?'}
            </div>
          </div>
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">Nama Lengkap</p>
              <p className="text-sm font-semibold text-gray-800 mt-0.5">{user.nama_lengkap}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">User ID</p>
              <p className="text-sm font-mono text-blue-700 font-medium mt-0.5">{user.id}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">Email</p>
              <p className="text-sm text-gray-700 mt-0.5">{user.email}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">NIK</p>
              <p className="text-sm text-gray-700 mt-0.5">{user.nik || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">Provinsi / Kota</p>
              <p className="text-sm text-gray-700 mt-0.5">{user.provinsi || '-'} / {user.kota || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">Status</p>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold mt-0.5 ${
                user.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'ACTIVE' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                {user.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Total Tagihan</p>
              <p className="text-2xl font-bold text-gray-800">{summary.total_tagihan}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Sudah Lunas</p>
              <p className="text-2xl font-bold text-green-600">{summary.total_lunas}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Belum Bayar</p>
              <p className="text-2xl font-bold text-amber-600">{summary.total_belum_bayar}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tagihan List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-6">
        <div className="border-b border-gray-100 pb-4 mb-4">
          <h2 className="text-lg font-bold text-gray-800">Daftar Tagihan & Transaksi</h2>
          <p className="text-sm text-gray-500 mt-0.5">Cari, urutkan, dan kelola tagihan user (klik tagihan untuk melihat detail transaksi)</p>
        </div>

        <div className="mb-4">
          {toolbarElement}
        </div>

        {displayedData.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <p className="text-gray-500 font-medium">Tidak ada tagihan cocok</p>
            <p className="text-sm text-gray-400 mt-1">Gunakan kata kunci pencarian lain.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {displayedData.map((t) => (
              <div key={t.id} className="border border-gray-100 rounded-xl mb-3 overflow-hidden shadow-sm">
                {/* Tagihan Row - Clickable */}
                <button
                  onClick={() => toggleTagihan(t.id)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50/50 transition text-left bg-gray-50/20"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${
                      t.status_tagihan === 'LUNAS' ? 'bg-green-500' :
                      t.status_tagihan === 'BELUM_BAYAR' ? 'bg-amber-500' :
                      'bg-red-500'
                    }`}></div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{formatPeriode(t.periode_iuran)}</p>
                      <p className="text-xs text-gray-400 mt-0.5 font-mono">ID: {t.id} | Jatuh tempo: {t.jatuh_tempo}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-800">{formatCurrency(t.total_terbayar)}</p>
                      <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold ${
                        t.status_tagihan === 'LUNAS' ? 'bg-green-100 text-green-700' :
                        t.status_tagihan === 'BELUM_BAYAR' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {t.status_tagihan.replace('_', ' ')}
                      </span>
                    </div>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${expandedTagihan[t.id] ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {/* Expanded Transaksi Detail */}
                {expandedTagihan[t.id] && (
                  <div className="bg-gray-50/80 px-6 pb-4 pt-2 border-t border-gray-100">
                    {t.transaksi.length === 0 ? (
                      <div className="py-6 text-center">
                        <p className="text-sm text-gray-400">Belum ada transaksi untuk tagihan ini.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">ID Transaksi</th>
                              <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Metode</th>
                              <th className="text-right py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nominal</th>
                              <th className="text-center py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                              <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Waktu Bayar</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {t.transaksi.map((trx) => (
                              <tr key={trx.id} className="hover:bg-white/60 transition">
                                <td className="py-3 px-3">
                                  <span className="text-xs font-mono text-blue-700 font-medium bg-blue-50 px-2 py-1 rounded">{trx.id}</span>
                                </td>
                                <td className="py-3 px-3">
                                  <span className="text-sm text-gray-700">{trx.nama_metode}</span>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <span className="text-sm font-semibold text-gray-800">{formatCurrency(trx.nominal_bayar)}</span>
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                                    trx.status_transaksi === 'SUCCESS' ? 'bg-green-100 text-green-700' :
                                    trx.status_transaksi === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                                    'bg-red-100 text-red-700'
                                  }`}>
                                    {trx.status_transaksi}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  <span className="text-xs text-gray-500">{trx.waktu_bayar || '-'}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
