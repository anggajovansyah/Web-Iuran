import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useTableToolbar } from '../../components/TableToolbar';

export default function AdminAuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterAction, setFilterAction] = useState('ALL');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await api.get('/audit-logs?limit=1000');
      setLogs(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(l => filterAction === 'ALL' || l.action === filterAction);

  const { displayedData, toolbarElement, SortButton } = useTableToolbar({
    data: filteredLogs,
    searchKeys: ['user_id', 'action', 'entity_id', 'keterangan', 'ip_address'],
    defaultSortKey: 'created_at',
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
        <h1 className="text-2xl font-bold text-gray-800">Audit Log Sistem</h1>
        <p className="text-sm text-gray-500">Catatan mutasi riwayat dan aktivitas sistem yang diamankan dan tidak dapat diubah.</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-5">
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="w-full sm:w-72">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Filter Jenis Aksi</label>
            <select 
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 p-2.5"
            >
              <option value="ALL">Semua Aksi</option>
              <option value="LOGIN">Login</option>
              <option value="REGISTER">Register</option>
              <option value="VERIFY_PAYMENT">Verifikasi Pembayaran</option>
              <option value="UPDATE_USER">Update User</option>
            </select>
          </div>
          <div className="flex-1">
            {/* The table search and pagination is handled below */}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-4">
        <div className="mb-4">
          {toolbarElement}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="created_at">Timestamp (WIB)</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="user_id">Aktor</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="action">Tipe Aksi</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="entity_id">Entitas</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="ip_address">IP Address</SortButton>
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <SortButton field="keterangan">Detail</SortButton>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayedData.map(log => (
                <tr key={log.id} className="hover:bg-gray-50 transition">
                  <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-sm font-medium text-gray-800">{log.user_id || 'System'}</span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-sm text-gray-600">{log.action}</span>
                  </td>
                  <td className="py-4 px-6">
                    {log.entity_id ? (
                      <span className="text-sm font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded">{log.entity_id}</span>
                    ) : '-'}
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-500">
                    {log.ip_address}
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-500 max-w-xs truncate" title={log.keterangan}>
                    {log.keterangan}
                  </td>
                </tr>
              ))}
              {displayedData.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-500">Tidak ada log audit.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
