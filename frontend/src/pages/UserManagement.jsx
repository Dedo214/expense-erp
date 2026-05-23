import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function UserManagement() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const queryClient = useQueryClient();

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users', page, search, roleFilter, statusFilter],
    queryFn: () => api.get('/users', { params: { page, limit: 15, search: search || undefined, role: roleFilter || undefined, status: statusFilter || undefined } }).then(r => r.data),
  });

  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get('/users/roles').then(r => r.data),
  });

  const users = usersData?.data || [];
  const pagination = usersData?.pagination;
  const roles = rolesData?.roles || [];

  const toggleMutation = useMutation({
    mutationFn: (id) => api.patch(`/users/${id}/toggle-status`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); toast.success('✅ تم تحديث حالة المستخدم'); },
    onError: () => toast.error('❌ فشل في تحديث الحالة'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); toast.success('🗑️ تم حذف المستخدم'); },
    onError: () => toast.error('❌ فشل في حذف المستخدم'),
  });

  const handleCreateUser = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const data = Object.fromEntries(form.entries());
    try {
      await api.post('/users', data);
      toast.success('✅ تم إنشاء المستخدم');
      setShowModal(false);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err) {
      toast.error(err.response?.data?.message || '❌ فشل في إنشاء المستخدم');
    }
  };

  const handleResetPassword = async (userId) => {
    const newPass = prompt('أدخل كلمة المرور الجديدة (8 أحرف على الأقل):');
    if (!newPass || newPass.length < 8) { toast.error('كلمة المرور يجب أن تكون 8 أحرف على الأقل'); return; }
    try {
      await api.post(`/users/${userId}/reset-password`, { new_password: newPass });
      toast.success('✅ تم إعادة تعيين كلمة المرور');
    } catch { toast.error('❌ فشل في إعادة تعيين كلمة المرور'); }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

  const [formData, setFormData] = useState({ username: '', password: '', full_name: '', email: '', phone: '', role_id: '' });

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold">🔐 إدارة المستخدمين</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">إنشاء وإدارة حسابات المستخدمين والصلاحيات</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowRoleModal(true)} className="btn-sm bg-transparent border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]">⚙️ إدارة الأدوار</button>
          <button onClick={() => { setEditUser(null); setFormData({ username: '', password: '', full_name: '', email: '', phone: '', role_id: '' }); setShowModal(true); }} className="btn-gold">➕ مستخدم جديد</button>
        </div>
      </div>

      <div className="flex gap-2.5 bg-[var(--dark3)] border border-[var(--border)] rounded-lg px-3.5 py-2.5 mb-4">
        <span className="text-[var(--text-muted)]">🔍</span>
        <input type="text" placeholder="البحث باسم المستخدم، البريد الإلكتروني..."
          className="flex-1 bg-transparent border-none outline-none text-[var(--text-primary)] text-sm font-cairo"
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
          value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
          <option value="">جميع الأدوار</option>
          {roles.map(r => <option key={r.id} value={r.name}>{r.label}</option>)}
        </select>
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
          value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">جميع الحالات</option>
          <option value="active">🟢 نشط</option>
          <option value="suspended">🔴 موقوف</option>
        </select>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-center py-8 text-[var(--text-muted)]">جاري التحميل...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--dark3)]">
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">المستخدم</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">البريد الإلكتروني</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الدور</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الحالة</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">آخر دخول</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">محاولات فاشلة</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr><td colSpan={7} className="text-center p-8 text-[var(--text-muted)]">لا يوجد مستخدمون</td></tr>
                ) : users.map((u) => (
                  <tr key={u.id} className="border-b border-[var(--border-light)] hover:bg-[rgba(255,255,255,0.02)]">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] flex items-center justify-center text-xs font-bold text-black flex-shrink-0">
                          {u.full_name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="text-xs font-semibold">{u.full_name}</p>
                          <p className="text-[10px] text-[var(--text-muted)]">@{u.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-[var(--text-secondary)]">{u.email || '-'}</td>
                    <td className="p-3"><span className="badge-gold text-[10px] px-2 py-0.5 rounded-full">{u.role_label}</span></td>
                    <td className="p-3">
                      {u.is_active ? (
                        <span className="badge-success text-[10px] px-2 py-0.5 rounded-full">🟢 نشط</span>
                      ) : (
                        <span className="badge-danger text-[10px] px-2 py-0.5 rounded-full">🔴 موقوف</span>
                      )}
                    </td>
                    <td className="p-3 text-[var(--text-muted)] text-[10px]">{formatDate(u.last_login_at)}</td>
                    <td className="p-3">
                      {u.failed_attempts > 0 ? (
                        <span className={`text-xs font-semibold ${u.failed_attempts >= 3 ? 'text-danger' : 'text-warning'}`}>{u.failed_attempts}</span>
                      ) : <span className="text-xs text-[var(--text-muted)]">0</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1.5">
                        <button onClick={() => handleResetPassword(u.id)} className="btn-sm bg-[rgba(243,156,18,0.12)] border border-[rgba(243,156,18,0.25)] text-[#F39C12] px-2" title="إعادة تعيين كلمة المرور">🔑</button>
                        <button onClick={() => toggleMutation.mutate(u.id)} className={`btn-sm px-2 ${u.is_active ? 'bg-[rgba(231,76,60,0.12)] border border-[rgba(231,76,60,0.25)] text-[#E74C3C]' : 'bg-[rgba(46,204,113,0.12)] border border-[rgba(46,204,113,0.25)] text-[#2ECC71]'}`} title={u.is_active ? 'تعطيل' : 'تفعيل'}>
                          {u.is_active ? '⏸️' : '▶️'}
                        </button>
                        <button onClick={() => { if (window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) deleteMutation.mutate(u.id); }} className="btn-sm bg-[rgba(231,76,60,0.12)] border border-[rgba(231,76,60,0.25)] text-[#E74C3C] px-2" title="حذف">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--border)]">
            <span className="text-[11px] text-[var(--text-muted)]">إجمالي {pagination.total} مستخدم</span>
            <div className="flex gap-1.5">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-sm bg-[var(--dark3)] border border-[var(--border)] text-[var(--text-secondary)] disabled:opacity-30">السابق</button>
              <span className="btn-sm text-[var(--text-muted)]">{page} / {pagination.totalPages}</span>
              <button disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} className="btn-sm bg-[var(--dark3)] border border-[var(--border)] text-[var(--text-secondary)] disabled:opacity-30">التالي</button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-[1000] flex items-center justify-center backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl w-[560px] max-w-[95vw] max-h-[90vh] overflow-y-auto p-7 shadow-card animate-fadeIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-bold">{editUser ? '✏️ تعديل مستخدم' : '➕ إنشاء مستخدم جديد'}</h3>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 bg-[var(--dark4)] border-none rounded-lg text-[var(--text-secondary)] cursor-pointer flex items-center justify-center hover:bg-[var(--dark5)] hover:text-[var(--text-primary)]">✕</button>
            </div>
            <form onSubmit={handleCreateUser}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="form-label">اسم المستخدم *</label>
                  <input name="username" className="form-control" placeholder="ahmed.alshehri" required value={formData.username}
                    onChange={(e) => setFormData(p => ({ ...p, username: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">الاسم الكامل *</label>
                  <input name="full_name" className="form-control" placeholder="أحمد محمد الشهري" required value={formData.full_name}
                    onChange={(e) => setFormData(p => ({ ...p, full_name: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="form-label">كلمة المرور {!editUser && '*'}</label>
                  <input name="password" type="password" className="form-control" placeholder="••••••••" required={!editUser}
                    value={formData.password} onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))} />
                  <span className="text-[9px] text-[var(--text-muted)]">8 أحرف على الأقل</span>
                </div>
                <div>
                  <label className="form-label">البريد الإلكتروني</label>
                  <input name="email" type="email" className="form-control" placeholder="email@company.com" value={formData.email}
                    onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="form-label">رقم الهاتف</label>
                  <input name="phone" className="form-control" placeholder="+966 5X XXX XXXX" value={formData.phone}
                    onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">الدور *</label>
                  <select name="role_id" className="form-select" required value={formData.role_id}
                    onChange={(e) => setFormData(p => ({ ...p, role_id: e.target.value }))}>
                    <option value="">-- اختر الدور --</option>
                    {roles.map(r => <option key={r.id} value={r.id}>{r.label} ({r.name})</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2.5 mt-6">
                <button type="submit" className="btn-primary flex-1">
                  {editUser ? '💾 حفظ التغييرات' : '👤 إنشاء المستخدم'}
                </button>
                <button type="button" onClick={() => setShowModal(false)} className="py-3.5 px-5 bg-transparent border border-[var(--border)] rounded-lg text-[var(--text-secondary)] text-sm cursor-pointer">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRoleModal && (
        <div className="fixed inset-0 bg-black/70 z-[1000] flex items-center justify-center backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setShowRoleModal(false)}>
          <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl w-[640px] max-w-[95vw] max-h-[90vh] overflow-y-auto p-7 shadow-card animate-fadeIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-bold">⚙️ إدارة الأدوار والصلاحيات</h3>
              <button onClick={() => setShowRoleModal(false)} className="w-8 h-8 bg-[var(--dark4)] border-none rounded-lg text-[var(--text-secondary)] cursor-pointer flex items-center justify-center hover:bg-[var(--dark5)] hover:text-[var(--text-primary)]">✕</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {roles.map((role) => (
                <div key={role.id}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${selectedRole?.id === role.id ? 'border-[var(--gold)] bg-[rgba(201,168,76,0.08)]' : 'border-[var(--border)] bg-[var(--dark3)] hover:border-[rgba(201,168,76,0.3)]'}`}
                  onClick={() => setSelectedRole(role)}>
                  <p className="text-xs font-bold">{role.label}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">{role.name}</p>
                  <div className="flex gap-2 mt-2 text-[10px] text-[var(--text-secondary)]">
                    <span>{role.user_count || 0} مستخدم</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 bg-[var(--dark3)] rounded-xl text-xs text-[var(--text-muted)] text-center">
              اختر دوراً لإدارة صلاحياته — قيد التطوير في هذه النسخة
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={() => setShowRoleModal(false)} className="btn-gold">إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
