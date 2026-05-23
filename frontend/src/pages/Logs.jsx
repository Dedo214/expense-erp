export default function Logs() {
  const ACTIVITY_LOG = [
    { icon: '✅', text: 'اعتمد أحمد الزهراني مصروف بقيمة 1,850 ريال', time: 'منذ 10 دقائق', color: 'rgba(46,204,113,0.15)', textColor: 'var(--success)' },
    { icon: '➕', text: 'أضاف خالد العمري مصروف وقود جديد', time: 'منذ 25 دقيقة', color: 'rgba(201,168,76,0.15)', textColor: 'var(--gold)' },
    { icon: '❌', text: 'رفض المحاسب طلب مصروف مواد — غير مكتملة المستندات', time: 'منذ ساعة', color: 'rgba(231,76,60,0.15)', textColor: 'var(--danger)' },
    { icon: '👤', text: 'تم إضافة موظف جديد: سلطان الشمري', time: 'منذ 2 ساعة', color: 'rgba(52,152,219,0.15)', textColor: 'var(--info)' },
    { icon: '💰', text: 'منح سلفة 15,000 ريال لأحمد الزهراني', time: 'منذ 3 ساعات', color: 'rgba(243,156,18,0.15)', textColor: 'var(--warning)' },
    { icon: '📊', text: 'تم إنشاء تقرير يناير الشهري', time: 'أمس', color: 'rgba(46,204,113,0.15)', textColor: 'var(--success)' },
    { icon: '🔐', text: 'تسجيل دخول من عنوان IP جديد', time: 'أمس', color: 'rgba(52,152,219,0.15)', textColor: 'var(--info)' },
    { icon: '✏️', text: 'تحديث بيانات مشروع أبراج الخليج', time: 'أمس', color: 'rgba(201,168,76,0.15)', textColor: 'var(--gold)' },
    { icon: '📄', text: 'تم إنشاء كشف تسوية لشهر يناير', time: 'قبل يومين', color: 'rgba(46,204,113,0.15)', textColor: 'var(--success)' },
    { icon: '⚙️', text: 'تغيير إعدادات النظام — تحديث حد الموافقة', time: 'قبل 3 أيام', color: 'rgba(155,89,182,0.15)', textColor: '#9B59B6' },
  ];

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-extrabold">📜 سجل النشاطات</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">جميع عمليات النظام والتسجيلات</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><div className="card-title">🕐 سجل النشاط التفصيلي</div></div>
        <div className="space-y-0">
          {ACTIVITY_LOG.map((a, i) => (
            <div key={i} className="flex gap-3.5 py-2.5 relative last:pb-0">
              {i < ACTIVITY_LOG.length - 1 && (
                <div className="absolute right-[15px] top-9 bottom-0 w-px bg-[var(--border)]"></div>
              )}
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs z-[1] flex-shrink-0"
                style={{ background: a.color, color: a.textColor }}>
                {a.icon}
              </div>
              <div className="flex-1">
                <p className="text-xs mb-0.5">{a.text}</p>
                <span className="text-[10px] text-[var(--text-muted)]">{a.time}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
