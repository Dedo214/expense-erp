import { useQuery } from '@tanstack/react-query';
import { treasuryAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Treasury() {
  const { data: summaryData } = useQuery({ queryKey: ['treasury-summary'], queryFn: () => treasuryAPI.getSummary().then(r => r.data) });
  const { data: transData } = useQuery({ queryKey: ['treasury-transactions'], queryFn: () => treasuryAPI.getTransactions({ limit: 10 }).then(r => r.data) });

  const s = summaryData || {};
  const transactions = transData?.data || [];

  const ADVANCES = [
    { emp: 'أحمد الزهراني', given: 15000, spent: 11200, remaining: 3800, status: 'low' },
    { emp: 'خالد العمري', given: 20000, spent: 8400, remaining: 11600, status: 'ok' },
    { emp: 'فهد القحطاني', given: 10000, spent: 9200, remaining: 800, status: 'critical' },
    { emp: 'محمد السالم', given: 5000, spent: 2100, remaining: 2900, status: 'ok' },
  ];

  const transIcons = { deposit: '💰', withdrawal: '💸', transfer: '🔄', advance_granted: '💼', advance_returned: '↩️', expense_payment: '📋' };

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-extrabold">🏦 الخزينة والسلف المالية</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">إدارة السيولة والسلف والمعاملات المالية</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <div className="bg-gradient-to-br from-[var(--dark2)] to-[var(--dark3)] border border-[rgba(201,168,76,0.3)] rounded-xl p-6 relative overflow-hidden">
          <div className="absolute -top-10 -left-10 w-[180px] h-[180px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(201,168,76,0.12) 0%, transparent 70%)' }}></div>
          <div className="relative">
            <div className="text-xs text-[var(--text-secondary)]">💰 إجمالي الخزينة الرئيسية</div>
            <div className="text-3xl font-black text-[var(--gold)] my-3">{s.mainBalance?.toLocaleString() || '0'}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">ريال سعودي</div>
            <div className="flex gap-2.5 mt-5">
              <button onClick={() => toast('💰 فتح نموذج الإيداع', { icon: '💰' })} className="btn-gold">إيداع</button>
              <button onClick={() => toast('📤 فتح نموذج السحب', { icon: '📤' })} className="btn-sm bg-transparent border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]">سحب</button>
            </div>
          </div>
        </div>

        <div className="card border-[rgba(52,152,219,0.3)]">
          <div className="w-11 h-11 rounded-xl bg-[rgba(52,152,219,0.15)] flex items-center justify-center text-xl mb-3">💼</div>
          <div className="text-2xl font-extrabold text-info">{(s.advancesTotal || 0).toLocaleString()} ﷼</div>
          <div className="text-xs text-[var(--text-secondary)]">إجمالي السلف الممنوحة</div>
          <div className="progress-bar mt-4"><div className="progress-fill" style={{ width: '65%', background: 'var(--info)' }}></div></div>
          <p className="text-[10px] text-[var(--text-muted)] mt-1.5">65% من الحد الأقصى المعتمد</p>
        </div>

        <div className="card border-[rgba(46,204,113,0.3)]">
          <div className="w-11 h-11 rounded-xl bg-[rgba(46,204,113,0.15)] flex items-center justify-center text-xl mb-3">↩️</div>
          <div className="text-2xl font-extrabold text-success">{(s.advancesRecovered || 0).toLocaleString()} ﷼</div>
          <div className="text-xs text-[var(--text-secondary)]">إجمالي الاستردادات</div>
          <div className="progress-bar mt-4"><div className="progress-fill green" style={{ width: '72%' }}></div></div>
          <p className="text-[10px] text-[var(--text-muted)] mt-1.5">72% من السلف المستردة</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <div className="card-header">
            <div className="card-title">📋 سلف الموظفين</div>
            <button onClick={() => toast('💰 فتح نموذج منح سلفة', { icon: '💰' })} className="card-action bg-[rgba(201,168,76,0.1)] border border-[rgba(201,168,76,0.3)] rounded-lg px-3 py-1.5 text-xs font-bold text-[var(--gold)] cursor-pointer">منح سلفة</button>
          </div>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--dark3)]">
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الموظف</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">المبلغ</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">المتبقي</th>
                <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {ADVANCES.map((a, i) => (
                <tr key={i} className="border-b border-[var(--border-light)]">
                  <td className="p-3">{a.emp}</td>
                  <td className="p-3 text-info font-medium">{a.given.toLocaleString()} ﷼</td>
                  <td className="p-3 font-bold" style={{ color: a.status === 'critical' ? 'var(--danger)' : a.status === 'low' ? 'var(--warning)' : 'var(--success)' }}>
                    {a.remaining.toLocaleString()} ﷼
                  </td>
                  <td className="p-3">
                    {a.status === 'ok' ? <span className="badge-success text-[10px] px-2 py-0.5 rounded-full">✅ كافي</span> :
                     a.status === 'low' ? <span className="badge-warning text-[10px] px-2 py-0.5 rounded-full">⚠️ منخفض</span> :
                     <span className="badge-danger text-[10px] px-2 py-0.5 rounded-full">🔴 حرج</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">📜 سجل المعاملات</div></div>
          {transactions.length === 0 ? (
            <div className="text-center py-6 text-[var(--text-muted)] text-xs">لا توجد معاملات</div>
          ) : transactions.map((t, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 border-b border-[var(--border-light)] last:border-b-0">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base"
                style={{ background: parseFloat(t.amount) > 0 ? 'rgba(46,204,113,0.12)' : 'rgba(231,76,60,0.12)' }}>
                {transIcons[t.type] || '📄'}
              </div>
              <div className="flex-1">
                <p className="text-xs">{t.description}</p>
                <span className="text-[10px] text-[var(--text-muted)]">{new Date(t.created_at).toLocaleDateString('ar-SA')}</span>
              </div>
              <span className="text-xs font-bold" style={{ color: parseFloat(t.amount) > 0 ? 'var(--success)' : 'var(--danger)' }}>
                {parseFloat(t.amount) > 0 ? '+' : ''}{t.amount?.toLocaleString()} ﷼
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
