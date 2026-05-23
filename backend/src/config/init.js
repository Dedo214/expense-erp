const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'expense_erp.db');
const ENV_PATH = path.join(__dirname, '../../.env');

console.log(`
╔═══════════════════════════════════════════════╗
║     🏗️  ERP Expense Management System        ║
║     نظام إدارة المصروفات - الإعداد الأولي     ║
╚═══════════════════════════════════════════════╝
`);

function ensureDatabase() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (process.env.DB_TYPE === 'postgresql') {
    console.log('📡 Using PostgreSQL (configured via environment)\n');
    return;
  }

  if (fs.existsSync(DB_PATH)) {
    const stats = fs.statSync(DB_PATH);
    const sizeMB = (stats.size / 1024 / 1024).toFixed(1);
    console.log(`✓ SQLite database found (${sizeMB} MB)\n`);
    return;
  }

  console.log('📁 Creating new SQLite database...');
  try {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL');
    db.close();
    console.log('✓ SQLite database created successfully\n');
  } catch (err) {
    console.error('✗ Failed to create SQLite database:', err.message);
    console.error('  Make sure you are using Node.js 22+');
    process.exit(1);
  }
}

function ensureEnvFile() {
  if (fs.existsSync(ENV_PATH)) {
    return;
  }

  console.log('📝 Creating default .env file...');
  const defaults = `NODE_ENV=development
PORT=5000

DB_TYPE=sqlite

JWT_SECRET=auto-gen-${Date.now()}-${crypto.randomBytes(8).toString('hex')}
JWT_REFRESH_SECRET=auto-gen-refresh-${Date.now()}-${crypto.randomBytes(8).toString('hex')}
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d
`;
  fs.writeFileSync(ENV_PATH, defaults, 'utf8');
  console.log('✓ .env file created with default settings\n');
}

function runSchema() {
  console.log('🏗️  Creating database tables...');
  try {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA foreign_keys = ON');
    db.exec('PRAGMA journal_mode = WAL');

    const schema = require('./schema');
    db.exec(schema);

    console.log('✓ Tables created successfully');
    console.log('✓ Roles seeded');
    console.log('✓ Categories seeded');
    console.log('✓ Settings seeded');

    db.close();
  } catch (err) {
    console.error('✗ Schema creation failed:', err.message);
    process.exit(1);
  }
}

function createAdmin() {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON');

  const existing = db.prepare(
    "SELECT id FROM users WHERE role_id IN (SELECT id FROM roles WHERE name = 'super_admin') LIMIT 1"
  ).get();

  if (existing) {
    console.log('✓ Admin user already exists\n');
    db.close();
    return;
  }

  const bcrypt = require('bcryptjs');
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const email = process.env.ADMIN_EMAIL || 'admin@company.com';
  const hash = bcrypt.hashSync(password, 12);

  const adminRole = db.prepare("SELECT id FROM roles WHERE name = 'super_admin' LIMIT 1").get();
  if (!adminRole) {
    console.log('⚠️  Roles not found, skipping admin creation');
    db.close();
    return;
  }

  const adminId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO users (id, username, password_hash, full_name, email, role_id, is_active, must_change_password, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, 0, datetime('now'))`
  ).run(adminId, username, hash, 'مدير النظام', email, adminRole.id);

  console.log(`✓ Admin user created:`);
  console.log(`  Username: ${username}`);
  console.log(`  Password: ${password}`);
  console.log();

  db.prepare(
    `INSERT INTO activity_logs (id, user_id, action, entity_type, description, created_at)
     VALUES (?, ?, 'SYSTEM_SETUP', 'system', 'First-time setup completed — admin created', datetime('now'))`
  ).run(crypto.randomUUID(), adminId);

  db.close();
}

async function run() {
  try {
    ensureDatabase();
    ensureEnvFile();
    runSchema();
    createAdmin();

    console.log(`
╔═══════════════════════════════════════════════╗
║     ✅  SYSTEM READY                         ║
║                                             ║
║     Run: npm run dev                        ║
║                                             ║
║     Default login:                          ║
║     Username: admin                         ║
║     Password: admin123                      ║
╚═══════════════════════════════════════════════╝
    `);
  } catch (err) {
    console.error('\n✗ Setup failed:', err.message);
    process.exit(1);
  }
}

run();
