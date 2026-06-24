import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useTableToolbar } from '../../components/TableToolbar';

export default function TransactionHistory() {
  const [transactions, setTransactions] = useState([]);
  const [tagihan, setTagihan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' or 'history'

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [trxRes, tagihanRes] = await Promise.all([
        api.get('/transaksi/history'),
        api.get('/tagihan/me')
      ]);
      setTransactions(trxRes.data.data || []);
      setTagihan(tagihanRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatRp = (val) => `Rp ${(val || 0).toLocaleString('id-ID')}`;

  const formatPeriode = (periode) => {
    if (!periode) return '-';
    const str = periode.toString();
    if (str.length !== 6) return str;
    const year = str.substring(0, 4);
    const monthStr = str.substring(4, 6);
    const date = new Date(year, parseInt(monthStr) - 1, 1);
    return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  };

  // Summary (billing period list) TableToolbar Hook
  const summaryToolbar = useTableToolbar({
    data: tagihan,
    searchKeys: ['id', 'periode_iuran', 'status_tagihan', 'total_terbayar', 'jatuh_tempo'],
    defaultSortKey: 'periode_iuran',
    defaultSortDir: 'desc',
  });

  // History (all successful/pending transactions) TableToolbar Hook
  const historyToolbar = useTableToolbar({
    data: transactions,
    searchKeys: ['id', 'tagihan_id', 'nominal_bayar', 'status_transaksi', 'waktu_bayar'],
    defaultSortKey: 'waktu_bayar',
    defaultSortDir: 'desc',
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Riwayat & Ringkasan Kontribusi</h1>
        <p className="text-sm text-gray-500">Lihat riwayat per transaksi atau ringkasan total per bulan.</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-xl mb-6 max-w-md">
        <button
          onClick={() => setActiveTab('summary')}
          className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${
            activeTab === 'summary' ? 'bg-white text-blue-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Ringkasan per Bulan
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${
            activeTab === 'history' ? 'bg-white text-blue-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Semua Transaksi
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-5">
        {activeTab === 'summary' ? (
          <div>
            <div className="mb-4">
              {summaryToolbar.toolbarElement}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <summaryToolbar.SortButton field="periode_iuran">Periode</summaryToolbar.SortButton>
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <summaryToolbar.SortButton field="id">ID Tagihan</summaryToolbar.SortButton>
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <summaryToolbar.SortButton field="status_tagihan">Status</summaryToolbar.SortButton>
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <summaryToolbar.SortButton field="jatuh_tempo">Jatuh Tempo</summaryToolbar.SortButton>
                    </th>
                    <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <summaryToolbar.SortButton field="total_terbayar">Total Terbayar</summaryToolbar.SortButton>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {summaryToolbar.displayedData.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-12 text-gray-400">
                        <p className="font-medium text-gray-600">Tidak ada data tagihan</p>
                      </td>
                    </tr>
                  ) : (
                    summaryToolbar.displayedData.map(t => (
                      <tr key={t.id} className="hover:bg-gray-50 transition">
                        <td className="py-4 px-6 text-sm font-semibold text-gray-800">
                          {formatPeriode(t.periode_iuran)}
                        </td>
                        <td className="py-4 px-6 text-sm font-mono text-gray-500">
                          {t.id}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                            t.status_tagihan === 'LUNAS' ? 'bg-green-100 text-green-700' :
                            t.status_tagihan === 'TUNGGAKAN' ? 'bg-red-100 text-red-700' :
                            'bg-yellow-100 text-yellow-700'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              t.status_tagihan === 'LUNAS' ? 'bg-green-500' :
                              t.status_tagihan === 'TUNGGAKAN' ? 'bg-red-500' :
                              'bg-yellow-500'
                            }`}></span>
                            {t.status_tagihan === 'BELUM_BAYAR' ? 'BELUM LUNAS' : t.status_tagihan}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600">
                          {t.jatuh_tempo ? new Date(t.jatuh_tempo).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
                        </td>
                        <td className="py-4 px-6 text-right font-bold text-blue-900">
                          {formatRp(t.total_terbayar)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-4">
              {historyToolbar.toolbarElement}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <historyToolbar.SortButton field="waktu_bayar">Tanggal</historyToolbar.SortButton>
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <historyToolbar.SortButton field="id">ID Transaksi</historyToolbar.SortButton>
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <historyToolbar.SortButton field="status_transaksi">Status</historyToolbar.SortButton>
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Metode</th>
                    <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <historyToolbar.SortButton field="nominal_bayar">Nominal</historyToolbar.SortButton>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {historyToolbar.displayedData.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-12 text-gray-400">
                        <p className="font-medium text-gray-600">Tidak ada transaksi ditemukan</p>
                        <p className="text-sm">Anda belum melakukan pembayaran apapun.</p>
                      </td>
                    </tr>
                  ) : (
                    historyToolbar.displayedData.map(trx => (
                      <tr key={trx.id} className="hover:bg-gray-50 transition">
                        <td className="py-4 px-6 text-sm text-gray-600">
                          {trx.waktu_bayar ? new Date(trx.waktu_bayar).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm font-mono text-blue-700 font-medium">{trx.id}</span>
                          {trx.tagihan_id && <p className="text-xs text-gray-400 mt-0.5">Ref: {trx.tagihan_id}</p>}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                            trx.status_transaksi === 'SUCCESS' ? 'bg-green-100 text-green-700' :
                            trx.status_transaksi === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              trx.status_transaksi === 'SUCCESS' ? 'bg-green-500' :
                              trx.status_transaksi === 'PENDING' ? 'bg-yellow-500' :
                              'bg-red-500'
                            }`}></span>
                            {trx.status_transaksi}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600">
                          {trx.metode_pembayaran?.nama_metode || trx.metode_id || '-'}
                        </td>
                        <td className="py-4 px-6 text-right font-bold text-gray-800">
                          {formatRp(trx.nominal_bayar)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
