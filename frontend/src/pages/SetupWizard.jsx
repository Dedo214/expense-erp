import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { setupAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function SetupWizard() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [form, setForm] = useState({
    app_name: 'نظام إدارة المصروفات',
    admin_username: 'admin',
    admin_email: '',
    admin_password: '',
    confirm_password: '',
  });
  const navigate = useNavigate();

  useEffect(() => {
    setupAPI.status()
      .then(res => {
        if (res.data.configured) {
          setConfigured(true);
          setTimeout(() => navigate('/login', { replace: true }), 2000);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [navigate]);

  const passwordStrength = (pw) => {
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };

  const strength = passwordStrength(form.admin_password);
  const strengthColor = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500', 'bg-emerald-500'];
  const strengthLabel = ['ضعيفة جداً', 'ضعيفة', 'متوسطة', 'جيدة', 'قوية', 'قوية جداً'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.admin_password !== form.confirm_password) {
      toast.error('كلمة المرور غير متطابقة');
      return;
    }
    if (form.admin_password.length < 6) {
      toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    setSubmitting(true);
    try {
      await setupAPI.initialize({
        app_name: form.app_name,
        admin_username: form.admin_username,
        admin_email: form.admin_email,
        admin_password: form.admin_password,
      });
      toast.success('تم إعداد النظام بنجاح!');
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل الإعداد');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--gold)]"></div>
      </div>
    );
  }

  if (configured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center text-[var(--text-secondary)]">
          <div className="text-4xl mb-4">✅</div>
          <p>النظام مهيأ مسبقاً. جاري التحويل إلى صفحة الدخول...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden p-4"
      style={{
        background: 'radial-gradient(ellipse at 30% 20%, rgba(201,168,76,0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(201,168,76,0.05) 0%, transparent 60%)',
      }}
    >
      <div className="w-[480px] max-w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl shadow-gold">
            🏗️
          </div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">الإعداد الأولي للنظام</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">قم بإنشاء حساب المشرف الرئيسي لبدء استخدام النظام</p>
        </div>

        <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl p-8 shadow-card">
          <div className="flex gap-2 mb-8 justify-center">
            {[0, 1, 2].map((s) => (
              <div key={s} className={`h-1.5 rounded-full transition-all duration-300 ${s <= step ? 'w-8 bg-[var(--gold)]' : 'w-4 bg-[var(--border)]'}`} />
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">اسم التطبيق</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.app_name}
                    onChange={(e) => setForm({ ...form, app_name: e.target.value })}
                    placeholder="نظام إدارة المصروفات"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">اسم المستخدم للمشرف</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.admin_username}
                    onChange={(e) => setForm({ ...form, admin_username: e.target.value })}
                    placeholder="admin"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">البريد الإلكتروني (اختياري)</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.admin_email}
                    onChange={(e) => setForm({ ...form, admin_email: e.target.value })}
                    placeholder="admin@company.com"
                    dir="ltr"
                  />
                </div>
                <button type="button" onClick={() => setStep(1)} className="w-full py-3 bg-gradient-to-l from-[var(--gold)] to-[var(--gold-dark)] rounded-lg text-black font-bold cursor-pointer border-none hover:shadow-gold transition-all">
                  التالي ←
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">كلمة المرور</label>
                  <input
                    type="password"
                    className="form-control"
                    value={form.admin_password}
                    onChange={(e) => setForm({ ...form, admin_password: e.target.value })}
                    placeholder="أدخل كلمة المرور"
                    dir="ltr"
                  />
                  {form.admin_password && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <div key={i} className={`h-1 flex-1 rounded-full ${i < strength ? strengthColor[strength-1] : 'bg-[var(--border)]'} transition-all`} />
                        ))}
                      </div>
                      <p className="text-[10px] text-[var(--text-secondary)]">{strengthLabel[strength-1] || ''}</p>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">تأكيد كلمة المرور</label>
                  <input
                    type="password"
                    className="form-control"
                    value={form.confirm_password}
                    onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                    placeholder="أعد إدخال كلمة المرور"
                    dir="ltr"
                  />
                  {form.confirm_password && form.admin_password !== form.confirm_password && (
                    <p className="text-[10px] text-red-400 mt-1">كلمة المرور غير متطابقة</p>
                  )}
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(0)} className="flex-1 py-3 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] font-bold cursor-pointer hover:bg-[var(--border)] transition-all">
                    → رجوع
                  </button>
                  <button type="button" onClick={() => setStep(2)} className="flex-1 py-3 bg-gradient-to-l from-[var(--gold)] to-[var(--gold-dark)] rounded-lg text-black font-bold cursor-pointer border-none hover:shadow-gold transition-all">
                    مراجعة ←
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="bg-[var(--dark3)] rounded-xl p-5 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">اسم التطبيق</span>
                    <span className="text-[var(--text-primary)] font-medium">{form.app_name}</span>
                  </div>
                  <div className="h-px bg-[var(--border)] opacity-30" />
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">اسم المشرف</span>
                    <span className="text-[var(--text-primary)] font-medium">{form.admin_username}</span>
                  </div>
                  <div className="h-px bg-[var(--border)] opacity-30" />
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">البريد الإلكتروني</span>
                    <span className="text-[var(--text-primary)] font-medium">{form.admin_email || '—'}</span>
                  </div>
                  <div className="h-px bg-[var(--border)] opacity-30" />
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">قوة كلمة المرور</span>
                    <span className="text-[var(--text-primary)] font-medium">{strengthLabel[strength-1] || 'ضعيفة'}</span>
                  </div>
                </div>
                <p className="text-[10px] text-[var(--text-secondary)] text-center">
                  سيتم إنشاء حساب المشرف الرئيسي مع صلاحية كاملة على جميع أجزاء النظام
                </p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="flex-1 py-3 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] font-bold cursor-pointer hover:bg-[var(--border)] transition-all">
                    → تعديل
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 bg-gradient-to-l from-[var(--gold)] to-[var(--gold-dark)] rounded-lg text-black font-bold cursor-pointer border-none hover:shadow-gold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'جاري الإعداد...' : '✅ تأكيد وإنهاء الإعداد'}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
