import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { expensesAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Expenses() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['expenses', page, search, statusFilter],
    queryFn: () => expensesAPI.list({ page, limit: 15, search: search || undefined, status: statusFilter || undefined }).then(r => r.data),
  });

  const expenses = data?.data || [];
  const pagination = data?.pagination;

  const handleApprove = async (id) => {
    try {
      await expensesAPI.approve(id, 'تمت الموافقة من مدير النظام');
      toast.success('✅ تم اعتماد المصروف');
      refetch();
    } catch { toast.error('❌ فشل في اعتماد المصروف'); }
  };

  const handleReject = async (id) => {
    try {
      await expensesAPI.reject(id, 'مستندات غير مكتملة');
      toast.success('❌ تم رفض المصروف');
      refetch();
    } catch { toast.error('❌ فشل في رفض المصروف'); }
  };

  const statusBadge = (status) => {
    const map = {
      approved: <span className="badge-success text-xs px-2.5 py-1 rounded-full">✅ معتمد</span>,
      pending: <span className="badge-warning text-xs px-2.5 py-1 rounded-full">⏳ معلق</span>,
      rejected: <span className="badge-danger text-xs px-2.5 py-1 rounded-full">❌ مرفوض</span>,
    };
    return map[status] || <span className="badge-info text-xs px-2.5 py-1 rounded-full">📝 مسودة</span>;
  };

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold">💼 المصروفات</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">عرض وإدارة جميع المصروفات</p>
        </div>
        <Link to="/expenses/new" className="btn-gold">➕ مصروف جديد</Link>
      </div>

      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="flex-1 min-w-[200px] flex items-center gap-2.5 bg-[var(--dark3)] border border-[var(--border)] rounded-lg px-3.5 py-2.5">
          <span className="text-[var(--text-muted)]">🔍</span>
          <input
            type="text"
            placeholder="بحث برقم المصروف، الوصف..."
            className="flex-1 bg-transparent border-none outline-none text-[var(--text-primary)] text-sm font-cairo"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
          value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">جميع الحالات</option>
          <option value="pending">⏳ معلق</option>
          <option value="approved">✅ معتمد</option>
          <option value="rejected">❌ مرفوض</option>
        </select>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--dark3)]">
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">#</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الموظف</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">النوع</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">المبلغ</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">المشروع</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">التاريخ</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الحالة</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الإجراء</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="text-center p-8 text-[var(--text-muted)]">جاري التحميل...</td></tr>
              ) : expenses.length === 0 ? (
                <tr><td colSpan={8} className="text-center p-8 text-[var(--text-muted)]">لا توجد مصروفات</td></tr>
              ) : expenses.map((e) => (
                <tr key={e.id} className="border-b border-[var(--border-light)] hover:bg-[rgba(255,255,255,0.02)]">
                  <td className="p-3 text-[var(--text-muted)] text-[10px]">{e.expense_number}</td>
                  <td className="p-3 font-medium">{e.employee_name}</td>
                  <td className="p-3"><span>{e.category_icon}</span> {e.category_name}</td>
                  <td className="p-3 font-bold text-[var(--gold)]">{e.amount?.toLocaleString()} ﷼</td>
                  <td className="p-3">{e.project_name || '-'}</td>
                  <td className="p-3">{new Date(e.expense_date).toLocaleDateString('ar-SA')}</td>
                  <td className="p-3">{statusBadge(e.status)}</td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      {e.status === 'pending' && (
                        <>
                          <button onClick={() => handleApprove(e.id)} className="btn-sm bg-[rgba(46,204,113,0.15)] border border-[rgba(46,204,113,0.3)] text-[#2ECC71] px-2">✅</button>
                          <button onClick={() => handleReject(e.id)} className="btn-sm bg-[rgba(231,76,60,0.12)] border border-[rgba(231,76,60,0.25)] text-[#E74C3C] px-2">❌</button>
                        </>
                      )}
                      <button onClick={() => toast('📄 عرض التفاصيل', { icon: '👁️' })} className="btn-sm bg-[rgba(52,152,219,0.12)] border border-[rgba(52,152,219,0.25)] text-[#3498DB] px-2">👁️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--border)]">
            <span className="text-[11px] text-[var(--text-muted)]">إجمالي {pagination.total} مصروف</span>
            <div className="flex gap-1.5">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-sm bg-[var(--dark3)] border border-[var(--border)] text-[var(--text-secondary)] disabled:opacity-30">السابق</button>
              {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                const p = Math.max(1, Math.min(page - 2, pagination.totalPages - 4)) + i;
                if (p > pagination.totalPages) return null;
                return (
                  <button key={p} onClick={() => setPage(p)}
                    className={`btn-sm ${p === page ? 'bg-[var(--gold)] text-black' : 'bg-[var(--dark3)] border border-[var(--border)] text-[var(--text-secondary)]'}`}>
                    {p}
                  </button>
                );
              })}
              <button disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} className="btn-sm bg-[var(--dark3)] border border-[var(--border)] text-[var(--text-secondary)] disabled:opacity-30">التالي</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
