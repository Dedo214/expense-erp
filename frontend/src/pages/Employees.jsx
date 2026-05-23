import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { employeesAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Employees() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['employees', page, search, roleFilter, statusFilter],
    queryFn: () => employeesAPI.list({
      page, limit: 12,
      search: search || undefined,
      role_key: roleFilter !== 'all' ? roleFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
    }).then(r => r.data),
  });

  const toggleMutation = useMutation({
    mutationFn: (id) => employeesAPI.toggleStatus(id),
    onSuccess: (data) => {
      toast.success(data.data.message);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: () => toast.error('❌ فشل في تحديث الحالة'),
  });

  const employees = data?.data || [];
  const pagination = data?.pagination;

  const roleColors = {
    engineer: 'gold', accountant: 'blue', warehouse: 'red',
    purchasing: 'purple', driver: 'green', worker: 'gold', office: 'blue',
  };

  const getInitials = (name) => name?.charAt(0) || 'م';

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold">👥 إدارة الموظفين</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">جميع الموظفين وبيانات حساباتهم</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-gold">➕ موظف جديد</button>
      </div>

      <div className="flex items-center gap-2.5 bg-[var(--dark3)] border border-[var(--border)] rounded-lg px-3.5 py-2.5 mb-4">
        <span className="text-[var(--text-muted)]">🔍</span>
        <input type="text" placeholder="البحث باسم الموظف، الكود، المسمى الوظيفي..."
          className="flex-1 bg-transparent border-none outline-none text-[var(--text-primary)] text-sm font-cairo"
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
          value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
          <option value="all">جميع الأدوار</option>
          <option value="engineer">مهندس</option>
          <option value="accountant">محاسب</option>
          <option value="warehouse">مدير مستودع</option>
          <option value="purchasing">مدير مشتريات</option>
          <option value="driver">سائق</option>
          <option value="worker">عامل</option>
          <option value="office">مدير مكتب</option>
        </select>
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
          value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="all">جميع الحالات</option>
          <option value="active">نشط</option>
          <option value="suspended">موقوف</option>
        </select>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-[var(--text-muted)]">جاري التحميل...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {employees.length === 0 ? (
            <div className="col-span-full text-center py-10 text-[var(--text-muted)]">لا يوجد موظفون</div>
          ) : employees.map((emp) => (
            <div key={emp.id} className="bg-[var(--dark2)] border border-[var(--border)] rounded-xl p-5 transition-all duration-300 cursor-pointer hover:border-[rgba(201,168,76,0.4)] hover:shadow-gold hover:-translate-y-0.5"
              onClick={() => toast(`👤 عرض ملف ${emp.full_name}`, { icon: 'ℹ️' })}>
              <div className="flex items-center gap-3.5 mb-4">
                <div className={`w-13 h-13 rounded-xl flex items-center justify-center text-xl font-extrabold flex-shrink-0 ${
                  roleColors[emp.role_key] === 'gold' ? 'bg-gradient-to-br from-[#C9A84C] to-[#9A7A2E] text-black' :
                  roleColors[emp.role_key] === 'blue' ? 'bg-gradient-to-br from-[#3498DB] to-[#1A5276] text-white' :
                  roleColors[emp.role_key] === 'red' ? 'bg-gradient-to-br from-[#E74C3C] to-[#922B21] text-white' :
                  roleColors[emp.role_key] === 'purple' ? 'bg-gradient-to-br from-[#9B59B6] to-[#6C3483] text-white' :
                  'bg-gradient-to-br from-[#2ECC71] to-[#1A8A4A] text-white'
                }`}>
                  {getInitials(emp.full_name)}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{emp.full_name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{emp.position}</div>
                  <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full ${
                    emp.is_active ? 'badge-success' : 'badge-danger'}`
                  }>{emp.is_active ? '🟢 نشط' : '🔴 موقوف'}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 mt-3.5 pt-3.5 border-t border-[var(--border)]">
                <div><label className="block text-[10px] text-[var(--text-muted)]">الكود</label><span className="text-xs font-semibold text-[var(--gold)]">{emp.employee_code}</span></div>
                <div><label className="block text-[10px] text-[var(--text-muted)]">الهاتف</label><span className="text-xs font-semibold">{emp.phone || '-'}</span></div>
                <div><label className="block text-[10px] text-[var(--text-muted)]">المشروع</label><span className="text-xs font-semibold">{emp.project_name || '-'}</span></div>
                <div><label className="block text-[10px] text-[var(--text-muted)]">المصروفات</label><span className="text-xs font-semibold text-[var(--gold)]">{parseFloat(emp.total_expenses || 0).toLocaleString()} ﷼</span></div>
              </div>
              <div className="mt-3.5 pt-3.5 border-t border-[var(--border)] flex gap-2">
                <button onClick={(e) => { e.stopPropagation(); toast(`✏️ تعديل ${emp.full_name}`, { icon: '✏️' }); }}
                  className="flex-1 py-1.5 bg-transparent border border-[var(--border)] rounded-lg text-[11px] text-[var(--text-secondary)] cursor-pointer hover:border-[var(--gold)] hover:text-[var(--gold)]">✏️ تعديل</button>
                <button onClick={(e) => { e.stopPropagation(); toggleMutation.mutate(emp.id); }}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] cursor-pointer ${emp.is_active ? 'bg-[rgba(231,76,60,0.12)] border border-[rgba(231,76,60,0.25)] text-[#E74C3C]' : 'bg-[rgba(46,204,113,0.12)] border border-[rgba(46,204,113,0.25)] text-[#2ECC71]'}`}>
                  {emp.is_active ? '⏸️ توقيف' : '▶️ تفعيل'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-5 pt-4 border-t border-[var(--border)]">
          <span className="text-[11px] text-[var(--text-muted)]">إجمالي {pagination.total} موظف</span>
          <div className="flex gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-sm bg-[var(--dark3)] border border-[var(--border)] text-[var(--text-secondary)] disabled:opacity-30">السابق</button>
            <span className="btn-sm text-[var(--text-muted)]">{page} / {pagination.totalPages}</span>
            <button disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} className="btn-sm bg-[var(--dark3)] border border-[var(--border)] text-[var(--text-secondary)] disabled:opacity-30">التالي</button>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-[1000] flex items-center justify-center backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl w-[560px] max-w-[95vw] max-h-[90vh] overflow-y-auto p-7 shadow-card animate-fadeIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-bold">➕ إضافة موظف جديد</h3>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 bg-[var(--dark4)] border-none rounded-lg text-[var(--text-secondary)] cursor-pointer flex items-center justify-center hover:bg-[var(--dark5)] hover:text-[var(--text-primary)]">✕</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div><label className="form-label">الاسم الكامل</label><input type="text" className="form-control" placeholder="محمد أحمد المحمود" /></div>
              <div><label className="form-label">كود الموظف</label><input type="text" className="form-control" placeholder="EMP-2024-XXX" /></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div><label className="form-label">المسمى الوظيفي</label>
                <select className="form-select"><option>مهندس</option><option>محاسب</option><option>مدير مستودع</option><option>مدير مشتريات</option><option>سائق</option><option>عامل</option><option>مدير مكتب</option></select>
              </div>
              <div><label className="form-label">رقم الهاتف</label><input type="tel" className="form-control" placeholder="+966 5X XXX XXXX" /></div>
            </div>
            <div className="flex gap-2.5 mt-4">
              <button className="btn-primary flex-1" onClick={() => { setShowModal(false); toast.success('✅ تم إضافة الموظف الجديد'); }}>💾 حفظ الموظف</button>
              <button onClick={() => setShowModal(false)} className="py-3.5 px-5 bg-transparent border border-[var(--border)] rounded-lg text-[var(--text-secondary)] text-sm cursor-pointer">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
