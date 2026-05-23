import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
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
  const s = passwordStrength(newPassword);
  const strengthColors = ['bg-gray-600', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
  const strengthLabels = ['', 'ضعيفة جداً', 'ضعيفة', 'متوسطة', 'جيدة', 'قوية'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return toast.error('رمز إعادة التعيين غير صالح');
    if (!newPassword || newPassword.length < 6) return toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    if (newPassword !== confirmPassword) return toast.error('كلمة المرور غير متطابقة');
    setLoading(true);
    try {
      await authAPI.resetPassword({ token, newPassword });
      setDone(true);
      toast.success('تم إعادة تعيين كلمة المرور بنجاح');
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'الرمز غير صالح أو منتهي الصلاحية');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black p-4">
        <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl p-8 w-[420px] text-center shadow-card">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-2">رابط غير صالح</h2>
          <p className="text-xs text-[var(--text-secondary)] mb-4">رمز إعادة تعيين كلمة المرور غير موجود أو غير صالح</p>
          <Link to="/forgot-password" className="text-xs text-[var(--gold)] hover:underline">طلب رابط جديد</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden p-4"
      style={{ background: 'radial-gradient(ellipse at 30% 20%, rgba(201,168,76,0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(201,168,76,0.05) 0%, transparent 60%)' }}
    >
      <div className="w-[420px] max-w-full">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] rounded-xl flex items-center justify-center mx-auto mb-3 text-xl shadow-gold">🔐</div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">{done ? 'تم بنجاح' : 'إعادة تعيين كلمة المرور'}</h1>
        </div>
        <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl p-6 shadow-card">
          {done ? (
            <div className="text-center space-y-4">
              <div className="text-4xl">✅</div>
              <p className="text-sm text-[var(--text-secondary)]">تم إعادة تعيين كلمة المرور بنجاح. جاري تحويلك إلى صفحة الدخول...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">كلمة المرور الجديدة</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} className="form-control pl-10" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="6 أحرف على الأقل" dir="ltr" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-[var(--text-secondary)] cursor-pointer text-sm">
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
                {newPassword && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[0,1,2,3,4,5].map(i => <div key={i} className={`h-1 flex-1 rounded-full ${i < s ? strengthColors[s] : 'bg-[var(--border)]'} transition-all`} />)}
                    </div>
                    <p className="text-[10px] text-[var(--text-secondary)]">{strengthLabels[s]}</p>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">تأكيد كلمة المرور</label>
                <input type="password" className="form-control" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="أعد إدخال كلمة المرور" dir="ltr" />
                {confirmPassword && newPassword !== confirmPassword && <p className="text-[10px] text-red-400 mt-1">كلمة المرور غير متطابقة</p>}
              </div>
              <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-l from-[var(--gold)] to-[var(--gold-dark)] rounded-lg text-black font-bold border-none cursor-pointer hover:shadow-gold disabled:opacity-50 transition-all">
                {loading ? 'جاري إعادة التعيين...' : 'إعادة تعيين كلمة المرور'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
