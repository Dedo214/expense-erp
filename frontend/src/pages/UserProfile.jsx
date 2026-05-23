import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function UserProfile() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', phone: '' });
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passLoading, setPassLoading] = useState(false);

  useEffect(() => {
    authAPI.getProfile()
      .then((res) => {
        setProfile(res.data.user);
        setForm({
          full_name: res.data.user.full_name || '',
          email: res.data.user.email || '',
          phone: res.data.user.phone || '',
        });
      })
      .catch(() => toast.error('❌ فشل في تحميل الملف الشخصي'))
      .finally(() => setLoading(false));
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await authAPI.updateProfile(form);
      toast.success('✅ تم تحديث الملف الشخصي');
      setProfile(prev => ({ ...prev, ...res.data.user }));
      setEditMode(false);
    } catch { toast.error('❌ فشل في تحديث الملف'); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passForm.newPassword.length < 8) { toast.error('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل'); return; }
    if (passForm.newPassword !== passForm.confirmPassword) { toast.error('كلمتا المرور غير متطابقتين'); return; }
    setPassLoading(true);
    try {
      await authAPI.changePassword({ currentPassword: passForm.currentPassword, newPassword: passForm.newPassword });
      toast.success('🔐 تم تغيير كلمة المرور بنجاح');
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { toast.error(err.response?.data?.message || '❌ فشل في تغيير كلمة المرور'); }
    finally { setPassLoading(false); }
  };

  if (loading) return <div className="text-center py-10 text-[var(--text-muted)]">جاري التحميل...</div>;

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-extrabold">👤 الملف الشخصي</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">عرض وتعديل بيانات حسابك الشخصي</p>
        </div>
        <button onClick={() => setEditMode(!editMode)} className="btn-gold">{editMode ? '❌ إلغاء' : '✏️ تعديل'}</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1">
          <div className="card text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] flex items-center justify-center text-3xl font-bold text-black mx-auto mb-4">
              {profile?.full_name?.charAt(0) || '?'}
            </div>
            <h3 className="text-base font-bold">{profile?.full_name || '—'}</h3>
            <p className="text-xs text-[var(--text-secondary)]">{user?.roleLabel || user?.role}</p>
            <div className="mt-4 pt-4 border-t border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-muted)] mb-2">@{profile?.username || user?.username}</div>
              <span className="badge-success text-[10px] px-2.5 py-1 rounded-full">🟢 حساب نشط</span>
            </div>
            <div className="mt-4 pt-4 border-t border-[var(--border)] text-[10px] text-[var(--text-muted)] space-y-1">
              <p>آخر تسجيل دخول: {formatDate(profile?.last_login_at)}</p>
              <p>تاريخ الإنشاء: {formatDate(profile?.created_at)}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="card">
            <div className="card-header"><div className="card-title">📋 معلومات الحساب</div></div>
            {editMode ? (
              <form onSubmit={handleUpdateProfile}>
                <div className="space-y-4">
                  <div>
                    <label className="form-label">الاسم الكامل</label>
                    <input className="form-control" value={form.full_name}
                      onChange={(e) => setForm(p => ({ ...p, full_name: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="form-label">البريد الإلكتروني</label>
                    <input className="form-control" type="email" value={form.email}
                      onChange={(e) => setForm(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div>
                    <label className="form-label">رقم الهاتف</label>
                    <input className="form-control" value={form.phone}
                      onChange={(e) => setForm(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn-gold">💾 حفظ التغييرات</button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: 'الاسم الكامل', value: profile?.full_name },
                  { label: 'البريد الإلكتروني', value: profile?.email || '—' },
                  { label: 'رقم الهاتف', value: profile?.phone || '—' },
                  { label: 'الدور الوظيفي', value: profile?.role_label || user?.roleLabel },
                  { label: 'اسم المستخدم', value: profile?.username || user?.username },
                  { label: 'الفرع', value: profile?.branch_name || '—' },
                ].map((item, i) => (
                  <div key={i} className="p-3 bg-[var(--dark3)] rounded-lg">
                    <p className="text-[10px] text-[var(--text-muted)] mb-1">{item.label}</p>
                    <p className="text-xs font-semibold">{item.value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title">🔐 تغيير كلمة المرور</div></div>
            <form onSubmit={handleChangePassword}>
              <div className="space-y-4">
                <div>
                  <label className="form-label">كلمة المرور الحالية</label>
                  <input type="password" className="form-control" placeholder="••••••••"
                    value={passForm.currentPassword}
                    onChange={(e) => setPassForm(p => ({ ...p, currentPassword: e.target.value }))} required />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">كلمة المرور الجديدة</label>
                    <input type="password" className="form-control" placeholder="8 أحرف على الأقل"
                      value={passForm.newPassword}
                      onChange={(e) => setPassForm(p => ({ ...p, newPassword: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="form-label">تأكيد كلمة المرور</label>
                    <input type="password" className="form-control" placeholder="أعد كتابة كلمة المرور"
                      value={passForm.confirmPassword}
                      onChange={(e) => setPassForm(p => ({ ...p, confirmPassword: e.target.value }))} required />
                  </div>
                </div>
                <button type="submit" disabled={passLoading} className="btn-gold">
                  {passLoading ? '⏳ جاري الحفظ...' : '🔑 تغيير كلمة المرور'}
                </button>
              </div>
            </form>
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title">📊 إحصائيات الحساب</div></div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { icon: '📅', label: 'عضو منذ', value: profile?.created_at ? new Date(profile.created_at).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short' }) : '-' },
                { icon: '🔐', label: 'آخر دخول', value: profile?.last_login_at ? new Date(profile.last_login_at).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' }) : '-' },
                { icon: '🛡️', label: 'مستوى الأمان', value: 'جيد' },
                { icon: '📋', label: 'الدور', value: profile?.role_label || user?.roleLabel },
              ].map((item, i) => (
                <div key={i} className="p-3 bg-[var(--dark3)] rounded-lg text-center">
                  <div className="text-lg mb-1">{item.icon}</div>
                  <p className="text-[10px] text-[var(--text-muted)]">{item.label}</p>
                  <p className="text-xs font-bold mt-0.5">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
