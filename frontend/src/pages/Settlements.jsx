import { useQuery } from '@tanstack/react-query';
import { settlementsAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Settlements() {
  const { data, isLoading } = useQuery({
    queryKey: ['settlements'],
    queryFn: () => settlementsAPI.list({ limit: 50 }).then(r => r.data),
  });

  const settlements = data?.data || [];

  if (isLoading) return <div className="text-center py-10 text-[var(--text-muted)]">جاري التحميل...</div>;

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold">⚖️ التسويات المالية</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">مراجعة واعتماد مصروفات الموظفين</p>
        </div>
        <button onClick={() => toast('📄 تم إنشاء تسوية مالية جديدة', { icon: '📄' })} className="btn-gold">📄 إنشاء تسوية</button>
      </div>

      <div className="flex gap-2 mb-5 flex-wrap">
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer">
          <option>جميع الموظفين</option>
        </select>
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer">
          <option>جميع المشاريع</option>
        </select>
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer">
          <option>هذا الشهر</option>
          <option>الشهر الماضي</option>
          <option>آخر 3 أشهر</option>
        </select>
        <button className="btn-sm bg-transparent border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]">🔍 بحث</button>
        <button onClick={() => toast('📥 جاري تصدير PDF...', { icon: '📥' })} className="btn-gold">📥 تصدير PDF</button>
      </div>

      {settlements.length === 0 ? (
        <div className="card text-center py-10">
          <div className="text-3xl mb-3">⚖️</div>
          <p className="text-[var(--text-muted)]">لا توجد تسويات بعد</p>
          <button className="btn-gold mt-4" onClick={() => toast('📄 تم إنشاء أول تسوية', { icon: '📄' })}>إنشاء أول تسوية</button>
        </div>
      ) : settlements.map((s) => (
        <div key={s.id} className="bg-[var(--dark3)] border border-[var(--border)] rounded-xl p-5 mb-3.5 transition-all hover:border-[rgba(201,168,76,0.25)]">
          <div className="flex justify-between items-start mb-3.5">
            <div>
              <p className="text-sm font-bold">{s.employee_name}</p>
              <p className="text-[11px] text-[var(--text-secondary)]">— {s.project_name || 'عام'}</p>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">📅 {s.period_label} | {s.settlement_number}</p>
            </div>
            <div className="text-left">
              <div className="text-xl font-extrabold text-[var(--gold)]">{parseFloat(s.total_expenses || 0).toLocaleString()} ﷼</div>
              <p className="text-[10px] text-[var(--text-secondary)]">الإجمالي</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 my-3.5 p-3.5 bg-[var(--dark4)] rounded-lg">
            <div className="text-center"><p className="text-[10px] text-success">✅ معتمد</p><p className="text-sm font-bold text-success">{parseFloat(s.total_approved || 0).toLocaleString()} ﷼</p></div>
            <div className="text-center"><p className="text-[10px] text-warning">⏳ معلق</p><p className="text-sm font-bold text-warning">{parseFloat(s.total_pending || 0).toLocaleString()} ﷼</p></div>
            <div className="text-center"><p className="text-[10px] text-danger">❌ مرفوض</p><p className="text-sm font-bold text-danger">{parseFloat(s.total_rejected || 0).toLocaleString()} ﷼</p></div>
          </div>

          {parseFloat(s.total_expenses) > 0 && (
            <>
              <div className="progress-bar"><div className="progress-fill gold" style={{ width: `${Math.round((parseFloat(s.total_approved) / parseFloat(s.total_expenses)) * 100)}%` }}></div></div>
              <p className="text-[10px] text-[var(--text-muted)] mt-1.5">{Math.round((parseFloat(s.total_approved) / parseFloat(s.total_expenses)) * 100)}% معتمد</p>
            </>
          )}

          <div className="flex gap-2 mt-3.5">
            <button onClick={() => toast('✅ تم اعتماد التسوية', { icon: '✅' })} className="btn-gold">✅ اعتماد الكل</button>
            <button onClick={() => toast('🖨️ جاري طباعة كشف التسوية...', { icon: '🖨️' })} className="btn-sm bg-transparent border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]">🖨️ طباعة</button>
            <button onClick={() => toast('📤 جاري تصدير PDF...', { icon: '📤' })} className="btn-sm bg-transparent border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]">📤 PDF</button>
            <button onClick={() => toast('⚠️ تم وضع التسوية قيد المراجعة', { icon: '⚠️' })} className="btn-sm bg-[rgba(231,76,60,0.12)] border border-[rgba(231,76,60,0.25)] text-[#E74C3C]">⚠️ مراجعة</button>
          </div>
        </div>
      ))}
    </div>
  );
}
