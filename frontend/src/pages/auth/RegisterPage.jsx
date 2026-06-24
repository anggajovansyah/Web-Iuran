import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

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
  if (!val) return 'NIK wajib diisi.';
  if (!/^\d+$/.test(val)) return 'NIK harus berupa angka.';
  if (val.length !== 16) return 'NIK harus 16 digit.';
  return '';
};

const validateNoWhatsapp = (val) => {
  if (!val) return 'No. WhatsApp wajib diisi.';
  if (!/^\d+$/.test(val)) return 'No. WhatsApp harus berupa angka.';
  return '';
};

const filterNumericOnly = (val) => val.replace(/[^0-9]/g, '');

// Inline Error Component
const FieldError = ({ message }) => message ? (
  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
    {message}
  </p>
) : null;

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    nama_lengkap: '', nik: '', email: '', username: '', password: '',
    no_whatsapp: '', alamat: '',
    id_provinsi: '', id_kota: '',
  });
  const [provinsiList, setProvinsiList] = useState([]);
  const [kotaList, setKotaList] = useState([]);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/wilayah/provinsi').then(res => setProvinsiList(res.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (formData.id_provinsi) {
      api.get(`/wilayah/provinsi/${formData.id_provinsi}/kota`).then(res => setKotaList(res.data.data || [])).catch(() => {});
    } else {
      setKotaList([]);
    }
  }, [formData.id_provinsi]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;

    // Filter numeric-only fields
    if (name === 'nik' || name === 'no_whatsapp') {
      processedValue = filterNumericOnly(value);
    }

    setFormData({ ...formData, [name]: processedValue });
    // Clear individual field error on change
    setFieldErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateStep1 = () => {
    const errors = {};
    
    const nameErr = validateNamaLengkap(formData.nama_lengkap);
    if (nameErr) errors.nama_lengkap = nameErr;

    const nikErr = validateNik(formData.nik);
    if (nikErr) errors.nik = nikErr;

    const emailErr = validateEmail(formData.email);
    if (emailErr) errors.email = emailErr;

    const waErr = validateNoWhatsapp(formData.no_whatsapp);
    if (waErr) errors.no_whatsapp = waErr;

    if (!formData.alamat) errors.alamat = 'Alamat wajib diisi.';
    if (!formData.id_provinsi) errors.id_provinsi = 'Provinsi wajib dipilih.';
    if (!formData.id_kota) errors.id_kota = 'Kota/Kabupaten wajib dipilih.';

    return errors;
  };

  const handleNextStep = () => {
    const errors = validateStep1();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Data Belum Valid',
        text: 'Harap perbaiki semua kesalahan input sebelum melanjutkan.',
        confirmButtonColor: '#1e3a5f'
      });
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate step 2
    const errors = {};
    if (!formData.username) errors.username = 'Username wajib diisi.';
    if (!formData.password) errors.password = 'Password wajib diisi.';
    else if (formData.password.length < 6) errors.password = 'Password minimal 6 karakter.';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const result = await register(formData);
      setSuccess(result);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registrasi gagal.');
    } finally {
      setLoading(false);
    }
  };

  // Success screen (matches image.png - Welcome to the System)
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 max-w-md w-full text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Welcome to the System</h1>
          <p className="text-gray-500 text-sm mb-6">Your email has been successfully verified. Your account is now active and ready to use.</p>

          <div className="bg-blue-900 text-white rounded-xl p-5 mb-6">
            <p className="text-xs uppercase tracking-widest text-blue-300 mb-1">Your System ID</p>
            <p className="text-2xl font-bold">{success.id}</p>
            <p className="text-xs text-blue-300 mt-1">Please save this ID for future reference and official correspondence.</p>
          </div>

          <div className="text-left mb-6">
            <h3 className="font-semibold text-gray-700 mb-3 border-b pb-2">Account Summary</h3>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500 text-sm">Status</span>
              <span className="text-green-600 text-sm font-medium flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span> Active
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500 text-sm">Verification Date</span>
              <span className="text-gray-800 text-sm font-medium">Today</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-gray-500 text-sm">Role</span>
              <span className="text-gray-800 text-sm font-medium">Contributor</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/login')}
            className="w-full py-3 bg-blue-900 text-white rounded-xl font-semibold hover:bg-blue-800 transition flex items-center justify-center gap-2"
          >
            Go to Dashboard
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 py-8">
      <div className="w-full max-w-4xl flex gap-8 px-4">
        {/* Left - Info Panel */}
        <div className="hidden md:flex flex-col flex-1 justify-center">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-blue-900 text-white flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-blue-900">National Contribution</h2>
              <p className="text-xs text-gray-500">System KF-01 Governance Portal</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Citizen Registration</h3>
            <p className="text-sm text-gray-500 mb-4">
              Register to fulfill your national contribution duty. This secure portal ensures your financial
              records are managed with institutional transparency and efficiency.
            </p>
            <div className="flex items-center gap-2 text-blue-700 text-sm font-medium mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Secure Institutional Encryption
            </div>
            <div className="flex items-center gap-2 text-blue-700 text-sm font-medium">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Automated Contribution Ledger
            </div>
          </div>

          <div className="bg-white rounded-2xl border-l-4 border-blue-900 p-5">
            <p className="text-xs uppercase tracking-widest text-gray-400 mb-1">Your Future System Identity</p>
            <p className="text-3xl font-bold text-gray-800">
              {formData.id_kota || '---'}/{new Date().getFullYear()}/---
            </p>
            <p className="text-xs text-gray-400 mt-1">Your unique identifier will be finalized upon successful province selection and registration.</p>
          </div>
        </div>

        {/* Right - Form */}
        <div className="flex-1">
          {/* Progress bar */}
          <div className="bg-blue-50 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step >= 1 ? 'bg-blue-900 text-white' : 'bg-gray-200 text-gray-500'}`}>1</div>
                <span className="text-xs mt-1 font-medium text-gray-600">Info</span>
              </div>
              <div className="flex-1 h-0.5 bg-gray-200 mx-2"><div className={`h-full transition-all ${step >= 2 ? 'bg-blue-900 w-full' : 'w-0'}`}></div></div>
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step >= 2 ? 'bg-blue-900 text-white' : 'bg-gray-200 text-gray-500'}`}>2</div>
                <span className="text-xs mt-1 font-medium text-gray-600">Account</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
            )}

            <form onSubmit={handleSubmit}>
              {step === 1 && (
                <>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">Personal Information</h3>
                  <p className="text-sm text-gray-500 mb-5">Please enter your legal name and contact details.</p>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                      <input name="nama_lengkap" value={formData.nama_lengkap} onChange={handleChange}
                        className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.nama_lengkap ? 'border-red-400' : 'border-gray-200'}`}
                        placeholder="Nama lengkap (tanpa angka)" required />
                      <FieldError message={fieldErrors.nama_lengkap} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">NIK (ID Number)</label>
                      <input name="nik" value={formData.nik} onChange={handleChange}
                        className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.nik ? 'border-red-400' : 'border-gray-200'}`}
                        placeholder="16 digit angka" maxLength="16" inputMode="numeric" />
                      <FieldError message={fieldErrors.nik} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <input name="email" type="email" value={formData.email} onChange={handleChange}
                          className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.email ? 'border-red-400' : 'border-gray-200'}`}
                          placeholder="email@domain.com" required />
                        <FieldError message={fieldErrors.email} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">No. WhatsApp</label>
                        <input name="no_whatsapp" type="text" value={formData.no_whatsapp} onChange={handleChange}
                          className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.no_whatsapp ? 'border-red-400' : 'border-gray-200'}`}
                          placeholder="08123456789" inputMode="numeric" required />
                        <FieldError message={fieldErrors.no_whatsapp} />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Alamat Lengkap</label>
                      <textarea name="alamat" value={formData.alamat} onChange={handleChange} rows="2"
                        className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${fieldErrors.alamat ? 'border-red-400' : 'border-gray-200'}`}
                        placeholder="Jl. Merdeka No 1..." required></textarea>
                      <FieldError message={fieldErrors.alamat} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Provinsi</label>
                        <select name="id_provinsi" value={formData.id_provinsi} onChange={handleChange}
                          className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white ${fieldErrors.id_provinsi ? 'border-red-400' : 'border-gray-200'}`}>
                          <option value="">Pilih Provinsi</option>
                          {provinsiList.map(p => (
                            <option key={p.id_provinsi} value={p.id_provinsi}>{p.nama_provinsi}</option>
                          ))}
                        </select>
                        <FieldError message={fieldErrors.id_provinsi} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Kota / Kabupaten</label>
                        <select name="id_kota" value={formData.id_kota} onChange={handleChange}
                          className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white ${fieldErrors.id_kota ? 'border-red-400' : 'border-gray-200'}`}>
                          <option value="">Pilih Kota/Kab</option>
                          {kotaList.map(k => (
                            <option key={k.id_kota} value={k.id_kota}>{k.nama_kota}</option>
                          ))}
                        </select>
                        <FieldError message={fieldErrors.id_kota} />
                      </div>
                    </div>
                  </div>

                  <button type="button" onClick={handleNextStep}
                    className="w-full py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 transition flex items-center justify-center gap-2 mt-6">
                    Next Step
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </button>
                </>
              )}

              {step === 2 && (
                <>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">Account Credentials</h3>
                  <p className="text-sm text-gray-500 mb-5">Create your login credentials.</p>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input name="username" value={formData.username} onChange={handleChange}
                      className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.username ? 'border-red-400' : 'border-gray-200'}`}
                      placeholder="Choose a username" required />
                    <FieldError message={fieldErrors.username} />
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input name="password" type="password" value={formData.password} onChange={handleChange}
                      className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.password ? 'border-red-400' : 'border-gray-200'}`}
                      placeholder="Create a strong password (min 6 karakter)" required minLength="6" />
                    <FieldError message={fieldErrors.password} />
                  </div>

                  <div className="flex gap-3">
                    <button type="button" onClick={() => setStep(1)}
                      className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition">
                      Back
                    </button>
                    <button type="submit" disabled={loading}
                      className="flex-1 py-2.5 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition flex items-center justify-center gap-2">
                      {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> : null}
                      {loading ? 'Registering...' : 'Complete Registration'}
                    </button>
                  </div>
                </>
              )}
            </form>

            <div className="mt-4 text-center">
              <Link to="/login" className="text-sm text-blue-700 hover:text-blue-800 font-medium">
                &larr; Return to Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
