import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import Swal from 'sweetalert2';

export default function PaymentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Data
  const [tagihanList, setTagihanList] = useState([]);
  const [selectedTagihanId, setSelectedTagihanId] = useState(location.state?.tagihanId || '');
  const [metodePembayaran, setMetodePembayaran] = useState([]);
  const [isAllPaid, setIsAllPaid] = useState(false);

  // Form state
  const [amount, setAmount] = useState(location.state?.amount?.toString() || '');
  const [selectedMetode, setSelectedMetode] = useState('');
  const [buktiFile, setBuktiFile] = useState(null);

  const [quickAmountsList, setQuickAmountsList] = useState([
    { label: '100k', value: 100000 },
    { label: '250k', value: 250000 },
    { label: '500k', value: 500000 },
    { label: '1M', value: 1000000 },
  ]);

  useEffect(() => {
    if (!user?.id_provinsi) {
      Swal.fire({
        icon: 'warning',
        title: 'Lengkapi Profil',
        text: 'Anda harus melengkapi data Provinsi terlebih dahulu sebelum bisa melakukan pembayaran.',
        confirmButtonText: 'Ke Profil Saya',
        allowOutsideClick: false,
      }).then(() => {
        navigate('/user/profile');
      });
      return;
    }
    fetchData();
    fetchSettings();
  }, [user, navigate]);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/quick-pay-options');
      if (res.data.success && res.data.data) {
        const options = res.data.data.map(opt => ({
          label: opt.label || (opt.nominal >= 1000000 ? `${opt.nominal / 1000000}M` : `${opt.nominal / 1000}k`),
          value: opt.nominal
        }));
        setQuickAmountsList(options);
      }
    } catch (err) {
      console.error('Failed to load quick pay options:', err);
    }
  };

  const fetchData = async () => {
    try {
      const [tagihanRes, metodeRes] = await Promise.all([
        api.get('/tagihan/me'),
        api.get('/metode-pembayaran'),
      ]);
      const list = tagihanRes.data.data || [];
      setTagihanList(list);
      
      const unpaid = [...list].reverse().find(t => t.status_tagihan !== 'LUNAS');
      if (unpaid) {
        setSelectedTagihanId(unpaid.id);
        setIsAllPaid(false);
      } else {
        setSelectedTagihanId('');
        setIsAllPaid(true);
      }
      setMetodePembayaran(metodeRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  };

  const formatRp = (val) => `Rp ${(parseInt(val) || 0).toLocaleString('id-ID')}`;

  const formatPeriode = (periode) => {
    if (!periode) return '-';
    const str = periode.toString();
    if (str.length !== 6) return str;
    const year = str.substring(0, 4);
    const monthStr = str.substring(4, 6);
    const date = new Date(year, parseInt(monthStr) - 1, 1);
    return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  };

  const handleSubmit = async () => {
    if (!selectedTagihanId) {
      Swal.fire('Error', 'Silakan pilih periode tagihan terlebih dahulu.', 'error');
      return;
    }
    if (!amount || parseInt(amount) <= 0) {
      Swal.fire('Error', 'Nominal harus lebih dari 0.', 'error');
      return;
    }
    if (!selectedMetode) {
      Swal.fire('Error', 'Pilih metode pembayaran.', 'error');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('metode_id', selectedMetode);
      formData.append('nominal_bayar', parseInt(amount));
      if (buktiFile) {
        formData.append('bukti_transfer', buktiFile);
      }

      await api.post(`/tagihan/${selectedTagihanId}/bayar`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      Swal.fire({
        icon: 'success',
        title: 'Pembayaran Berhasil Diajukan!',
        text: 'Menunggu verifikasi admin. Anda akan diarahkan ke halaman transaksi.',
        confirmButtonColor: '#1e3a5f',
      }).then(() => {
        navigate('/user/transactions');
      });
    } catch (err) {
      Swal.fire('Error', err.response?.data?.detail || 'Gagal mengirim pembayaran.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const selectedMetodeObj = metodePembayaran.find(m => m.id === selectedMetode);

  if (loadingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const metodeIcons = {
    'MP_TRANSFER': (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
      </svg>
    ),
    'MP_VIRTUAL': (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
    'MP_EWALLET': (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z" />
      </svg>
    ),
    'MP_QRIS': (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
      </svg>
    ),
  };

  const activeTagihan = tagihanList.find(t => t.id === selectedTagihanId);

  if (isAllPaid) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-200">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Semua Tagihan Lunas</h2>
          <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
            Semua kewajiban kontribusi iuran Anda hingga bulan ini telah terbayar lunas. Terima kasih atas partisipasi aktif Anda dalam membangun masa depan daerah yang lebih baik!
          </p>
          <button 
            onClick={() => navigate('/user/dashboard')}
            className="px-6 py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 transition"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate('/user/dashboard')} className="flex items-center gap-2 text-gray-600 hover:text-gray-800 text-sm font-medium transition">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Cancel
        </button>
        <h1 className="text-lg font-bold text-blue-900">Make Contribution</h1>
      </div>

      {/* Stepper */}
      <div className="bg-blue-50 rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          {[
            { num: 1, label: 'Amount' },
            { num: 2, label: 'Payment' },
            { num: 3, label: 'Review' },
          ].map((s, i) => (
            <div key={s.num} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  step > s.num ? 'bg-green-500 text-white' :
                  step === s.num ? 'bg-blue-900 text-white' :
                  'bg-gray-200 text-gray-500'
                }`}>
                  {step > s.num ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : s.num}
                </div>
                <span className={`text-xs mt-1 font-medium ${step === s.num ? 'text-blue-900' : 'text-gray-500'}`}>{s.label}</span>
              </div>
              {i < 2 && (
                <div className="flex-1 h-0.5 bg-gray-200 mx-3">
                  <div className={`h-full transition-all duration-300 ${step > s.num ? 'bg-blue-900 w-full' : 'w-0'}`}></div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Content Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">

        {/* STEP 1: Select Amount */}
        {step === 1 && (
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Select Period & Amount</h2>
            <p className="text-sm text-gray-500 mb-6">Choose the billing period and the amount you wish to contribute.</p>

            <label className="block text-sm font-semibold text-gray-700 mb-2">Periode Tagihan (Terkunci)</label>
            <div className="mb-6">
              <div className="w-full px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl font-bold text-blue-900 flex items-center justify-between">
                <span>{activeTagihan ? formatPeriode(activeTagihan.periode_iuran) : '-'}</span>
                <span className="text-xs uppercase px-2.5 py-1 bg-yellow-100 text-yellow-800 rounded-full font-semibold">
                  Wajib Dibayar
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Sistem mengunci pembayaran ke periode tertua yang belum lunas agar tertib administrasi.
              </p>
            </div>

            <label className="block text-sm font-semibold text-gray-700 mb-2">Contribution Amount (IDR)</label>
            <div className="flex items-center border-2 border-gray-200 rounded-xl overflow-hidden mb-4 focus-within:border-blue-500 transition">
              <span className="px-4 py-3 text-gray-400 font-medium bg-gray-50 border-r border-gray-200">Rp</span>
              <input
                type="text"
                value={amount ? parseInt(amount).toLocaleString('id-ID') : ''}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                className="flex-1 px-4 py-3 text-lg font-bold text-right focus:outline-none"
                placeholder="0"
              />
            </div>

            <label className="block text-sm font-semibold text-gray-700 mb-2">Quick Select</label>
            <div className="grid grid-cols-4 gap-3 mb-6">
              {quickAmountsList.map(qa => (
                <button
                  key={qa.value}
                  onClick={() => setAmount(qa.value.toString())}
                  className={`py-3 rounded-xl text-sm font-semibold border-2 transition-all ${
                    parseInt(amount) === qa.value
                      ? 'border-blue-900 bg-blue-50 text-blue-900'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {qa.label}
                </button>
              ))}
            </div>

            <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-gray-400 text-xs">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Secure Transaction
              </div>
              <button
                onClick={() => setStep(2)}
                disabled={!amount || parseInt(amount) <= 0}
                className="px-6 py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-2"
              >
                Next: Payment Method
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Payment Method */}
        {step === 2 && (
          <div className="p-6">
            {/* Amount summary */}
            <div className="flex items-center gap-3 bg-blue-50 rounded-xl p-4 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-xs uppercase tracking-widest text-gray-400">Contribution Amount</p>
                <p className="text-lg font-bold text-gray-800">IDR {parseInt(amount).toLocaleString('id-ID')}</p>
              </div>
              <button onClick={() => setStep(1)} className="text-sm text-blue-700 font-medium hover:text-blue-800">Edit</button>
            </div>

            <h2 className="text-xl font-bold text-gray-800 mb-1">Select Payment Method</h2>
            <p className="text-sm text-gray-500 mb-5">Choose how you'd like to make your contribution.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {metodePembayaran.map(m => (
                <button
                  key={m.id}
                  onClick={() => setSelectedMetode(m.id)}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    selectedMetode === m.id
                      ? 'border-blue-900 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    {selectedMetode === m.id && (
                      <div className="w-5 h-5 rounded-full bg-blue-900 flex items-center justify-center flex-shrink-0">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                    {selectedMetode !== m.id && (
                      <div className="w-5 h-5 rounded-full border-2 border-gray-300 flex-shrink-0"></div>
                    )}
                    <div className="text-blue-900">
                      {metodeIcons[m.id] || metodeIcons['MP_TRANSFER']}
                    </div>
                    <span className="font-semibold text-gray-800 text-sm">{m.nama_metode}</span>
                  </div>
                  <p className="text-xs text-gray-500 ml-8">{m.instruksi?.substring(0, 60) || 'Payment method available.'}</p>
                  {m.biaya_admin > 0 && (
                    <span className="inline-block ml-8 mt-1 text-xs text-gray-400">Admin fee: Rp {m.biaya_admin.toLocaleString('id-ID')}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 text-gray-600 hover:text-gray-800 text-sm font-medium transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!selectedMetode}
                className="px-6 py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-2"
              >
                Next: Review
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Review & Confirm */}
        {step === 3 && (
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Review & Confirm</h2>
            <p className="text-sm text-gray-500 mb-6">Please review the details below before submitting your contribution.</p>

            <div className="bg-gray-50 rounded-xl p-5 mb-5 space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Contribution Amount</span>
                <span className="text-sm font-bold text-gray-800">{formatRp(amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Payment Method</span>
                <span className="text-sm font-semibold text-gray-800">{selectedMetodeObj?.nama_metode || '-'}</span>
              </div>
              {selectedMetodeObj?.biaya_admin > 0 && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Admin Fee</span>
                  <span className="text-sm text-gray-600">{formatRp(selectedMetodeObj.biaya_admin)}</span>
                </div>
              )}
              <div className="border-t border-gray-200 pt-3 flex justify-between">
                <span className="text-sm font-semibold text-gray-700">Total</span>
                <span className="text-lg font-bold text-blue-900">
                  {formatRp(parseInt(amount) + (selectedMetodeObj?.biaya_admin || 0))}
                </span>
              </div>
              {selectedTagihanId && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Billing Period</span>
                  <span className="text-sm font-medium text-gray-800">
                    {formatPeriode(tagihanList.find(t => t.id === selectedTagihanId)?.periode_iuran)}
                  </span>
                </div>
              )}
            </div>

            {/* Upload Bukti Transfer */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Payment Proof</label>
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:border-blue-300 transition cursor-pointer"
                onClick={() => document.getElementById('bukti-upload').click()}
              >
                {buktiFile ? (
                  <div className="flex items-center justify-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm text-gray-700 font-medium">{buktiFile.name}</span>
                    <button onClick={(e) => { e.stopPropagation(); setBuktiFile(null); }} className="text-red-500 hover:text-red-700 ml-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mx-auto text-gray-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-sm text-gray-500">Click to upload transfer receipt</p>
                    <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 5MB</p>
                  </>
                )}
                <input
                  id="bukti-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setBuktiFile(e.target.files[0] || null)}
                />
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
              <button onClick={() => setStep(2)} className="flex items-center gap-2 text-gray-600 hover:text-gray-800 text-sm font-medium transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="px-6 py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition flex items-center gap-2"
              >
                {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
                {loading ? 'Processing...' : 'Submit Payment'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
