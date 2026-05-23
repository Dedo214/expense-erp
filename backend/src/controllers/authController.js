const { query } = require('../config/database');
const { hashPassword, comparePassword, generateToken, generateRefreshToken, verifyRefreshToken } = require('../config/auth');
const crypto = require('crypto');
const logger = require('../utils/logger');

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    const result = query(
      `SELECT u.id, u.username, u.password_hash, u.full_name, u.email, u.is_active,
              u.must_change_password, u.failed_attempts, u.locked_until,
              u.role_id,
              r.name as role_name, r.label as role_label
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.username = ?`,
      [username]
    );
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'خطأ في تسجيل الدخول', message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const minutesLeft = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
      return res.status(423).json({
        error: 'حساب مقفل',
        message: `الحساب مقفل مؤقتاً. يرجى المحاولة بعد ${minutesLeft} دقيقة`,
      });
    }

    const validPassword = await comparePassword(password, user.password_hash);
    if (!validPassword) {
      const attempts = (user.failed_attempts || 0) + 1;
      if (attempts >= 5) {
        query("UPDATE users SET failed_attempts = ?, locked_until = datetime('now', '+15 minutes') WHERE id = ?", [attempts, user.id]);
        return res.status(423).json({ error: 'حساب مقفل', message: 'تم قفل الحساب بسبب محاولات كثيرة. يرجى المحاولة بعد 15 دقيقة' });
      }
      query('UPDATE users SET failed_attempts = ? WHERE id = ?', [attempts, user.id]);
      return res.status(401).json({ error: 'خطأ في تسجيل الدخول', message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'حساب غير نشط', message: 'هذا الحساب غير نشط. يرجى التواصل مع مدير النظام' });
    }

    query(
      "UPDATE users SET failed_attempts = 0, last_login_at = datetime('now'), last_login_ip = ? WHERE id = ?",
      [req.ip, user.id]
    );

    query(
      "INSERT INTO login_history (id, user_id, ip_address, user_agent, action) VALUES (?, ?, ?, ?, ?)",
      [crypto.randomUUID(), user.id, req.ip, req.headers['user-agent'] || '', 'login']
    );

    const permissions = query(
      `SELECT p.code FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       WHERE rp.role_id = ?`,
      [user.role_id]
    ).rows.map(p => p.code);

    const tokenPayload = { userId: user.id, role: user.role_name };
    const token = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    query('UPDATE users SET refresh_token = ? WHERE id = ?', [refreshToken, user.id]);

    logger.info(`User logged in: ${user.username}`, { userId: user.id, role: user.role_name });

    res.json({
      token,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        email: user.email,
        role: user.role_name,
        roleLabel: user.role_label,
        permissions,
        mustChangePassword: !!user.must_change_password,
      },
    });
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'رمز التحديث مطلوب' });
    }

    const decoded = verifyRefreshToken(refreshToken);
    const result = query(
      'SELECT id, refresh_token FROM users WHERE id = ? AND is_active = 1',
      [decoded.userId]
    );
    const user = result.rows[0];

    if (!user || user.refresh_token !== refreshToken) {
      return res.status(401).json({ error: 'رمز تحديث غير صالح' });
    }

    const newToken = generateToken({ userId: decoded.userId, role: decoded.role });
    const newRefreshToken = generateRefreshToken({ userId: decoded.userId, role: decoded.role });

    query('UPDATE users SET refresh_token = ? WHERE id = ?', [newRefreshToken, decoded.userId]);

    res.json({ token: newToken, refreshToken: newRefreshToken });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'انتهت صلاحية رمز التحديث', code: 'REFRESH_EXPIRED' });
    }
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    query('UPDATE users SET refresh_token = NULL WHERE id = ?', [req.userId]);
    query(
      "INSERT INTO login_history (id, user_id, ip_address, user_agent, action) VALUES (?, ?, ?, ?, ?)",
      [crypto.randomUUID(), req.userId, req.ip, req.headers['user-agent'] || '', 'logout']
    );
    logger.info(`User logged out: ${req.userId}`);
    res.json({ message: 'تم تسجيل الخروج بنجاح' });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const result = query(
      `SELECT u.id, u.username, u.full_name, u.email, u.phone, u.avatar_url,
              r.label as role_label, r.name as role_name,
              u.last_login_at, u.created_at
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [req.userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const result = query('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
    const user = result.rows[0];
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    const valid = await comparePassword(currentPassword, user.password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل' });
    }

    const newHash = await hashPassword(newPassword);
    query(
      "UPDATE users SET password_hash = ?, must_change_password = 0, password_changed_at = datetime('now') WHERE id = ?",
      [newHash, req.userId]
    );

    logger.info(`Password changed for user: ${req.userId}`);
    res.json({ message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (error) {
    next(error);
  }
};

const register = async (req, res, next) => {
  try {
    const { username, password, full_name, email, phone } = req.body;

    if (!username || !password || !full_name) {
      return res.status(400).json({ error: 'البيانات ناقصة', message: 'اسم المستخدم، كلمة المرور، والاسم الكامل مطلوبون' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'كلمة المرور قصيرة', message: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' });
    }

    const existing = query('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.rows[0]) {
      return res.status(409).json({ error: 'مكرر', message: 'اسم المستخدم موجود مسبقاً' });
    }

    const passwordHash = await hashPassword(password);
    const roleResult = query("SELECT id FROM roles WHERE name = 'employee' LIMIT 1");
    const employeeRole = roleResult.rows[0];
    if (!employeeRole) {
      return res.status(500).json({ error: 'خطأ في النظام', message: 'لم يتم العثور على الدور الافتراضي' });
    }

    const id = crypto.randomUUID();
    query(
      `INSERT INTO users (id, username, password_hash, full_name, email, phone, role_id, is_active, must_change_password, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, datetime('now'))`,
      [id, username, passwordHash, full_name, email || null, phone || null, employeeRole.id]
    );

    logger.info(`New user registered: ${username}`);
    res.status(201).json({
      message: 'تم تسجيل المستخدم بنجاح',
      user: { id, username, full_name, email, created_at: new Date().toISOString() },
    });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'البريد الإلكتروني مطلوب' });
    }

    const result = query('SELECT id, full_name FROM users WHERE email = ?', [email]);
    const user = result.rows[0];
    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = await hashPassword(resetToken);
      query(
        "UPDATE users SET reset_token_hash = ?, reset_token_expires = datetime('now', '+1 hour') WHERE id = ?",
        [tokenHash, user.id]
      );
      logger.info(`Password reset requested for: ${email}`, { userId: user.id });
    }

    res.json({ message: 'إذا كان البريد الإلكتروني مسجلاً، ستتلقى تعليمات إعادة تعيين كلمة المرور' });
  } catch (error) {
    next(error);
  }
};

const resetPasswordWithToken = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'الرمز وكلمة المرور الجديدة مطلوبان' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' });
    }

    const result = query(
      "SELECT id, reset_token_hash FROM users WHERE reset_token_expires > datetime('now') AND reset_token_hash IS NOT NULL"
    );
    const users = result.rows;

    let matchedUser = null;
    for (const u of users) {
      const valid = await comparePassword(token, u.reset_token_hash);
      if (valid) { matchedUser = u; break; }
    }

    if (!matchedUser) {
      return res.status(400).json({ error: 'الرمز غير صالح أو منتهي الصلاحية' });
    }

    const passwordHash = await hashPassword(newPassword);
    query(
      "UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL, must_change_password = 0, password_changed_at = datetime('now') WHERE id = ?",
      [passwordHash, matchedUser.id]
    );

    logger.info(`Password reset completed for user: ${matchedUser.id}`);
    res.json({ message: 'تم إعادة تعيين كلمة المرور بنجاح' });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { full_name, email, phone } = req.body;
    const updates = [];
    const params = [];

    if (full_name) { updates.push('full_name = ?'); params.push(full_name); }
    if (email !== undefined) { updates.push('email = ?'); params.push(email); }
    if (phone !== undefined) { updates.push('phone = ?'); params.push(phone); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    updates.push("updated_at = datetime('now')");
    params.push(req.userId);

    query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = query('SELECT id, username, full_name, email, phone FROM users WHERE id = ?', [req.userId]);
    res.json({ message: 'تم تحديث الملف الشخصي', user: updated.rows[0] });
  } catch (error) {
    next(error);
  }
};

const checkSession = async (req, res, next) => {
  try {
    const result = query(
      `SELECT u.id, u.username, u.full_name, u.email, u.is_active,
              r.name as role_name, r.label as role_label,
              u.last_login_at
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ? AND u.is_active = 1`,
      [req.userId]
    );

    if (!result.rows[0]) {
      return res.status(401).json({ authenticated: false });
    }

    res.json({ authenticated: true, user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, refresh, logout, getProfile, changePassword, register, forgotPassword, resetPasswordWithToken, updateProfile, checkSession };
