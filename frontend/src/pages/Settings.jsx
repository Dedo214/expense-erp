import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Settings() {
  const { toggleTheme, theme } = useAuth();

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-extrabold">⚙️ الإعدادات</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">إعدادات النظام والتفضيلات</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <div className="card-header"><div className="card-title">🎨 واجهة النظام</div></div>
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center p-3.5 bg-[var(--dark3)] rounded-lg">
              <div>
                <p className="text-xs font-semibold">الوضع الداكن</p>
                <p className="text-[10px] text-[var(--text-secondary)]">تفعيل المظهر الداكن للواجهة</p>
              </div>
              <button onClick={toggleTheme} className="btn-gold">تبديل</button>
            </div>
            <div className="flex justify-between items-center p-3.5 bg-[var(--dark3)] rounded-lg">
              <div>
                <p className="text-xs font-semibold">اتجاه الواجهة</p>
                <p className="text-[10px] text-[var(--text-secondary)]">RTL — من اليمين لليسار</p>
              </div>
              <span className="badge-success text-[10px] px-2 py-0.5 rounded-full">✅ مفعّل</span>
            </div>
            <div className="flex justify-between items-center p-3.5 bg-[var(--dark3)] rounded-lg">
              <div>
                <p className="text-xs font-semibold">الإشعارات</p>
                <p className="text-[10px] text-[var(--text-secondary)]">إشعارات داخل النظام</p>
              </div>
              <span className="badge-success text-[10px] px-2 py-0.5 rounded-full">✅ مفعّلة</span>
            </div>
            <div className="flex justify-between items-center p-3.5 bg-[var(--dark3)] rounded-lg">
              <div>
                <p className="text-xs font-semibold">اللغة</p>
                <p className="text-[10px] text-[var(--text-secondary)]">لغة الواجهة العربية</p>
              </div>
              <span className="badge-success text-[10px] px-2 py-0.5 rounded-full">🇸🇪 العربية</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">🔐 الأمان</div></div>
          <div className="flex flex-col gap-3">
            <div className="p-3.5 bg-[var(--dark3)] rounded-lg">
              <p className="text-xs font-semibold mb-2">تغيير كلمة المرور</p>
              <input type="password" className="form-control mb-2" placeholder="كلمة المرور الحالية" />
              <input type="password" className="form-control mb-2" placeholder="كلمة المرور الجديدة" />
              <button onClick={() => toast.success('🔐 تم تحديث كلمة المرور')} className="btn-gold">حفظ</button>
            </div>
            <div className="p-3.5 bg-[rgba(46,204,113,0.05)] border border-[rgba(46,204,113,0.2)] rounded-lg">
              <p className="text-xs font-semibold text-success">🛡️ حالة الأمان: ممتاز</p>
              <p className="text-[10px] text-[var(--text-secondary)] mt-1">آخر تسجيل دخول: اليوم</p>
              <p className="text-[10px] text-[var(--text-secondary)]">المصادقة الثنائية: غير مفعلة</p>
            </div>
            <div className="p-3.5 bg-[rgba(52,152,219,0.05)] border border-[rgba(52,152,219,0.2)] rounded-lg">
              <p className="text-xs font-semibold text-info">📋 معلومات النظام</p>
              <div className="text-[10px] text-[var(--text-secondary)] space-y-1 mt-1">
                <p>الإصدار: 1.0.0</p>
                <p>آخر تحديث: 2024</p>
                <p>قاعدة البيانات: PostgreSQL</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">🏢 معلومات الشركة</div></div>
          <div className="space-y-3">
            {[
              { label: 'اسم الشركة', value: 'شركة المقاولات العامة' },
              { label: 'السجل التجاري', value: 'CR-XXXXXXXX' },
              { label: 'الرقم الضريبي', value: 'VAT-XXXXXXXX' },
              { label: 'العنوان', value: 'الرياض، المملكة العربية السعودية' },
              { label: 'الهاتف', value: '966-11-XXX-XXXX' },
              { label: 'البريد الإلكتروني', value: 'info@company.com' },
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center p-2.5 bg-[var(--dark3)] rounded-lg">
                <span className="text-[11px] text-[var(--text-secondary)]">{item.label}</span>
                <span className="text-[11px] font-semibold">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">⚡ الإجراءات السريعة</div></div>
          <div className="space-y-3">
            <button onClick={() => toast.success('📦 تم إنشاء نسخة احتياطية')} className="w-full p-3 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs cursor-pointer flex items-center gap-2 hover:border-[var(--gold)] transition-all">
              📦 إنشاء نسخة احتياطية
            </button>
            <button onClick={() => toast.success('🔄 تمت استعادة البيانات')} className="w-full p-3 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs cursor-pointer flex items-center gap-2 hover:border-[var(--gold)] transition-all">
              🔄 استعادة نسخة احتياطية
            </button>
            <button onClick={() => toast.success('📊 تم تصدير سجل التدقيق')} className="w-full p-3 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-xs cursor-pointer flex items-center gap-2 hover:border-[var(--gold)] transition-all">
              📊 تصدير سجل التدقيق
            </button>
            <button onClick={() => toast.error('⚠️ سيتم مسح جميع البيانات')} className="w-full p-3 bg-[rgba(231,76,60,0.1)] border border-[rgba(231,76,60,0.2)] rounded-lg text-xs cursor-pointer flex items-center gap-2 text-danger hover:bg-[rgba(231,76,60,0.15)] transition-all">
              🗑️ إعادة تعيين النظام
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
