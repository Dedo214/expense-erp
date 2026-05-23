import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { projectsAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Projects() {
  const [showModal, setShowModal] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsAPI.list({ limit: 50 }).then(r => r.data),
  });

  const projects = data?.data || [];
  const maxBudget = Math.max(...projects.map(p => parseFloat(p.budget)), 1);

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold">🏗️ إدارة المشاريع</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">متابعة ميزانيات وتكاليف المشاريع</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-gold">➕ مشروع جديد</button>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-[var(--text-muted)]">جاري التحميل...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-5">
            {projects.length === 0 ? (
              <div className="col-span-full text-center py-10 text-[var(--text-muted)]">لا توجد مشاريع</div>
            ) : projects.map((p) => {
              const pct = p.budget > 0 ? Math.round((parseFloat(p.spent) / parseFloat(p.budget)) * 100) : 0;
              const barColor = pct > 85 ? 'var(--danger)' : pct > 65 ? 'var(--warning)' : 'var(--gold)';
              return (
                <div key={p.id} className="bg-[var(--dark2)] border border-[var(--border)] rounded-xl p-5 transition-all duration-300 cursor-pointer hover:border-[rgba(201,168,76,0.35)] hover:-translate-y-0.5 hover:shadow-gold">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[rgba(201,168,76,0.2)] to-[rgba(201,168,76,0.05)] border border-[var(--border)] flex items-center justify-center text-xl mb-3.5">
                    {p.icon || '🏗️'}
                  </div>
                  <div className="text-sm font-bold mb-1.5">{p.name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)] mb-3.5">📍 {p.location || p.city || 'غير محدد'}</div>
                  <div className="flex gap-3.5 mb-3.5">
                    <div><label className="block text-[10px] text-[var(--text-muted)]">الميزانية</label><span className="text-xs font-bold">{(parseFloat(p.budget) / 1000000).toFixed(1)}م ﷼</span></div>
                    <div><label className="block text-[10px] text-[var(--text-muted)]">الإنفاق</label><span className="text-xs font-bold" style={{ color: barColor }}>{(parseFloat(p.spent) / 1000000).toFixed(2)}م ﷼</span></div>
                    <div><label className="block text-[10px] text-[var(--text-muted)]">الموظفون</label><span className="text-xs font-bold">{p.employee_count || 0}</span></div>
                  </div>
                  <div className="progress-bar"><div className="progress-fill" style={{ width: `${pct}%`, background: barColor }}></div></div>
                  <div className="flex justify-between mt-1.5">
                    <span className="text-[10px] text-[var(--text-muted)]">{pct}% من الميزانية</span>
                    <span className="badge-success text-[10px] px-2 py-0.5 rounded-full">{p.status === 'active' ? '🟢 نشط' : '📋 مخطط'}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title">📊 مقارنة الميزانية مقابل الإنفاق الفعلي</div></div>
            <div className="h-[250px]">
              <div className="flex items-end gap-3 h-full pt-4">
                {projects.map((p, i) => {
                  const budgetH = (parseFloat(p.budget) / maxBudget) * 100;
                  const spentH = (parseFloat(p.spent) / maxBudget) * 100;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                      <div className="flex flex-col items-center w-full gap-1">
                        <div className="w-full rounded-t-md" style={{ height: `${Math.max(spentH, 1)}%`, background: '#E74C3C', opacity: 0.8 }}></div>
                        <div className="w-full rounded-t-md" style={{ height: `${Math.max(budgetH - spentH, 0.5)}%`, background: '#C9A84C', opacity: 0.7 }}></div>
                      </div>
                      <span className="text-[9px] text-[var(--text-muted)] text-center leading-tight">{p.name?.slice(0, 10)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4 mt-4 justify-center">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <div className="w-3 h-3 rounded bg-[#C9A84C]"></div> الميزانية
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <div className="w-3 h-3 rounded bg-[#E74C3C]"></div> الإنفاق
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-[1000] flex items-center justify-center backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="bg-[var(--dark2)] border border-[var(--border)] rounded-2xl w-[560px] max-w-[95vw] max-h-[90vh] overflow-y-auto p-7 shadow-card animate-fadeIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-bold">➕ إضافة مشروع جديد</h3>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 bg-[var(--dark4)] border-none rounded-lg text-[var(--text-secondary)] cursor-pointer flex items-center justify-center hover:bg-[var(--dark5)] hover:text-[var(--text-primary)]">✕</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div><label className="form-label">اسم المشروع</label><input type="text" className="form-control" placeholder="مشروع الأبراج السكنية" /></div>
              <div><label className="form-label">كود المشروع</label><input type="text" className="form-control" placeholder="PROJ-001" /></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div><label className="form-label">الموقع</label><input type="text" className="form-control" placeholder="الرياض" /></div>
              <div><label className="form-label">الميزانية</label><input type="number" className="form-control" placeholder="0.00" /></div>
            </div>
            <div className="flex gap-2.5 mt-4">
              <button className="btn-primary flex-1" onClick={() => { setShowModal(false); toast.success('✅ تم إنشاء المشروع'); }}>💾 حفظ المشروع</button>
              <button onClick={() => setShowModal(false)} className="py-3.5 px-5 bg-transparent border border-[var(--border)] rounded-lg text-[var(--text-secondary)] text-sm cursor-pointer">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
