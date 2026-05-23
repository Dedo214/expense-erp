const SCHEMA = `
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  description TEXT DEFAULT '',
  is_system INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS permissions (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  module TEXT NOT NULL,
  description TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  country TEXT DEFAULT 'السعودية',
  phone TEXT DEFAULT '',
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  role_id TEXT NOT NULL REFERENCES roles(id),
  branch_id TEXT REFERENCES branches(id),
  is_active INTEGER DEFAULT 1,
  must_change_password INTEGER DEFAULT 0,
  last_login_at TEXT,
  last_login_ip TEXT DEFAULT '',
  failed_attempts INTEGER DEFAULT 0,
  locked_until TEXT,
  refresh_token TEXT DEFAULT '',
  password_changed_at TEXT DEFAULT (datetime('now')),
  reset_token_hash TEXT DEFAULT '',
  reset_token_expires TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS login_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ip_address TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  device_type TEXT DEFAULT '',
  action TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  employee_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  national_id TEXT DEFAULT '',
  position TEXT NOT NULL,
  department TEXT DEFAULT '',
  role_key TEXT NOT NULL,
  branch_id TEXT REFERENCES branches(id),
  project_id TEXT REFERENCES projects(id),
  hire_date TEXT,
  salary REAL DEFAULT 0,
  bank_name TEXT DEFAULT '',
  bank_account TEXT DEFAULT '',
  iban TEXT DEFAULT '',
  is_active INTEGER DEFAULT 1,
  notes TEXT DEFAULT '',
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  location TEXT DEFAULT '',
  city TEXT DEFAULT '',
  status TEXT DEFAULT 'active' CHECK(status IN ('planned','active','paused','completed','cancelled')),
  budget REAL DEFAULT 0,
  spent REAL DEFAULT 0,
  start_date TEXT,
  end_date TEXT,
  client_name TEXT DEFAULT '',
  client_phone TEXT DEFAULT '',
  contract_number TEXT DEFAULT '',
  manager_id TEXT REFERENCES employees(id),
  branch_id TEXT REFERENCES branches(id),
  is_active INTEGER DEFAULT 1,
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expense_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  icon TEXT DEFAULT '',
  code TEXT UNIQUE NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  expense_number TEXT UNIQUE NOT NULL,
  employee_id TEXT NOT NULL REFERENCES employees(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  category_id TEXT NOT NULL REFERENCES expense_categories(id),
  project_id TEXT REFERENCES projects(id),
  branch_id TEXT REFERENCES branches(id),
  amount REAL NOT NULL CHECK(amount > 0),
  currency TEXT DEFAULT 'SAR',
  exchange_rate REAL DEFAULT 1,
  description TEXT DEFAULT '',
  payment_method TEXT DEFAULT 'cash' CHECK(payment_method IN ('cash','card','transfer','advance')),
  invoice_number TEXT DEFAULT '',
  invoice_date TEXT,
  expense_date TEXT NOT NULL DEFAULT (date('now')),
  status TEXT DEFAULT 'pending' CHECK(status IN ('draft','pending','approved','rejected','cancelled')),
  rejection_reason TEXT DEFAULT '',
  approved_by TEXT REFERENCES users(id),
  approved_at TEXT,
  is_reimbursable INTEGER DEFAULT 1,
  notes TEXT DEFAULT '',
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expense_attachments (
  id TEXT PRIMARY KEY,
  expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT DEFAULT '',
  file_size INTEGER DEFAULT 0,
  is_ocr_processed INTEGER DEFAULT 0,
  ocr_data TEXT DEFAULT '',
  uploaded_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expense_approvals (
  id TEXT PRIMARY KEY,
  expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  approver_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL CHECK(action IN ('approved','rejected','pending_review')),
  comment TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS treasury_accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  type TEXT CHECK(type IN ('main','petty_cash','bank','advance')),
  balance REAL DEFAULT 0,
  currency TEXT DEFAULT 'SAR',
  branch_id TEXT REFERENCES branches(id),
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS treasury_transactions (
  id TEXT PRIMARY KEY,
  transaction_number TEXT UNIQUE NOT NULL,
  account_id TEXT NOT NULL REFERENCES treasury_accounts(id),
  type TEXT NOT NULL CHECK(type IN ('deposit','withdrawal','transfer','advance_granted','advance_returned','expense_payment')),
  amount REAL NOT NULL,
  balance_before REAL NOT NULL,
  balance_after REAL NOT NULL,
  description TEXT DEFAULT '',
  reference_type TEXT DEFAULT '',
  reference_id TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS advances (
  id TEXT PRIMARY KEY,
  advance_number TEXT UNIQUE NOT NULL,
  employee_id TEXT NOT NULL REFERENCES employees(id),
  amount REAL NOT NULL CHECK(amount > 0),
  amount_spent REAL DEFAULT 0,
  amount_returned REAL DEFAULT 0,
  purpose TEXT DEFAULT '',
  status TEXT DEFAULT 'active' CHECK(status IN ('active','settled','partially_settled','overdue')),
  due_date TEXT,
  approved_by TEXT REFERENCES users(id),
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settlements (
  id TEXT PRIMARY KEY,
  settlement_number TEXT UNIQUE NOT NULL,
  employee_id TEXT NOT NULL REFERENCES employees(id),
  project_id TEXT REFERENCES projects(id),
  period_label TEXT DEFAULT '',
  period_start TEXT,
  period_end TEXT,
  total_expenses REAL DEFAULT 0,
  total_approved REAL DEFAULT 0,
  total_rejected REAL DEFAULT 0,
  total_pending REAL DEFAULT 0,
  advance_id TEXT REFERENCES advances(id),
  advance_amount REAL DEFAULT 0,
  net_settlement REAL DEFAULT 0,
  status TEXT DEFAULT 'draft' CHECK(status IN ('draft','pending','approved','rejected','paid')),
  approved_by TEXT REFERENCES users(id),
  approved_at TEXT,
  notes TEXT DEFAULT '',
  created_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  title TEXT NOT NULL,
  body TEXT DEFAULT '',
  type TEXT DEFAULT 'info' CHECK(type IN ('info','success','warning','danger')),
  icon TEXT DEFAULT '',
  link TEXT DEFAULT '',
  is_read INTEGER DEFAULT 0,
  is_global INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT DEFAULT '',
  entity_id TEXT,
  description TEXT DEFAULT '',
  metadata TEXT DEFAULT '{}',
  ip_address TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS file_uploads (
  id TEXT PRIMARY KEY,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT DEFAULT '',
  file_size INTEGER DEFAULT 0,
  entity_type TEXT DEFAULT '',
  entity_id TEXT,
  uploaded_by TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS system_settings (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL DEFAULT '{}',
  description TEXT DEFAULT '',
  updated_by TEXT REFERENCES users(id),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_expenses_employee ON expenses(employee_id);
CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_project ON expenses(project_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_login_history_user ON login_history(user_id);

INSERT OR IGNORE INTO roles (id, name, label, description, is_system) VALUES
('role_super_admin', 'super_admin', 'مدير النظام', 'صلاحية كاملة على جميع أجزاء النظام', 1),
('role_admin', 'admin', 'مدير', 'إدارة الموظفين والمشاريع والتقارير', 1),
('role_accountant', 'accountant', 'محاسب', 'إدارة المصروفات والتسويات والتقارير المالية', 1),
('role_engineer', 'engineer', 'مهندس', 'تسجيل مصروفات المشاريع', 1),
('role_purchasing', 'purchasing', 'مشتريات', 'إدارة المشتريات والمصروفات', 1),
('role_warehouse', 'warehouse', 'مستودع', 'إدارة المخزون والمستودعات', 1),
('role_driver', 'driver', 'سائق', 'تسجيل مصروفات النقل والوقود', 1),
('role_employee', 'employee', 'موظف', 'تسجيل المصروفات الشخصية', 0);

INSERT OR IGNORE INTO expense_categories (id, name, name_ar, icon, code) VALUES
('cat_transport', 'Transportation', 'مواصلات ونقل', '🚗', 'transport'),
('cat_tips', 'Tips & Bonuses', 'مكافآت وبقشيش', '💰', 'tips'),
('cat_food', 'Food & Hospitality', 'وجبات وضيافة', '🍽️', 'food'),
('cat_materials', 'Materials', 'مواد ومستلزمات', '🔧', 'materials'),
('cat_tools', 'Tools & Equipment', 'أدوات ومعدات', '🛠️', 'tools'),
('cat_fuel', 'Fuel', 'وقود', '⛽', 'fuel'),
('cat_maintenance', 'Maintenance', 'صيانة', '🔩', 'maintenance'),
('cat_general', 'General', 'مصروفات عامة', '📦', 'general');

INSERT OR IGNORE INTO system_settings (key, value, description) VALUES
('company_name', '"شركة المقاولات العامة"', 'اسم الشركة'),
('default_currency', '"SAR"', 'العملة الافتراضية'),
('language', '"ar"', 'لغة النظام'),
('finance_approval_limit', '2000', 'حد الموافقة المالية'),
('auto_logout_minutes', '30', 'تسجيل الخروج التلقائي'),
('enable_notifications', 'true', 'تفعيل الإشعارات'),
('setup_complete', 'false', 'اكتمال الإعداد الأولي'),
('app_name', '"نظام إدارة المصروفات"', 'اسم التطبيق');
`;

module.exports = SCHEMA;
