import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function SignUp() {
  const [form, setForm] = useState({ username: '', password: '', full_name: '', email: '', phone: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const passwordStrength = (pw) => {
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };
  const s = passwordStrength(form.password);
  const strengthColors = ['bg-gray-600', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password || !form.full_name) {
      return toast.error('اسم المستخدم، كلمة المرور، والاسم الكامل مطلوبون');
    }
    if (form.password.length < 6) {
      return toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    }
    if (form.email && !validateEmail(form.email)) {
      return toast.error('البريد الإلكتروني غير صالح');
    }
    if (!agreeTerms) {
      return toast.error('يرجى الموافقة على الشروط والأحكام');
    }
    setLoading(true);
    try {
      await authAPI.register(form);
      toast.success('تم إنشاء الحساب بنجاح! يمكنك تسجيل الدخول الآن');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل إنشاء الحساب');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden p-4"
      style={{ background: 'radial-gradient(ellipse at 30% 20%, rgba(201,168,76,0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(201,168,76,0.05) 0%, transparent 60%)' }}
    >
      <div className="w-[440px] max-w-full">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] rounded-xl flex items-center justify-center mx-auto mb-3 text-xl shadow-gold">📝</div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">إنشاء حساب جديد</h1>
        </div>
        <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl p-6 shadow-card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">الاسم الكامل *</label>
              <input type="text" className="form-control" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="الاسم كما تريد ظهوره" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">اسم المستخدم *</label>
              <input type="text" className="form-control" value={form.username} onChange={e => setForm({...form, username: e.target.value})} placeholder="اختر اسم مستخدم" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">البريد الإلكتروني</label>
              <input type="email" className="form-control" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="optional@email.com" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">رقم الجوال</label>
              <input type="tel" className="form-control" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="05xxxxxxxx" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">كلمة المرور *</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} className="form-control pl-10" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="6 أحرف على الأقل" dir="ltr" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-[var(--text-secondary)] cursor-pointer text-sm">
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[0,1,2,3,4,5].map(i => <div key={i} className={`h-1 flex-1 rounded-full ${i < s ? strengthColors[s] : 'bg-[var(--border)]'} transition-all`} />)}
                  </div>
                </div>
              )}
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={agreeTerms} onChange={() => setAgreeTerms(!agreeTerms)} className="accent-[var(--gold)]" />
              <span className="text-xs text-[var(--text-secondary)]">أوافق على <span className="text-[var(--gold)]">الشروط والأحكام</span></span>
            </label>
            <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-l from-[var(--gold)] to-[var(--gold-dark)] rounded-lg text-black font-bold border-none cursor-pointer hover:shadow-gold disabled:opacity-50 transition-all">
              {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}
            </button>
          </form>
          <div className="mt-4 text-center">
            <span className="text-xs text-[var(--text-secondary)]">لديك حساب بالفعل؟ </span>
            <Link to="/login" className="text-xs text-[var(--gold)] hover:underline">تسجيل الدخول</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
