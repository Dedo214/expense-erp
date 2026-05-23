import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { setupAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setupAPI.status().then(res => {
      if (!res.data.configured) {
        setNeedsSetup(true);
        navigate('/setup', { replace: true });
      }
    }).catch(() => {}).finally(() => setCheckingSetup(false));
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      return toast.error('يرجى إدخال اسم المستخدم وكلمة المرور');
    }
    setLoading(true);
    try {
      await login(username, password);
      if (rememberMe) {
        localStorage.setItem('remembered_username', username);
      } else {
        localStorage.removeItem('remembered_username');
      }
      toast.success('مرحباً بك في النظام');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'اسم المستخدم أو كلمة المرور غير صحيحة';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (checkingSetup) {
    return <div className="min-h-screen flex items-center justify-center bg-black"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[var(--gold)]"></div></div>;
  }

  if (needsSetup) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at 30% 20%, rgba(201,168,76,0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(201,168,76,0.05) 0%, transparent 60%)',
      }}
    >
      <div className="absolute inset-0" style={{
        backgroundImage: 'linear-gradient(rgba(201,168,76,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(201,168,76,0.03) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />

      <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl p-8 w-[420px] max-w-[95vw] relative shadow-card">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] rounded-xl flex items-center justify-center mx-auto mb-3 text-2xl shadow-gold">🏗️</div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">نظام إدارة المصروفات</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">تسجيل الدخول إلى حسابك</p>
        </div>

        <div className="h-px bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-30 my-4" />

        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">اسم المستخدم</label>
            <input type="text" className="form-control" placeholder="أدخل اسم المستخدم" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">كلمة المرور</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} className="form-control pl-10" placeholder="أدخل كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-[var(--text-secondary)] cursor-pointer text-sm">
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={rememberMe} onChange={() => setRememberMe(!rememberMe)} className="accent-[var(--gold)]" />
              <span className="text-xs text-[var(--text-secondary)]">تذكرني</span>
            </label>
            <Link to="/forgot-password" className="text-xs text-[var(--gold)] hover:underline bg-transparent border-none cursor-pointer">
              نسيت كلمة المرور؟
            </Link>
          </div>

          <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-l from-[var(--gold)] to-[var(--gold-dark)] rounded-lg text-black font-bold border-none cursor-pointer hover:shadow-gold hover:-translate-y-px disabled:opacity-50 transition-all flex items-center justify-center gap-2">
            {loading ? <><span className="animate-spin">⏳</span> جاري تسجيل الدخول...</> : <><span>🔐</span> تسجيل الدخول</>}
          </button>
        </form>

        <div className="mt-4 text-center">
          <span className="text-xs text-[var(--text-secondary)]">ليس لديك حساب؟ </span>
          <Link to="/signup" className="text-xs text-[var(--gold)] hover:underline">إنشاء حساب جديد</Link>
        </div>
      </div>
    </div>
  );
}
