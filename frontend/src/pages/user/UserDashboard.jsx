import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

export default function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [latestTagihan, setLatestTagihan] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [contributors, setContributors] = useState([]);
  const [totalContributed, setTotalContributed] = useState(0);
  const [quickAmount, setQuickAmount] = useState('');
  const [quickAmountsList, setQuickAmountsList] = useState([100000, 250000, 500000, 1000000]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/quick-pay-options');
      if (res.data.success && res.data.data) {
        const options = res.data.data.map(opt => opt.nominal);
        setQuickAmountsList(options);
      }
    } catch (err) {
      console.error('Failed to load quick pay options:', err);
    }
  };

  const fetchData = async () => {
    try {
      const [tagihanRes, trxRes, contribRes] = await Promise.all([
        api.get('/tagihan/me'),
        api.get('/transaksi/history'),
        api.get('/top-contributors?scope=national&limit=5'),
      ]);

      const tagihanList = tagihanRes.data.data || [];
      const unpaid = [...tagihanList].reverse().find(t => t.status_tagihan !== 'LUNAS');
      setLatestTagihan(unpaid || null);

      // Calculate total contributed
      const total = tagihanList
        .filter(t => t.status_tagihan === 'LUNAS')
        .reduce((sum, t) => sum + (t.total_terbayar || 0), 0);
      setTotalContributed(total);

      setTransactions(trxRes.data.data || []);
      setContributors(contribRes.data.data || []);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPay = () => {
    const amount = parseInt(quickAmount.replace(/\D/g, ''));
    if (amount > 0 && latestTagihan) {
      navigate('/user/payment', { state: { amount, tagihanId: latestTagihan.id } });
    } else if (!latestTagihan) {
      navigate('/user/payment');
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
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // Find user's rank
  const userRank = contributors.find(c => c.user_id === user?.id);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Top Section: Hero + Quick Payment + Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        {/* Hero Banner */}
        <div className="lg:col-span-2 bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 rounded-2xl p-6 text-white relative overflow-hidden">
          {/* Background pattern */}
          <div className="absolute right-0 top-0 w-48 h-48 opacity-10">
            <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M100 0L200 100L100 200L0 100L100 0Z" fill="white"/>
            </svg>
          </div>

          <span className="inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-medium mb-3 backdrop-blur-sm">
            ID: {user?.id || '---'}
          </span>
          <h1 className="text-2xl font-bold mb-2">Welcome Back, Citizen</h1>
          <p className="text-blue-200 text-sm mb-5 max-w-md">
            Your contributions empower our nation's progress. Track your impact and help build a stronger future today.
          </p>
          <button
            onClick={() => navigate('/user/payment')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-blue-900 rounded-xl text-sm font-semibold hover:bg-blue-50 transition-all shadow-lg"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Make Contribution
          </button>
        </div>

        {/* Right Column: Stats */}
        <div className="flex flex-col gap-4">
          {/* Total Contributed */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-xs uppercase tracking-widest text-gray-400 mb-1">Total Contributed</p>
            <p className="text-2xl font-bold text-green-600">{formatRp(totalContributed)}</p>
            <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              Active Contributor
            </p>
          </div>

          {/* Current Rank */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-xs uppercase tracking-widest text-gray-400 mb-1">Current Rank</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-blue-900">#{userRank?.rank || '--'}</span>
              <span className="text-sm text-gray-500">{user?.id_kota ? `in ${user.id_kota}` : 'National'}</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">National Contributors</p>
          </div>
        </div>
      </div>

      {/* Bottom Section: Quick Pay + History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Quick Pay */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <h2 className="text-lg font-bold text-gray-800">Quick Pay</h2>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-3">
            {quickAmountsList.map(amt => (
              <button
                key={amt}
                onClick={() => setQuickAmount(amt.toString())}
                className={`py-2.5 rounded-xl text-sm font-medium border transition-all ${
                  quickAmount === amt.toString()
                    ? 'border-blue-900 bg-blue-50 text-blue-900'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                Rp {amt >= 1000000 ? `${amt / 1000000}M` : `${amt / 1000}k`}
              </button>
            ))}
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-600 mb-1">Other Amount</label>
            <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
              <span className="px-3 text-gray-400 text-sm bg-gray-50 py-2.5 border-r border-gray-200">Rp</span>
              <input
                type="text"
                value={quickAmount ? parseInt(quickAmount).toLocaleString('id-ID') : ''}
                onChange={(e) => setQuickAmount(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter amount"
                className="flex-1 px-3 py-2.5 text-sm focus:outline-none"
              />
            </div>
          </div>

          <button
            onClick={handleQuickPay}
            disabled={!quickAmount || parseInt(quickAmount) <= 0}
            className="w-full py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            Process Payment
          </button>
        </div>

        {/* Contribution History */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800">Contribution History</h2>
            <button
              onClick={() => navigate('/user/transactions')}
              className="text-sm text-blue-700 hover:text-blue-800 font-medium flex items-center gap-1"
            >
              View All
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Transaction ID</th>
                  <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-right py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-gray-400 text-sm">
                      No transactions yet. Make your first contribution!
                    </td>
                  </tr>
                ) : (
                  transactions.slice(0, 5).map(trx => (
                    <tr key={trx.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                      <td className="py-3 px-2 text-sm text-gray-600">
                        {trx.waktu_bayar ? new Date(trx.waktu_bayar).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
                      </td>
                      <td className="py-3 px-2">
                        <span className="text-sm font-mono text-blue-700 font-medium">{trx.id}</span>
                      </td>
                      <td className="py-3 px-2">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                          trx.status_transaksi === 'SUCCESS' ? 'bg-green-100 text-green-700' :
                          trx.status_transaksi === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {trx.status_transaksi === 'SUCCESS' ? 'COMPLETED' : trx.status_transaksi}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right text-sm font-semibold text-gray-800">
                        {formatRp(trx.nominal_bayar)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pending Tagihan Alert */}
      {latestTagihan && (
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-yellow-800 text-sm">Pending Dues — {formatPeriode(latestTagihan.periode_iuran)}</h3>
            <p className="text-xs text-yellow-600 mt-1">
              Due date: {latestTagihan.jatuh_tempo} • Status: {latestTagihan.status_tagihan}
            </p>
          </div>
          <button
            onClick={() => navigate('/user/payment', { state: { tagihanId: latestTagihan.id } })}
            className="px-4 py-2 bg-yellow-600 text-white rounded-xl text-sm font-semibold hover:bg-yellow-700 transition"
          >
            Pay Now
          </button>
        </div>
      )}
    </div>
  );
}
