import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import Swal from 'sweetalert2';
import { useTableToolbar } from '../../components/TableToolbar';

export default function AdminVerification() {
  const [transactions, setTransactions] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalNominal, setTotalNominal] = useState(0);

  // Filter
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterProvinsi, setFilterProvinsi] = useState('ALL');
  const [startMonth, setStartMonth] = useState('');
  const [endMonth, setEndMonth] = useState('');
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    fetchProvinces();
  }, []);

  useEffect(() => {
    fetchTransactions();
    fetchChartData();
  }, [filterStatus, filterProvinsi, startMonth, endMonth]);

  const fetchProvinces = async () => {
    try {
      const res = await api.get('/wilayah/provinsi');
      setProvinces(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus !== 'ALL') params.status_transaksi = filterStatus;
      if (filterProvinsi !== 'ALL') params.id_provinsi = filterProvinsi;
      if (startMonth) params.start_periode = parseInt(startMonth.replace('-', ''));
      if (endMonth) params.end_periode = parseInt(endMonth.replace('-', ''));

      const res = await api.get('/transaksi', { params });
      setTransactions(res.data.data || []);
      setTotalNominal(res.data.total_nominal || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchChartData = async () => {
    try {
      const params = {};
      if (filterProvinsi !== 'ALL') params.id_provinsi = filterProvinsi;
      if (startMonth) params.start_periode = parseInt(startMonth.replace('-', ''));
      if (endMonth) params.end_periode = parseInt(endMonth.replace('-', ''));

      const res = await api.get('/admin/monthly-contributions', { params });
      setChartData(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch chart data:', err);
    }
  };

  const handleVerify = async (id, status) => {
    try {
      const result = await Swal.fire({
        title: status === 'SUCCESS' ? 'Verifikasi Pembayaran?' : 'Tolak Pembayaran?',
        text: status === 'SUCCESS' ? 'Tagihan akan ditandai LUNAS.' : 'Transaksi ini akan dibatalkan.',
        icon: status === 'SUCCESS' ? 'question' : 'warning',
        showCancelButton: true,
        confirmButtonColor: status === 'SUCCESS' ? '#16a34a' : '#dc2626',
        confirmButtonText: status === 'SUCCESS' ? 'Ya, Verifikasi' : 'Ya, Tolak',
      });

      if (result.isConfirmed) {
        await api.put(`/transaksi/${id}/verifikasi`, { status_transaksi: status });
        Swal.fire('Berhasil!', `Transaksi berhasil di${status === 'SUCCESS' ? 'verifikasi' : 'tolak'}.`, 'success');
        fetchTransactions();
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.detail || 'Terjadi kesalahan', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatRp = (val) => `Rp ${(val || 0).toLocaleString('id-ID')}`;

  const formatPeriodeShort = (periode) => {
    if (!periode) return '-';
    const str = periode.toString();
    if (str.length !== 6) return str;
    const monthsShort = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
    const year = str.substring(2, 4);
    const monthIdx = parseInt(str.substring(4, 6)) - 1;
    return `${monthsShort[monthIdx]} '${year}`;
  };

  // Reusable TableToolbar integration
  const { displayedData, toolbarElement, SortButton } = useTableToolbar({
    data: transactions,
    searchKeys: ['user_id', 'nama_user', 'id', 'nominal_bayar'],
    defaultSortKey: 'waktu_bayar',
    defaultSortDir: 'desc',
  });

  // Calculate insights
  const insights = useMemo(() => {
    if (chartData.length === 0) return null;
    const total = chartData.reduce((sum, d) => sum + d.total, 0);
    const avg = total / chartData.length;
    const highest = [...chartData].sort((a, b) => b.total - a.total)[0];
    
    let trendText = "Stabil/Konsisten";
    let trendType = "neutral";
    if (chartData.length >= 2) {
      const last = chartData[chartData.length - 1].total;
      const prev = chartData[chartData.length - 2].total;
      if (prev > 0) {
        const diffPercent = ((last - prev) / prev) * 100;
        if (diffPercent > 0.5) {
          trendText = `Naik ${diffPercent.toFixed(1)}% vs bulan lalu`;
          trendType = "up";
        } else if (diffPercent < -0.5) {
          trendText = `Turun ${Math.abs(diffPercent).toFixed(1)}% vs bulan lalu`;
          trendType = "down";
        } else {
          trendText = "Stabil vs bulan lalu";
        }
      } else if (last > 0) {
        trendText = "Kenaikan baru dimulai";
        trendType = "up";
      }
    } else {
      trendText = "Data tidak cukup untuk tren";
    }

    return { total, avg, highest, trendText, trendType };
  }, [chartData]);

  // Max value in chart for scale
  const maxChartVal = useMemo(() => {
    if (chartData.length === 0) return 0;
    const max = Math.max(...chartData.map(d => d.total));
    return max > 0 ? max : 1000000;
  }, [chartData]);

  return (
    <div>
      <style>
        {`
          @media print {
            body * { visibility: hidden; }
            .print-area, .print-area * { visibility: visible; }
            .print-area { position: absolute; left: 0; top: 0; width: 100%; }
            .no-print { display: none !important; }
          }
        `}
      </style>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Verifikasi Kontribusi</h1>
          <p className="text-sm text-gray-500">Tinjau dan verifikasi pembayaran iuran yang masuk.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1 px-2.5 shadow-sm">
            <span className="text-xs font-semibold text-gray-500 mr-1">Rentang:</span>
            <input 
              type="month" 
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
              className="bg-transparent border-0 text-sm focus:ring-0 focus:outline-none p-1 w-32"
              title="Bulan Mulai"
            />
            <span className="text-gray-400 text-xs">-</span>
            <input 
              type="month" 
              value={endMonth}
              onChange={(e) => setEndMonth(e.target.value)}
              className="bg-transparent border-0 text-sm focus:ring-0 focus:outline-none p-1 w-32"
              title="Bulan Selesai"
            />
          </div>

          <select 
            value={filterProvinsi}
            onChange={(e) => setFilterProvinsi(e.target.value)}
            className="bg-white border border-gray-200 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 p-2.5 shadow-sm"
          >
            <option value="ALL">Semua Provinsi</option>
            {provinces.map(p => (
              <option key={p.id_provinsi} value={p.id_provinsi}>{p.nama_provinsi}</option>
            ))}
          </select>

          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-white border border-gray-200 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 p-2.5 shadow-sm"
          >
            <option value="ALL">Semua Status</option>
            <option value="PENDING">Menunggu Verifikasi (Pending)</option>
            <option value="SUCCESS">Berhasil (Success)</option>
            <option value="FAILED">Gagal/Ditolak (Failed)</option>
          </select>

          <button onClick={handlePrint} className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 transition">
            Cetak Laporan
          </button>
        </div>
      </div>

      {/* Insights Section */}
      {insights && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 no-print">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xl">
              💰
            </div>
            <div>
              <span className="text-xs text-gray-400 font-medium">Total Kontribusi</span>
              <p className="text-lg font-bold text-gray-800">{formatRp(insights.total)}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xl">
              📊
            </div>
            <div>
              <span className="text-xs text-gray-400 font-medium">Rata-rata Bulanan</span>
              <p className="text-lg font-bold text-gray-800">{formatRp(insights.avg)}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xl">
              👑
            </div>
            <div>
              <span className="text-xs text-gray-400 font-medium">Bulan Tertinggi</span>
              <p className="text-sm font-bold text-gray-800">{formatPeriodeShort(insights.highest.periode)}</p>
              <p className="text-xs text-purple-600 font-semibold">{formatRp(insights.highest.total)}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl ${
              insights.trendType === 'up' ? 'bg-green-50 text-green-600' :
              insights.trendType === 'down' ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-600'
            }`}>
              {insights.trendType === 'up' ? '📈' : insights.trendType === 'down' ? '📉' : '➖'}
            </div>
            <div>
              <span className="text-xs text-gray-400 font-medium">Analisis Tren</span>
              <p className={`text-sm font-bold ${
                insights.trendType === 'up' ? 'text-green-600' :
                insights.trendType === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>{insights.trendText}</p>
            </div>
          </div>
        </div>
      )}

      {/* Chart Section */}
      <div className="no-print bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
        <h3 className="text-sm font-bold text-gray-700 mb-6">Grafik Kontribusi Bulanan (Success)</h3>
        {chartData.length === 0 ? (
          <div className="flex items-center justify-center h-56 bg-gray-50 rounded-xl text-gray-400 text-sm">
            Tidak ada data kontribusi untuk rentang ini.
          </div>
        ) : (
          <div className="flex flex-col">
            <div className="flex items-stretch h-56 pt-2">
              {/* Y Axis Labels */}
              <div className="w-20 flex flex-col justify-between text-[10px] text-gray-400 text-right pr-3 select-none font-mono">
                <span>{formatRp(maxChartVal)}</span>
                <span>{formatRp(maxChartVal * 0.75)}</span>
                <span>{formatRp(maxChartVal * 0.50)}</span>
                <span>{formatRp(maxChartVal * 0.25)}</span>
                <span>Rp 0</span>
              </div>
              
              {/* Main Chart Area */}
              <div className="flex-1 relative border-l border-b border-gray-200">
                {/* Horizontal Dashed Gridlines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                  <div className="border-t border-dashed border-gray-100 w-full h-0"></div>
                  <div className="border-t border-dashed border-gray-100 w-full h-0"></div>
                  <div className="border-t border-dashed border-gray-100 w-full h-0"></div>
                  <div className="border-t border-dashed border-gray-100 w-full h-0"></div>
                  <div className="w-full h-0"></div>
                </div>
                
                {/* Bars Container */}
                <div className="absolute inset-0 flex items-end justify-around px-2 gap-2 sm:gap-4">
                  {chartData.map((d, index) => {
                    const percentage = maxChartVal > 0 ? (d.total / maxChartVal) * 100 : 0;
                    return (
                      <div key={index} className="flex-1 flex flex-col items-center group relative h-full justify-end max-w-[80px]">
                        {/* Interactive Tooltip */}
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-900/95 text-white text-xs py-2 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap z-20 pointer-events-none shadow-xl border border-gray-800">
                          <p className="font-semibold">{formatPeriodeShort(d.periode)}</p>
                          <p className="text-emerald-400 font-mono mt-0.5">{formatRp(d.total)}</p>
                        </div>
                        {/* Gradient Bar with Hover Effects */}
                        <div 
                          style={{ height: `${Math.max(percentage, 2)}%` }}
                          className="w-full bg-gradient-to-t from-blue-900 to-blue-600 rounded-t-md hover:from-blue-800 hover:to-blue-500 transition-all duration-300 relative cursor-pointer shadow-md"
                        >
                          <div className="absolute top-0 left-0 w-full h-1 bg-white/20 rounded-t-md"></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            
            {/* X Axis Labels */}
            <div className="flex pl-20 mt-2">
              <div className="flex-1 flex justify-around px-2 gap-2 sm:gap-4">
                {chartData.map((d, index) => (
                  <span key={index} className="flex-1 text-center text-[10px] md:text-xs text-gray-500 font-semibold truncate max-w-[80px]">
                    {formatPeriodeShort(d.periode)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="print-area bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
            <h3 className="text-sm font-bold text-gray-700">Laporan Transaksi</h3>
            <div className="text-right">
                <span className="text-xs text-gray-500 block">Total Nominal:</span>
                <span className="text-lg font-bold text-blue-900">{formatRp(totalNominal)}</span>
            </div>
        </div>

        <div className="no-print p-4 border-b border-gray-100 bg-white">
          {toolbarElement}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64 no-print">
            <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <SortButton field="waktu_bayar">Tanggal</SortButton>
                  </th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <SortButton field="nama_user">User</SortButton> / <SortButton field="id">ID Transaksi</SortButton>
                  </th>
                  <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <SortButton field="nominal_bayar">Nominal</SortButton>
                  </th>
                  <th className="text-center py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider no-print">Bukti</th>
                  <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {displayedData.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-12 text-gray-400">
                      Tidak ada transaksi yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  displayedData.map(trx => (
                    <tr key={trx.id} className="hover:bg-gray-50 transition">
                      <td className="py-4 px-6 text-sm text-gray-600">
                        {trx.waktu_bayar ? new Date(trx.waktu_bayar).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-sm font-semibold text-gray-800">{trx.nama_user || trx.user_id}</p>
                        <p className="text-xs font-mono text-blue-600 mt-0.5">{trx.id}</p>
                      </td>
                      <td className="py-4 px-6 text-right font-bold text-gray-800">
                        {formatRp(trx.nominal_bayar)}
                      </td>
                      <td className="py-4 px-6 text-center no-print">
                        {trx.bukti_transfer ? (
                          <a href={`http://localhost:8000/${trx.bukti_transfer}`} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center justify-center gap-1">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            Lihat
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right no-print">
                        {trx.status_transaksi === 'PENDING' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => handleVerify(trx.id, 'SUCCESS')} className="p-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition" title="Verifikasi">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </button>
                            <button onClick={() => handleVerify(trx.id, 'FAILED')} className="p-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition" title="Tolak">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ) : (
                          <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${trx.status_transaksi === 'SUCCESS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {trx.status_transaksi}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
