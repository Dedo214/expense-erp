import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Reports() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['report-expenses'],
    queryFn: () => reportsAPI.getExpenses({}).then(r => r.data),
  });

  const expenses = data?.data || [];

  const handleExportPDF = async () => {
    try {
      const response = await reportsAPI.exportPDF();
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
      toast.success('📥 تم فتح تقرير PDF');
    } catch { toast.error('❌ فشل في تصدير التقرير'); }
  };

  const handleExportExcel = async () => {
    try {
      const response = await reportsAPI.exportExcel();
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${Date.now()}.xlsx`;
      a.click();
      toast.success('📊 تم تحميل ملف Excel');
    } catch { toast.error('❌ فشل في تصدير Excel'); }
  };

  const monthlyData = [];
  const monthlyMap = {};
  expenses.forEach(e => {
    if (e.expense_date) {
      const m = e.expense_date.substring(0, 7);
      monthlyMap[m] = (monthlyMap[m] || 0) + parseFloat(e.amount || 0);
    }
  });
  Object.entries(monthlyMap).slice(-6).forEach(([m, total]) => {
    monthlyData.push({ month: m, total });
  });

  const roleData = {};
  const roleMap = { engineer: 'مهندس', accountant: 'محاسب', warehouse: 'مستودع', purchasing: 'مشتريات', driver: 'سائق', worker: 'عامل' };
  expenses.forEach(e => {
    const role = e.employee_name || 'آخرون';
    roleData[role] = (roleData[role] || 0) + parseFloat(e.amount || 0);
  });

  const rolesExpenses = Object.entries(roleData).slice(0, 6);

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold">📊 التقارير والتحليلات</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">تقارير متقدمة بالتصفية والتصدير</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportPDF} className="btn-gold">📥 تصدير PDF</button>
          <button onClick={handleExportExcel} className="btn-sm bg-transparent border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]">📊 Excel</button>
        </div>
      </div>

      <div className="flex gap-2 mb-5 flex-wrap items-center">
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer"><option>حسب الموظف</option></select>
        <select className="filter-select px-3 py-2 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs text-[var(--text-secondary)] outline-none cursor-pointer"><option>حسب المشروع</option></select>
        <input type="date" className="form-control !w-[150px] !py-2 !text-xs" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <input type="date" className="form-control !w-[150px] !py-2 !text-xs" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <button className="btn-gold">🔍 تطبيق الفلتر</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <div className="card">
          <div className="card-header"><div className="card-title">📈 المصروفات بالأشهر</div></div>
          <div className="h-[220px]">
            {monthlyData.length === 0 ? (
              <div className="text-center py-10 text-[var(--text-muted)] text-sm">لا توجد بيانات</div>
            ) : (
              <div className="flex items-end gap-3 h-[200px] pt-4">
                {monthlyData.map((d, i) => {
                  const maxVal = Math.max(...monthlyData.map(x => x.total), 1);
                  const pct = (d.total / maxVal) * 100;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-[10px] text-[var(--text-secondary)]">{Math.round(d.total / 1000)}k</span>
                      <div className="w-full rounded-t-md transition-all duration-500"
                        style={{ height: `${Math.max(pct, 2)}%`, background: '#C9A84C' }}></div>
                      <span className="text-[9px] text-[var(--text-muted)]">{d.month?.slice(-2)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">👥 مصروفات حسب الموظف</div></div>
          <div className="h-[220px] flex flex-col justify-center gap-2 px-2">
            {rolesExpenses.length === 0 ? (
              <div className="text-center text-[var(--text-muted)] text-sm">لا توجد بيانات</div>
            ) : rolesExpenses.map(([name, total], i) => {
              const maxVal = Math.max(...rolesExpenses.map(x => x[1]), 1);
              const pct = Math.round((total / maxVal) * 100);
              const colors = ['#C9A84C', '#3498DB', '#2ECC71', '#E74C3C', '#9B59B6', '#F39C12'];
              return (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-[11px] text-[var(--text-secondary)] w-16 truncate">{name}</span>
                  <div className="flex-1 h-3 bg-[var(--dark4)] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: colors[i % colors.length] }}></div>
                  </div>
                  <span className="text-[11px] text-[var(--text-primary)] font-semibold w-16 text-left">{total.toLocaleString()} ﷼</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><div className="card-title">📋 التقرير التفصيلي</div></div>
        {isLoading ? (
          <div className="text-center py-8 text-[var(--text-muted)]">جاري التحميل...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--dark3)]">
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الموظف</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">المشروع</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">النوع</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">المبلغ</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">التاريخ</th>
                  <th className="text-right p-3 text-[var(--text-secondary)] font-semibold text-[11px]">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr><td colSpan={6} className="text-center p-8 text-[var(--text-muted)]">لا توجد بيانات</td></tr>
                ) : expenses.slice(0, 15).map((e, i) => (
                  <tr key={i} className="border-b border-[var(--border-light)]">
                    <td className="p-3">{e.employee_name}</td>
                    <td className="p-3">{e.project_name || '-'}</td>
                    <td className="p-3"><span>{e.category_icon}</span> {e.category_name}</td>
                    <td className="p-3 font-bold text-[var(--gold)]">{parseFloat(e.amount || 0).toLocaleString()} ﷼</td>
                    <td className="p-3">{new Date(e.expense_date).toLocaleDateString('ar-SA')}</td>
                    <td className="p-3">
                      {e.status === 'approved' ? <span className="badge-success text-[10px] px-2 py-0.5 rounded-full">معتمد</span> :
                       e.status === 'pending' ? <span className="badge-warning text-[10px] px-2 py-0.5 rounded-full">معلق</span> :
                       <span className="badge-danger text-[10px] px-2 py-0.5 rounded-full">مرفوض</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
