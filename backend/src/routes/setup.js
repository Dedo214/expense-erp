const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { hashPassword } = require('../config/auth');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

router.get('/status', (req, res) => {
  try {
    const admin = query(
      "SELECT id FROM users WHERE role_id = (SELECT id FROM roles WHERE name = 'super_admin') LIMIT 1"
    );
    const configured = admin ? true : false;
    res.json({ configured, hasUsers: !!admin });
  } catch (err) {
    res.json({ configured: false, hasUsers: false, error: err.message });
  }
});

router.post('/initialize', async (req, res) => {
  try {
    const { app_name, admin_username, admin_email, admin_password } = req.body;

    if (!admin_username || !admin_password) {
      return res.status(400).json({ error: 'بيانات ناقصة', message: 'اسم المستخدم وكلمة المرور مطلوبان' });
    }

    if (admin_password.length < 6) {
      return res.status(400).json({ error: 'كلمة المرور قصيرة', message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    }

    const existing = query(
      "SELECT id FROM users WHERE role_id = (SELECT id FROM roles WHERE name = 'super_admin') LIMIT 1"
    );
    if (existing) {
      return res.status(400).json({ error: 'مكرر', message: 'تم إعداد النظام مسبقاً' });
    }

    const adminRole = query("SELECT id FROM roles WHERE name = 'super_admin' LIMIT 1");
    if (!adminRole) {
      return res.status(500).json({ error: 'الأدوار غير موجودة', message: 'يرجى تشغيل تهيئة قاعدة البيانات أولاً' });
    }

    const hash = await hashPassword(admin_password);
    const adminId = crypto.randomUUID();

    query(
      `INSERT INTO users (id, username, password_hash, full_name, email, role_id, is_active, must_change_password, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0, datetime('now'))`,
      [adminId, admin_username, hash, app_name || 'مدير النظام', admin_email || '', adminRole.id]
    );

    const appName = app_name || 'نظام إدارة المصروفات';
    query(
      "INSERT OR REPLACE INTO system_settings (key, value, description) VALUES ('app_name', ?, 'اسم التطبيق')",
      [JSON.stringify(appName)]
    );
    query(
      "INSERT OR REPLACE INTO system_settings (key, value, description) VALUES ('setup_complete', 'true', 'اكتمال الإعداد الأولي')"
    );

    logger.info(`✅ System setup completed by: ${admin_username}`);

    res.status(201).json({
      message: 'تم إعداد النظام بنجاح',
      admin: { username: admin_username, email: admin_email },
    });
  } catch (error) {
    logger.error('Setup initialization failed', { error: error.message });
    res.status(500).json({ error: 'فشل الإعداد', message: error.message });
  }
});

router.get('/diagnose', (req, res) => {
  const results = {};
  try {
    const dbPath = path.join(__dirname, '../../data/expense_erp.db');
    results.database = { exists: fs.existsSync(dbPath), path: dbPath };
    if (results.database.exists) {
      const tables = query("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
      results.tables = tables.rows.map(t => t.name);
      results.tableCount = results.tables.length;
    }
    const roles = query("SELECT COUNT(*) as c FROM roles");
    results.rolesCount = roles.rows[0]?.c || 0;
    const users = query("SELECT COUNT(*) as c FROM users");
    results.usersCount = users.rows[0]?.c || 0;
    res.json({ status: 'ok', ...results });
  } catch (err) {
    res.json({ status: 'error', message: err.message });
  }
});

module.exports = router;
