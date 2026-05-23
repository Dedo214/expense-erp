import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Layout() {
  const { user, logout, toggleTheme, theme, getNavItems } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = getNavItems();
  const currentPath = location.pathname;

  const currentNavItem = navItems.find(i => i.type === 'item' && i.path === currentPath);
  const pageTitle = currentNavItem?.label || 'ERP';

  const notifications = [
    { id: 1, title: 'مصروف جديد بانتظار الموافقة', time: 'منذ 5 دقائق', type: 'warning' },
    { id: 2, title: 'تم اعتماد مصروفك رقم EXP-2024-0015', time: 'منذ ساعة', type: 'success' },
    { id: 3, title: 'تذكير: تسوية نهاية الشهر', time: 'منذ 3 ساعات', type: 'info' },
  ];

  const [showNotif, setShowNotif] = useState(false);

  return (
    <div className="flex min-h-screen bg-black">
      <div className={`sidebar fixed top-0 right-0 bottom-0 w-[260px] bg-[var(--dark2)] border-l border-[var(--border)] flex flex-col z-[100] ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="p-5 pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] rounded-xl flex items-center justify-center text-xl flex-shrink-0">🏗️</div>
            <div>
              <h2 className="text-sm font-extrabold text-[var(--text-primary)]">ERP مصروفات</h2>
              <p className="text-[11px] text-[var(--text-secondary)]">نظام الإدارة المالية</p>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dark)] flex items-center justify-center font-bold text-sm text-black flex-shrink-0">
            {user?.fullName?.charAt(0) || 'م'}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-semibold truncate">{user?.fullName || 'المستخدم'}</h4>
            <span className="inline-block px-2 py-0.5 bg-[rgba(201,168,76,0.15)] border border-[rgba(201,168,76,0.3)] rounded-full text-[10px] text-[var(--gold)] mt-0.5">
              {user?.roleLabel || user?.role}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          {navItems.map((item, i) =>
            item.type === 'section' ? (
              <div key={i} className="text-[10px] font-bold text-[var(--text-muted)] tracking-wider uppercase px-2 pt-4 pb-1.5">
                {item.label}
              </div>
            ) : (
              <div
                key={item.key}
                className={`nav-item ${currentPath === item.path ? 'active' : ''}`}
                onClick={() => { navigate(item.path); setMobileOpen(false); }}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </div>
            )
          )}
        </nav>

        <div className="p-3 border-t border-[var(--border)]">
          <div className="text-[11px] text-[var(--text-muted)] text-center mb-2 pb-2 border-b border-[var(--border-light)]">
            آخر دخول: اليوم
          </div>
          <button
            onClick={logout}
            className="w-full py-2.5 bg-[rgba(231,76,60,0.1)] border border-[rgba(231,76,60,0.2)] rounded-[var(--radius-sm)] text-[#E74C3C] font-cairo text-xs font-semibold cursor-pointer transition-all duration-200 flex items-center justify-center gap-2 hover:bg-[rgba(231,76,60,0.2)]"
          >
            🚪 تسجيل الخروج
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-screen flex flex-col mr-0 md:mr-[260px]">
        <div className="h-16 bg-[var(--dark2)] border-b border-[var(--border)] flex items-center justify-between px-4 md:px-7 sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <button className="md:hidden w-9 h-9 bg-[var(--dark3)] border border-[var(--border)] rounded-lg flex items-center justify-center cursor-pointer" onClick={() => setMobileOpen(!mobileOpen)}>
              ☰
            </button>
            <div>
              <h2 className="text-base md:text-lg font-bold">{pageTitle}</h2>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="relative">
              <button
                className="w-9 h-9 bg-[var(--dark3)] border border-[var(--border)] rounded-lg flex items-center justify-center cursor-pointer hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all"
                onClick={() => setShowNotif(!showNotif)}
              >
                🔔
                <span className="absolute top-1.5 left-1.5 w-2 h-2 bg-danger rounded-full border-2 border-[var(--dark2)]"></span>
              </button>
              {showNotif && (
                <div className="absolute left-0 top-12 w-80 bg-[var(--dark2)] border border-[var(--border)] rounded-xl shadow-card z-[60] p-4 animate-fadeIn">
                  <h3 className="text-sm font-bold mb-3">الإشعارات</h3>
                  {notifications.map(n => (
                    <div key={n.id} className="flex items-start gap-3 py-3 border-b border-[var(--border-light)] last:border-b-0">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs flex-shrink-0 ${
                        n.type === 'warning' ? 'bg-[rgba(243,156,18,0.12)] text-[#F39C12]' :
                        n.type === 'success' ? 'bg-[rgba(46,204,113,0.12)] text-[#2ECC71]' :
                        'bg-[rgba(52,152,219,0.12)] text-[#3498DB]'
                      }`}>
                        {n.type === 'warning' ? '⚠️' : n.type === 'success' ? '✅' : '💡'}
                      </span>
                      <div className="flex-1">
                        <p className="text-xs">{n.title}</p>
                        <span className="text-[10px] text-[var(--text-muted)]">{n.time}</span>
                      </div>
                      <div className="w-2 h-2 bg-[var(--gold)] rounded-full flex-shrink-0 mt-1.5"></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              className="h-9 px-3.5 bg-[var(--dark3)] border border-[var(--border)] rounded-lg text-[var(--text-secondary)] text-xs cursor-pointer transition-all hover:border-[var(--gold)] hover:text-[var(--gold)] flex items-center gap-1.5"
              onClick={toggleTheme}
            >
              <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
              <span className="hidden md:inline">{theme === 'dark' ? 'فاتح' : 'داكن'}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 md:p-7">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
