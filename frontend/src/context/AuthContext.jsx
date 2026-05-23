import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

const NAV_ITEMS = {
  dashboard: { label: 'لوحة التحكم', icon: '📊', section: 'رئيسي', path: '/dashboard' },
  'add-expense': { label: 'إضافة مصروف', icon: '➕', section: 'المصروفات', path: '/expenses/new' },
  expenses: { label: 'المصروفات', icon: '💼', section: 'المصروفات', path: '/expenses' },
  settlements: { label: 'التسويات', icon: '⚖️', section: 'المصروفات', path: '/settlements' },
  employees: { label: 'الموظفون', icon: '👥', section: 'الإدارة', path: '/employees' },
  projects: { label: 'المشاريع', icon: '🏗️', section: 'الإدارة', path: '/projects' },
  treasury: { label: 'الخزينة', icon: '🏦', section: 'المالية', path: '/treasury' },
  reports: { label: 'التقارير', icon: '📈', section: 'التحليل', path: '/reports' },
  users: { label: 'إدارة المستخدمين', icon: '🔐', section: 'النظام', path: '/users' },
  profile: { label: 'الملف الشخصي', icon: '👤', section: 'النظام', path: '/profile' },
  logs: { label: 'سجل النشاط', icon: '📜', section: 'التحليل', path: '/logs' },
  settings: { label: 'الإعدادات', icon: '⚙️', section: 'النظام', path: '/settings' },
};

const ROLE_NAV_MAP = {
  super_admin: ['dashboard', 'add-expense', 'expenses', 'settlements', 'employees', 'projects', 'treasury', 'reports', 'users', 'profile', 'logs', 'settings'],
  admin: ['dashboard', 'add-expense', 'expenses', 'settlements', 'employees', 'projects', 'treasury', 'reports', 'users', 'profile', 'logs', 'settings'],
  accountant: ['dashboard', 'add-expense', 'expenses', 'settlements', 'projects', 'treasury', 'reports', 'profile'],
  engineer: ['add-expense', 'expenses', 'projects', 'profile'],
  purchasing: ['add-expense', 'expenses', 'projects', 'profile'],
  warehouse: ['add-expense', 'expenses', 'projects', 'profile'],
  driver: ['add-expense', 'expenses', 'profile'],
  employee: ['add-expense', 'expenses', 'profile'],
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      authAPI.checkSession()
        .then((res) => {
          if (res.data.authenticated) {
            const u = res.data.user;
            setUser({
              id: u.id,
              username: u.username,
              fullName: u.full_name,
              email: u.email || '',
              role: u.role_name,
              roleLabel: u.role_label,
              permissions: u.permissions || [],
            });
          } else {
            throw new Error('Session invalid');
          }
        })
        .catch(() => {
          localStorage.removeItem('auth_token');
          localStorage.removeItem('refresh_token');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.body.classList.toggle('light-mode', theme === 'light');
  }, [theme]);

  const login = useCallback(async (username, password) => {
    const response = await authAPI.login({ username, password });
    const { token, refreshToken, user: userData } = response.data;
    localStorage.setItem('auth_token', token);
    localStorage.setItem('refresh_token', refreshToken);
    setUser(userData);
    return userData;
  }, []);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch { /* ignore */ }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('theme', next);
  }, [theme]);

  const getNavItems = useCallback(() => {
    if (!user) return [];
    const keys = ROLE_NAV_MAP[user.role] || ['add-expense', 'expenses'];
    const items = [];
    let lastSection = '';
    keys.forEach((key) => {
      const item = NAV_ITEMS[key];
      if (!item) return;
      if (item.section !== lastSection) {
        items.push({ type: 'section', label: item.section });
        lastSection = item.section;
      }
      items.push({ type: 'item', ...item, key });
    });
    return items;
  }, [user]);

  const hasRole = useCallback((...roles) => user && roles.includes(user.role), [user]);

  return (
    <AuthContext.Provider value={{
      user, setUser, loading, login, logout, theme, toggleTheme,
      isAuthenticated: !!user, getNavItems, hasRole,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
