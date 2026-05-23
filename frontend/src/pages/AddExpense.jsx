import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { expensesAPI, employeesAPI, projectsAPI } from '../services/api';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

export default function AddExpense() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    employee_id: '', category_id: '', project_id: '', amount: '',
    description: '', payment_method: 'cash', invoice_number: '',
    expense_date: new Date().toISOString().split('T')[0], notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);

  const { data: employeesRaw } = useQuery({ queryKey: ['employees-list'], queryFn: () => employeesAPI.list({ limit: 100 }).then(r => r.data) });
  const { data: projectsRaw } = useQuery({ queryKey: ['projects-list'], queryFn: () => projectsAPI.list({ limit: 100 }).then(r => r.data) });

  const CATEGORIES = [
    { id: 'cat_transport', name: '🚗 مواصلات ونقل' }, { id: 'cat_tips', name: '💰 مكافآت وبقشيش' },
    { id: 'cat_food', name: '🍽️ وجبات وضيافة' }, { id: 'cat_materials', name: '🔧 مواد ومستلزمات' },
    { id: 'cat_tools', name: '🛠️ أدوات ومعدات' }, { id: 'cat_fuel', name: '⛽ وقود' },
    { id: 'cat_maintenance', name: '🔩 صيانة' }, { id: 'cat_general', name: '📦 مصروفات عامة' },
  ];

  const employees = employeesRaw?.data || [];
  const projects = projectsRaw?.data || [];

  const updateField = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.employee_id || !form.category_id || !form.amount) {
      toast.error('⚠️ يرجى ملء جميع الحقول الإلزامية');
      return;
    }
    setLoading(true);
    try {
      await expensesAPI.create(form);
      toast.success('✅ تم حفظ المصروف وإرساله للمراجعة');
      navigate('/expenses');
    } catch (err) {
      toast.error(err.response?.data?.message || '❌ فشل في حفظ المصروف');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-extrabold">➕ إضافة مصروف جديد</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">سجّل مصروفاتك اليومية وارفع المستندات</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card">
            <div className="card-header"><div className="card-title">📝 تفاصيل المصروف</div></div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="form-label">الموظف *</label>
                <select className="form-select" value={form.employee_id} onChange={(e) => updateField('employee_id', e.target.value)}>
                  <option value="">-- اختر الموظف --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.employee_code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">نوع المصروف *</label>
                <select className="form-select" value={form.category_id} onChange={(e) => updateField('category_id', e.target.value)}>
                  <option value="">-- اختر النوع --</option>
                  {CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="form-label">المبلغ (ريال) *</label>
                <input type="number" className="form-control" placeholder="0.00" min="0.01" step="0.01"
                  value={form.amount} onChange={(e) => updateField('amount', e.target.value)} />
              </div>
              <div>
                <label className="form-label">طريقة الدفع</label>
                <select className="form-select" value={form.payment_method} onChange={(e) => updateField('payment_method', e.target.value)}>
                  <option value="cash">💵 نقدي</option>
                  <option value="card">💳 بطاقة</option>
                  <option value="transfer">🏦 تحويل بنكي</option>
                  <option value="advance">📋 من السلفة</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="form-label">المشروع / الموقع</label>
                <select className="form-select" value={form.project_id} onChange={(e) => updateField('project_id', e.target.value)}>
                  <option value="">-- اختر المشروع --</option>
                  {projects.map(proj => (
                    <option key={proj.id} value={proj.id}>{proj.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">التاريخ</label>
                <input type="date" className="form-control" value={form.expense_date}
                  onChange={(e) => updateField('expense_date', e.target.value)} />
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label">رقم الفاتورة (اختياري)</label>
              <input type="text" className="form-control" placeholder="INV-2024-XXXX"
                value={form.invoice_number} onChange={(e) => updateField('invoice_number', e.target.value)} />
            </div>

            <div className="mb-4">
              <label className="form-label">وصف المصروف</label>
              <textarea className="form-textarea w-full bg-[var(--dark3)] border border-[var(--border)] rounded-lg px-4 py-3 text-[var(--text-primary)] font-cairo text-sm outline-none resize-y min-h-[80px] transition-all focus:border-[var(--gold)]"
                placeholder="أدخل وصفاً تفصيلياً للمصروف..." value={form.description} onChange={(e) => updateField('description', e.target.value)} />
            </div>

            <button type="submit" disabled={loading}
              className="btn-primary flex items-center justify-center gap-2 mt-2">
              {loading ? <><span className="animate-spin">⏳</span> جاري الحفظ...</> : <>✅ حفظ المصروف</>}
            </button>
          </div>

          <div>
            <div className="card mb-4">
              <div className="card-header"><div className="card-title">📎 رفع المستندات</div></div>
              <div className="border-2 border-dashed border-[var(--border)] rounded-xl p-7 text-center cursor-pointer transition-all hover:border-[var(--gold)] hover:bg-[rgba(201,168,76,0.03)]"
                onClick={() => document.getElementById('file-input').click()}>
                <div className="text-3xl mb-2.5">📄</div>
                <p className="text-xs text-[var(--text-secondary)]">اسحب الملفات هنا أو اضغط للرفع</p>
                <span className="text-[10px] text-[var(--text-muted)]">PDF, JPG, PNG — الحجم الأقصى 10MB</span>
                <input id="file-input" type="file" multiple className="hidden" onChange={(e) => setFiles([...e.target.files])} />
              </div>
              {files.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {Array.from(files).map((f, i) => (
                    <div key={i} className="flex items-center gap-2.5 p-2.5 bg-[var(--dark3)] rounded-lg text-xs">
                      <span>📎</span>
                      <span className="flex-1">{f.name}</span>
                      <span className="text-success">✅ تم الرفع</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header"><div className="card-title">💡 ملاحظات</div></div>
              <textarea className="form-textarea w-full bg-[var(--dark3)] border border-[var(--border)] rounded-lg px-4 py-3 text-[var(--text-primary)] font-cairo text-sm outline-none resize-y min-h-[80px] transition-all focus:border-[var(--gold)]"
                placeholder="أضف أي ملاحظات إضافية..." value={form.notes} onChange={(e) => updateField('notes', e.target.value)} />
              <div className="mt-3.5 p-3.5 bg-[var(--dark3)] rounded-lg border-r-3 border-[var(--gold)] text-xs text-[var(--text-secondary)]">
                📌 تذكير: تأكد من رفع الفواتير الأصلية لجميع المصروفات التي تزيد عن 500 ريال.
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
