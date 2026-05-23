-- ERP Expense Management System - PostgreSQL Schema
-- Run this manually or use: psql -U erp_user -d expense_erp -f schema.pg.sql

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ====== ROLES & PERMISSIONS ======
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) UNIQUE NOT NULL,
  label VARCHAR(100) NOT NULL,
  description TEXT DEFAULT '',
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  module VARCHAR(50) NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(role_id, permission_id)
);

-- ====== BRANCHES ======
CREATE TABLE IF NOT EXISTS branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  city VARCHAR(100) DEFAULT '',
  address TEXT DEFAULT '',
  phone VARCHAR(20) DEFAULT '',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== USERS ======
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  role_id UUID REFERENCES roles(id),
  role VARCHAR(50) DEFAULT 'employee',
  branch_id UUID REFERENCES branches(id),
  phone VARCHAR(20) DEFAULT '',
  is_active BOOLEAN DEFAULT TRUE,
  must_change_password BOOLEAN DEFAULT FALSE,
  login_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ip_address VARCHAR(45),
  user_agent TEXT,
  status VARCHAR(20) DEFAULT 'success',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== EMPLOYEES ======
CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_code VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  position VARCHAR(100) DEFAULT '',
  department VARCHAR(100) DEFAULT '',
  role_key VARCHAR(50) DEFAULT 'employee',
  phone VARCHAR(20) DEFAULT '',
  email VARCHAR(255) DEFAULT '',
  national_id VARCHAR(20) DEFAULT '',
  bank_name VARCHAR(100) DEFAULT '',
  bank_account VARCHAR(50) DEFAULT '',
  iban VARCHAR(34) DEFAULT '',
  salary NUMERIC(12,2) DEFAULT 0,
  hire_date DATE,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== PROJECTS ======
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  location VARCHAR(200) DEFAULT '',
  city VARCHAR(100) DEFAULT '',
  budget NUMERIC(14,2) DEFAULT 0,
  spent NUMERIC(14,2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'planning',
  start_date DATE,
  end_date DATE,
  icon VARCHAR(10) DEFAULT '🏗️',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== EXPENSE CATEGORIES ======
CREATE TABLE IF NOT EXISTS expense_categories (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  icon VARCHAR(10) DEFAULT '📦',
  code VARCHAR(50) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== EXPENSES ======
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_number VARCHAR(20) UNIQUE NOT NULL,
  employee_id UUID NOT NULL REFERENCES employees(id),
  employee_name VARCHAR(200) DEFAULT '',
  category_id VARCHAR(50) NOT NULL REFERENCES expense_categories(id),
  category_name VARCHAR(100) DEFAULT '',
  category_icon VARCHAR(10) DEFAULT '',
  amount NUMERIC(12,2) NOT NULL,
  description TEXT DEFAULT '',
  expense_date DATE NOT NULL,
  project_id UUID REFERENCES projects(id),
  project_name VARCHAR(200) DEFAULT '',
  payment_method VARCHAR(20) DEFAULT 'cash',
  status VARCHAR(20) DEFAULT 'pending',
  created_by UUID REFERENCES users(id),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT DEFAULT '',
  receipt_number VARCHAR(50) DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expense_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_size INTEGER DEFAULT 0,
  mime_type VARCHAR(100) DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expense_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  action VARCHAR(20) NOT NULL,
  comment TEXT DEFAULT '',
  user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== TREASURY ======
CREATE TABLE IF NOT EXISTS treasury_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  type VARCHAR(20) DEFAULT 'bank',
  balance NUMERIC(14,2) DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'SAR',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS treasury_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES treasury_accounts(id),
  type VARCHAR(20) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  description TEXT DEFAULT '',
  reference_type VARCHAR(50),
  reference_id UUID,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== ADVANCES ======
CREATE TABLE IF NOT EXISTS advances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id),
  amount NUMERIC(12,2) NOT NULL,
  remaining NUMERIC(12,2) DEFAULT 0,
  description TEXT DEFAULT '',
  status VARCHAR(20) DEFAULT 'pending',
  issued_date DATE NOT NULL,
  due_date DATE,
  settled_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== SETTLEMENTS ======
CREATE TABLE IF NOT EXISTS settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_number VARCHAR(20) UNIQUE NOT NULL,
  employee_id UUID NOT NULL REFERENCES employees(id),
  employee_name VARCHAR(200) DEFAULT '',
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  period_label VARCHAR(50) DEFAULT '',
  project_id UUID REFERENCES projects(id),
  project_name VARCHAR(200) DEFAULT '',
  total_expenses NUMERIC(12,2) DEFAULT 0,
  total_advances NUMERIC(12,2) DEFAULT 0,
  net_amount NUMERIC(12,2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'draft',
  notes TEXT DEFAULT '',
  created_by UUID REFERENCES users(id),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== NOTIFICATIONS ======
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  body TEXT DEFAULT '',
  type VARCHAR(50) DEFAULT 'info',
  reference_type VARCHAR(50),
  reference_id UUID,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== ACTIVITY LOGS ======
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50),
  entity_id UUID,
  details TEXT DEFAULT '',
  ip_address VARCHAR(45),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== FILE UPLOADS ======
CREATE TABLE IF NOT EXISTS file_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_size INTEGER DEFAULT 0,
  mime_type VARCHAR(100) DEFAULT '',
  uploaded_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== SYSTEM SETTINGS ======
CREATE TABLE IF NOT EXISTS system_settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== APP CONFIG ======
CREATE TABLE IF NOT EXISTS app_config (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====== INDEXES ======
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

-- ====== SEED DATA ======
INSERT INTO roles (name, label, description, is_system) VALUES
  ('super_admin', 'مدير النظام', 'صلاحية كاملة على جميع أجزاء النظام', TRUE),
  ('admin', 'مدير', 'إدارة الموظفين والمشاريع والتقارير', TRUE),
  ('accountant', 'محاسب', 'إدارة المصروفات والتسويات والتقارير المالية', TRUE),
  ('engineer', 'مهندس', 'تسجيل مصروفات المشاريع', TRUE),
  ('purchasing', 'مشتريات', 'إدارة المشتريات والمصروفات', TRUE),
  ('warehouse', 'مستودع', 'إدارة المخزون والمستودعات', TRUE),
  ('driver', 'سائق', 'تسجيل مصروفات النقل والوقود', TRUE),
  ('employee', 'موظف', 'تسجيل المصروفات الشخصية', FALSE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO expense_categories (id, name, name_ar, icon, code) VALUES
  ('cat_transport', 'Transportation', 'مواصلات ونقل', '🚗', 'transport'),
  ('cat_tips', 'Tips & Bonuses', 'مكافآت وبقشيش', '💰', 'tips'),
  ('cat_food', 'Food & Hospitality', 'وجبات وضيافة', '🍽️', 'food'),
  ('cat_materials', 'Materials', 'مواد ومستلزمات', '🔧', 'materials'),
  ('cat_tools', 'Tools & Equipment', 'أدوات ومعدات', '🛠️', 'tools'),
  ('cat_fuel', 'Fuel', 'وقود', '⛽', 'fuel'),
  ('cat_maintenance', 'Maintenance', 'صيانة', '🔩', 'maintenance'),
  ('cat_general', 'General', 'مصروفات عامة', '📦', 'general')
ON CONFLICT (id) DO NOTHING;

INSERT INTO system_settings (key, value, description) VALUES
  ('company_name', '"شركة المقاولات العامة"', 'اسم الشركة'),
  ('default_currency', '"SAR"', 'العملة الافتراضية'),
  ('language', '"ar"', 'لغة النظام'),
  ('finance_approval_limit', '2000', 'حد الموافقة المالية'),
  ('auto_logout_minutes', '30', 'تسجيل الخروج التلقائي'),
  ('enable_notifications', 'true', 'تفعيل الإشعارات'),
  ('setup_complete', 'false', 'اكتمال الإعداد الأولي'),
  ('app_name', '"نظام إدارة المصروفات"', 'اسم التطبيق')
ON CONFLICT (key) DO NOTHING;

COMMIT;
