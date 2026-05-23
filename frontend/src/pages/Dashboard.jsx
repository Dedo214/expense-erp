import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { expensesAPI, reportsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('month');

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats', period],
    queryFn: () => reportsAPI.getDashboard({ period }).then(r => r.data),
  });

  const { data: expensesRaw } = useQuery({
    queryKey: ['expenses-pending'],
    queryFn: () => expensesAPI.list({ status: 'pending', limit: 5 }).then(r => r.data),
  });

  if (!user) return null;

  const isFinance = ['super_admin', 'admin', 'accountant'].includes(user.role);

  const statCards = [
    { icon: '💰', label: 'إجمالي المصروفات', value: statsData?.totalExpenses || 0, change: '+12.4%', dir: 'up', color: 'rgba(201,168,76,0.18)' },
    { icon: '✅', label: 'مصروفات معتمدة', value: statsData?.approvedTotal || 0, change: '+8.2%', dir: 'up', color: 'rgba(46,204,113,0.18)' },
    { icon: '⏳', label: 'قيد المراجعة', value: statsData?.pendingCount || 0, change: 'طلبات', dir: '', color: 'rgba(243,156,18,0.18)' },
    { icon: '❌', label: 'مصروفات مرفوضة', value: statsData?.rejectedTotal || 0, change: '-2.1%', dir: 'down', color: 'rgba(231,76,60,0.18)' },
    { icon: '👥', label: 'موظفون نشطون', value: statsData?.employeeStats?.active || 0, change: '', dir: '', color: 'rgba(52,152,219,0.18)' },
    { icon: '🏗️', label: 'مشاريع جارية', value: statsData?.projectStats?.active || 0, change: '', dir: '', color: 'rgba(155,89,182,0.18)' },
  ];

  const pendingExpenses = expensesRaw?.data || [];

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold">📊 لوحة التحكم الرئيسية</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">ملخص يومي وشهري لجميع المصروفات</p>
        </div>
        <select
          className="filter-select bg-[var(--dark3)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          <option value="week">هذا الأسبوع</option>
          <option value="month">هذا الشهر</option>
          <option value="year">هذه السنة</option>
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-7">
        {statCards.map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-icon" style={{ background: s.color }}>{s.icon}</div>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] mb-1">
              {typeof s.value === 'number' ? s.value.toLocaleString() : s.value}
              {s.label.includes('مصروفات') ? ' ﷼' : ''}
            </div>
            <div className="text-xs text-[var(--text-secondary)] font-medium">{s.label}</div>
            {s.change && (
              <div className={`text-[11px] mt-2 flex items-center gap-1 ${s.dir === 'up' ? 'text-success' : s.dir === 'down' ? 'text-danger' : 'text-[var(--text-muted)]'}`}>
                {s.dir === 'up' ? '▲' : s.dir === 'down' ? '▼' : ''} {s.change}
              </div>
            )}
          </div>
        ))}
      </div>

      {isFinance && (
        <div className="card mb-5">
          <div className="card-header">
            <div className="card-title">
              <div className="w-7 h-7 rounded-lg bg-[rgba(243,156,18,0.15)] flex items-center justify-center text-sm">📋</div>
              المصروفات الأخيرة — بانتظار الموافقة
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--dark3)]">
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
                {pendingExpenses.length === 0 ? (
                  <tr><td colSpan={7} className="text-center p-5 text-[var(--text-muted)]">لا توجد مصروفات معلقة</td></tr>
                ) : pendingExpenses.map((e) => (
                  <tr key={e.id} className="border-b border-[var(--border-light)] hover:bg-[rgba(255,255,255,0.02)]">
                    <td className="p-3">{e.employee_name}</td>
                    <td className="p-3">{e.category_name}</td>
                    <td className="p-3 font-bold text-[var(--gold)]">{e.amount?.toLocaleString()} ﷼</td>
                    <td className="p-3">{e.project_name || '-'}</td>
                    <td className="p-3">{new Date(e.expense_date).toLocaleDateString('ar-SA')}</td>
                    <td className="p-3"><span className="badge-warning text-xs px-2.5 py-1 rounded-full">⏳ معلق</span></td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button className="btn-sm bg-[rgba(46,204,113,0.15)] border border-[rgba(46,204,113,0.3)] text-[#2ECC71] px-2">✅</button>
                        <button className="btn-sm bg-[rgba(231,76,60,0.12)] border border-[rgba(231,76,60,0.25)] text-[#E74C3C] px-2">❌</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <div className="w-7 h-7 rounded-lg bg-[rgba(201,168,76,0.15)] flex items-center justify-center text-sm">📈</div>
              المصروفات الشهرية
            </div>
          </div>
          <div className="h-[220px] flex items-center justify-center text-[var(--text-muted)] text-sm">
            {statsLoading ? 'جاري تحميل البيانات...' : (
              <MonthlyChart data={statsData?.monthlyData || []} />
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <div className="w-7 h-7 rounded-lg bg-[rgba(52,152,219,0.15)] flex items-center justify-center text-sm">🍩</div>
              توزيع حسب النوع
            </div>
          </div>
          <div className="h-[180px] flex items-center justify-center text-[var(--text-muted)] text-sm">
            {statsLoading ? 'جاري تحميل البيانات...' : (
              <CategoryChart data={statsData?.categoryBreakdown || []} />
            )}
          </div>
          <div className="flex flex-wrap gap-3 mt-3">
            {(statsData?.categoryBreakdown || []).slice(0, 6).map((cat, i) => (
              <div key={i} className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                <div className="w-2.5 h-2.5 rounded" style={{ background: COLORS[i % COLORS.length] }}></div>
                {cat.icon} {cat.name_ar}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const COLORS = ['#C9A84C', '#3498DB', '#2ECC71', '#E74C3C', '#9B59B6', '#F39C12'];

function MonthlyChart({ data }) {
  if (!data || data.length === 0) {
    return <div className="text-center text-[var(--text-muted)]">لا توجد بيانات متاحة</div>;
  }
  const maxVal = Math.max(...data.map(d => parseFloat(d.total)), 1);
  return (
    <div className="flex items-end gap-2 h-[200px] pt-4">
      {data.map((d, i) => {
        const pct = (parseFloat(d.total) / maxVal) * 100;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <span className="text-[10px] text-[var(--text-secondary)] font-medium">
              {Math.round(parseFloat(d.total) / 1000)}k
            </span>
            <div
              className="w-full rounded-t-md transition-all duration-500"
              style={{ height: `${Math.max(pct, 2)}%`, background: COLORS[i % COLORS.length] }}
            ></div>
            <span className="text-[9px] text-[var(--text-muted)]">{d.month?.slice(-2)}</span>
          </div>
        );
      })}
    </div>
  );
}

function CategoryChart({ data }) {
  if (!data || data.length === 0) {
    return <div className="text-center text-[var(--text-muted)]">لا توجد بيانات</div>;
  }
  const total = data.reduce((s, d) => s + parseFloat(d.total), 0) || 1;
  return (
    <div className="flex flex-col gap-2 w-full">
      {data.slice(0, 4).map((d, i) => {
        const pct = Math.round((parseFloat(d.total) / total) * 100);
        return (
          <div key={i} className="flex items-center gap-3">
            <span className="text-[11px] text-[var(--text-secondary)] w-16 truncate">{d.icon} {d.name_ar}</span>
            <div className="flex-1 h-3 bg-[var(--dark4)] rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }}></div>
            </div>
            <span className="text-[11px] text-[var(--text-primary)] font-semibold w-10 text-left">{pct}%</span>
          </div>
        );
      })}
    </div>
  );
}
