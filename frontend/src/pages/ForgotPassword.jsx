import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error('يرجى إدخال البريد الإلكتروني');
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email });
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل إرسال طلب إعادة التعيين');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden p-4"
      style={{ background: 'radial-gradient(ellipse at 30% 20%, rgba(201,168,76,0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(201,168,76,0.05) 0%, transparent 60%)' }}
    >
      <div className="w-[420px] max-w-full">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] rounded-xl flex items-center justify-center mx-auto mb-3 text-xl shadow-gold">🔑</div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">نسيت كلمة المرور</h1>
        </div>
        <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl p-6 shadow-card">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="text-4xl">📧</div>
              <p className="text-sm text-[var(--text-secondary)]">تم إرسال تعليمات إعادة تعيين كلمة المرور إلى بريدك الإلكتروني إذا كان مسجلاً في النظام</p>
              <Link to="/login" className="inline-block text-xs text-[var(--gold)] hover:underline mt-2">العودة إلى تسجيل الدخول</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-[var(--text-secondary)]">أدخل بريدك الإلكتروني وسنرسل لك تعليمات إعادة تعيين كلمة المرور</p>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">البريد الإلكتروني</label>
                <input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" dir="ltr" />
              </div>
              <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-l from-[var(--gold)] to-[var(--gold-dark)] rounded-lg text-black font-bold border-none cursor-pointer hover:shadow-gold disabled:opacity-50 transition-all">
                {loading ? 'جاري الإرسال...' : 'إرسال تعليمات إعادة التعيين'}
              </button>
              <div className="text-center">
                <Link to="/login" className="text-xs text-[var(--gold)] hover:underline">تذكرت كلمة المرور؟ تسجيل الدخول</Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
