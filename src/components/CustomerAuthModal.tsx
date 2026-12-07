import React, { useState } from 'react';
import { X, User, Lock, Phone, Mail, MapPin, Building2, AlertCircle, CheckCircle2, LogIn, UserPlus } from 'lucide-react';
import { useCustomerAuth } from '../context/CustomerAuthContext.tsx';

export const CustomerAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalReason,
    closeAuthModal,
    loginCustomer,
    registerCustomer,
  } = useCustomerAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Login State
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register State
  const [regForm, setRegForm] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    password: '',
    companyName: '',
    address: '',
  });

  if (!isAuthModalOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginCustomer(identifier, loginPassword);
      if (!res.success) {
        setError(res.message || 'ThÃ´ng tin Ä‘Äƒng nháº­p khÃ´ng Ä‘Ãºng.');
      }
    } catch (err: any) {
      setError(err?.message || 'KhÃ´ng thá»ƒ káº¿t ná»‘i Ä‘áº¿n mÃ¡y chá»§. Vui lÃ²ng thá»­ láº¡i sau.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await registerCustomer(regForm);
      if (!res.success) {
        setError(res.message || 'KhÃ´ng thá»ƒ Ä‘Äƒng kÃ½ tÃ i khoáº£n.');
      }
    } catch (err: any) {
      setError(err?.message || 'KhÃ´ng thá»ƒ káº¿t ná»‘i Ä‘áº¿n mÃ¡y chá»§. Vui lÃ²ng thá»­ láº¡i sau.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCustomer = () => {
    setMode('login');
    setIdentifier('khachhang@namviet.vn');
    setLoginPassword('KhachHang@123');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 relative animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
          aria-label="ÄÃ³ng"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1.5 pr-6">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mx-auto border border-blue-100">
            <User className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">
            {mode === 'login' ? 'ÄÄƒng Nháº­p KhÃ¡ch HÃ ng' : 'ÄÄƒng KÃ½ TÃ i Khoáº£n Mua HÃ ng'}
          </h2>
          {authModalReason && (
            <p className="text-xs text-slate-600 leading-relaxed">
              {authModalReason}
            </p>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>ÄÄƒng nháº­p</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Táº¡o tÃ i khoáº£n má»›i</span>
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Email hoáº·c Sá»‘ Ä‘iá»‡n thoáº¡i <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  placeholder="khachhang@namviet.vn hoáº·c 0908123456"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Máº­t kháº©u <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  placeholder="Nháº­p máº­t kháº©u"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition cursor-pointer"
            >
              {loading ? 'Äang Ä‘Äƒng nháº­p...' : 'ÄÄƒng Nháº­p & Tiáº¿p Tá»¥c'}
            </button>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2">
              <div className="text-[11px] text-slate-600">
                <span className="font-semibold text-slate-800 block">TÃ i khoáº£n tráº£i nghiá»‡m nhanh:</span>
                <span>khachhang@namviet.vn / KhachHang@123</span>
              </div>
              <button
                type="button"
                onClick={fillDemoCustomer}
                className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg border border-blue-200 transition shrink-0 cursor-pointer"
              >
                Äiá»n nhanh
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Há» vÃ  tÃªn <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={regForm.fullName}
                  onChange={e => setRegForm({ ...regForm, fullName: e.target.value })}
                  placeholder="Nguyá»…n VÄƒn A"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Sá»‘ Ä‘iá»‡n thoáº¡i <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={regForm.phoneNumber}
                    onChange={e => setRegForm({ ...regForm, phoneNumber: e.target.value })}
                    placeholder="0908123456"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-2.5 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={regForm.email}
                onChange={e => setRegForm({ ...regForm, email: e.target.value })}
                placeholder="email@congty.vn"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Máº­t kháº©u (tá»‘i thiá»ƒu 6 kÃ½ tá»±) <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={regForm.password}
                onChange={e => setRegForm({ ...regForm, password: e.target.value })}
                placeholder="Nháº­p máº­t kháº©u báº£o máº­t"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">TÃªn cÃ´ng ty (náº¿u cÃ³)</label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={regForm.companyName}
                  onChange={e => setRegForm({ ...regForm, companyName: e.target.value })}
                  placeholder="CÃ´ng ty TNHH..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Äá»‹a chá»‰ nháº­n hÃ ng</label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={regForm.address}
                  onChange={e => setRegForm({ ...regForm, address: e.target.value })}
                  placeholder="Sá»‘ nhÃ , Ä‘Æ°á»ng, KCN, tá»‰nh/thÃ nh..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition cursor-pointer mt-2 flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Äang táº¡o tÃ i khoáº£n...' : 'ÄÄƒng KÃ½ & Mua HÃ ng Ngay'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

