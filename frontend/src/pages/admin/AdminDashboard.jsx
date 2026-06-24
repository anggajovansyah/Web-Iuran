import { useState, useEffect } from 'react';
import api from '../../services/api';

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [summaryRes, logsRes] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/audit-logs?limit=5'),
      ]);
      setSummary(summaryRes.data.data);
      setAuditLogs(logsRes.data.data || []);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const stats = [
    {
      label: 'Total Users',
      value: summary?.total_users?.toLocaleString() || '0',
      sub: null,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      color: 'bg-blue-50',
    },
    {
      label: 'Total Contributions',
      value: `Rp ${(summary?.total_kontribusi || 0).toLocaleString('id-ID')}`,
      sub: null,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z" />
        </svg>
      ),
      color: 'bg-green-50',
    },
    {
      label: 'Pending Transactions',
      value: summary?.pending_transaksi?.toLocaleString() || '0',
      sub: 'Review Needed',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'bg-yellow-50',
    },
    {
      label: 'Completion Rate',
      value: `${summary?.persentase_lunas || 0}%`,
      sub: summary?.persentase_lunas >= 80 ? 'Excellent' : 'Needs Improvement',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      color: 'bg-purple-50',
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">National Summary Dashboard</h1>
          <p className="text-sm text-gray-500">Real-time oversight of national contribution funds and security alerts.</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
              <div className={`w-9 h-9 rounded-xl ${stat.color} flex items-center justify-center`}>
                {stat.icon}
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
            {stat.sub && (
              <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                stat.sub === 'Excellent' ? 'bg-green-100 text-green-700' :
                stat.sub === 'Review Needed' ? 'bg-yellow-100 text-yellow-700' :
                'bg-red-100 text-red-700'
              }`}>{stat.sub}</span>
            )}
          </div>
        ))}
      </div>

      {/* Top Contributors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Top 5 Contributors (This Month)</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-2 text-xs font-semibold text-gray-500 uppercase">User</th>
                  <th className="text-right py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Amount</th>
                </tr>
              </thead>
              <tbody>
                {summary?.top_users?.length === 0 ? (
                  <tr><td colSpan="2" className="text-center py-4 text-gray-400 text-sm">No data</td></tr>
                ) : (
                  summary?.top_users?.map((u, idx) => (
                    <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2 px-2">
                        <p className="text-sm font-medium text-gray-800">{u.nama}</p>
                        <p className="text-xs text-gray-500">{u.user_id}</p>
                      </td>
                      <td className="py-2 px-2 text-right text-sm font-bold text-green-600">
                        Rp {u.total.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Top 5 Regions (This Month)</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Region</th>
                  <th className="text-right py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Amount</th>
                </tr>
              </thead>
              <tbody>
                {summary?.top_regions?.length === 0 ? (
                  <tr><td colSpan="2" className="text-center py-4 text-gray-400 text-sm">No data</td></tr>
                ) : (
                  summary?.top_regions?.map((r, idx) => (
                    <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2 px-2">
                        <p className="text-sm font-medium text-gray-800">{r.kota || 'Unknown'}</p>
                      </td>
                      <td className="py-2 px-2 text-right text-sm font-bold text-blue-600">
                        Rp {r.total.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Audit Trail */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">Critical Audit Trail</h2>
          <a href="/admin/audit-log" className="text-sm text-blue-700 hover:text-blue-800 font-medium flex items-center gap-1">
            View Full Log
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Timestamp</th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Administrator</th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Entity</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-6 text-gray-400 text-sm">No audit logs yet</td></tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                    <td className="py-3 px-2 text-sm text-gray-600">{new Date(log.created_at).toLocaleString('id-ID')}</td>
                    <td className="py-3 px-2 text-sm text-gray-700 font-medium">{log.user_id || 'System'}</td>
                    <td className="py-3 px-2 text-sm text-gray-600">{log.action}</td>
                    <td className="py-3 px-2 text-sm text-gray-600">{log.entity_name}</td>
                    <td className="py-3 px-2 text-right">
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        Success
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
