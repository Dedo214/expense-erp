const { query, transaction, getDb } = require('../config/database');
const { hashPassword, comparePassword } = require('../config/auth');
const crypto = require('crypto');
const logger = require('../utils/logger');

const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role, status, sort = 'created_at', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(u.full_name LIKE ? OR u.username LIKE ? OR u.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (role) { conditions.push('r.name = ?'); params.push(role); }
    if (status) { conditions.push('u.is_active = ?'); params.push(status === 'active' ? 1 : 0); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = query(`SELECT COUNT(*) as count FROM users u JOIN roles r ON u.role_id = r.id ${where}`, params);
    const total = parseInt(countResult.rows[0].count);

    params.push(parseInt(limit), offset);

    const dataResult = query(
      `SELECT u.id, u.username, u.full_name, u.email, u.phone, u.is_active, u.last_login_at,
              u.must_change_password, u.failed_attempts, u.locked_until, u.created_at,
              r.name as role_name, r.label as role_label,
              b.name as branch_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN branches b ON u.branch_id = b.id
       ${where}
       ORDER BY u.${sort} ${order}
       LIMIT ? OFFSET ?`,
      params
    );

    res.json({
      data: dataResult.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = query(
      `SELECT u.id, u.username, u.full_name, u.email, u.phone, u.avatar_url,
              u.is_active, u.must_change_password, u.last_login_at, u.last_login_ip,
              u.failed_attempts, u.locked_until, u.created_at, u.updated_at,
              r.id as role_id, r.name as role_name, r.label as role_label,
              b.id as branch_id, b.name as branch_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN branches b ON u.branch_id = b.id
       WHERE u.id = ?`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    const user = result.rows[0];
    const permissions = query(
      `SELECT p.code FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       WHERE rp.role_id = ?`,
      [user.role_id]
    ).rows.map(p => p.code);
    user.permissions = permissions;

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { username, password, full_name, email, phone, role_id, branch_id } = req.body;

    if (!username || !password || !full_name || !role_id) {
      return res.status(400).json({ error: 'بيانات ناقصة', message: 'اسم المستخدم، كلمة المرور، الاسم الكامل، والدور مطلوبون' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'كلمة المرور قصيرة', message: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' });
    }

    const existing = query('SELECT id FROM users WHERE username = ? OR email = ?', [username, email || '']);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'مكرر', message: 'اسم المستخدم أو البريد الإلكتروني موجود مسبقاً' });
    }

    const passwordHash = await hashPassword(password);
    const id = crypto.randomUUID();

    query(
      `INSERT INTO users (id, username, password_hash, full_name, email, phone, role_id, branch_id, is_active, must_change_password, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)`,
      [id, username, passwordHash, full_name, email || null, phone || null, role_id, branch_id || null, req.userId]
    );

    query(
      `INSERT INTO activity_logs (id, user_id, action, entity_type, entity_id, description, metadata)
       VALUES (?, ?, 'CREATE_USER', 'user', ?, ?, ?)`,
      [crypto.randomUUID(), req.userId, id, `إنشاء مستخدم جديد: ${username}`, JSON.stringify({ created_by: req.userId })]
    );

    logger.info(`User created: ${username}`, { createdBy: req.userId });
    res.status(201).json({ message: 'تم إنشاء المستخدم بنجاح', user: { id, username, full_name, email } });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = [];
    const params = [];

    const allowedFields = ['full_name', 'email', 'phone', 'role_id', 'branch_id', 'is_active'];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    updates.push("updated_at = datetime('now')");
    params.push(id);

    query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = query('SELECT id, username, full_name, email, is_active FROM users WHERE id = ?', [id]);
    if (!updated.rows[0]) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }
    res.json({ message: 'تم تحديث المستخدم', user: updated.rows[0] });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.userId) {
      return res.status(400).json({ error: 'لا يمكن حذف حسابك الخاص' });
    }
    const result = query('DELETE FROM users WHERE id = ?', [id]);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }
    logger.info(`User deleted: ${id}`, { deletedBy: req.userId });
    res.json({ message: 'تم حذف المستخدم' });
  } catch (error) {
    next(error);
  }
};

const toggleStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.userId) {
      return res.status(400).json({ error: 'لا يمكن تعطيل حسابك الخاص' });
    }

    const current = query('SELECT is_active FROM users WHERE id = ?', [id]);
    if (!current.rows[0]) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    const newStatus = current.rows[0].is_active ? 0 : 1;
    query("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?", [newStatus, id]);
    const result = query('SELECT id, username, is_active FROM users WHERE id = ?', [id]);

    const statusText = result.rows[0].is_active ? 'تفعيل' : 'تعطيل';
    res.json({ message: `تم ${statusText} المستخدم`, user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 8) {
      return res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل' });
    }

    const passwordHash = await hashPassword(new_password);
    query(
      "UPDATE users SET password_hash = ?, must_change_password = 1, password_changed_at = datetime('now') WHERE id = ?",
      [passwordHash, id]
    );

    logger.info(`Password reset for user: ${id}`, { resetBy: req.userId });
    res.json({ message: 'تم إعادة تعيين كلمة المرور' });
  } catch (error) {
    next(error);
  }
};

const getRoles = async (req, res, next) => {
  try {
    const result = query(
      `SELECT r.*,
              (SELECT COUNT(*) FROM users WHERE role_id = r.id) as user_count,
              (SELECT COUNT(*) FROM role_permissions WHERE role_id = r.id) as permission_count
       FROM roles r ORDER BY r.name`
    );
    res.json({ roles: result.rows });
  } catch (error) {
    next(error);
  }
};

const getPermissions = async (req, res, next) => {
  try {
    const result = query('SELECT * FROM permissions ORDER BY module, name');
    res.json({ permissions: result.rows });
  } catch (error) {
    next(error);
  }
};

const getRolePermissions = async (req, res, next) => {
  try {
    const { roleId } = req.params;
    const result = query(
      `SELECT p.id, p.code, p.name, p.module,
              CASE WHEN rp.id IS NOT NULL THEN 1 ELSE 0 END as granted
       FROM permissions p
       LEFT JOIN role_permissions rp ON rp.permission_id = p.id AND rp.role_id = ?
       ORDER BY p.module, p.name`,
      [roleId]
    );
    res.json({ permissions: result.rows });
  } catch (error) {
    next(error);
  }
};

const updateRolePermissions = async (req, res, next) => {
  try {
    const { roleId } = req.params;
    const { permissionIds } = req.body;

    if (!Array.isArray(permissionIds)) {
      return res.status(400).json({ error: 'permissionIds must be an array' });
    }

    transaction(() => {
      query('DELETE FROM role_permissions WHERE role_id = ?', [roleId]);
      for (const pid of permissionIds) {
        query('INSERT INTO role_permissions (id, role_id, permission_id, created_at) VALUES (?, ?, ?, datetime(\'now\'))',
          [crypto.randomUUID(), roleId, pid]);
      }
    });

    logger.info(`Permissions updated for role: ${roleId}`, { updatedBy: req.userId });
    res.json({ message: 'تم تحديث صلاحيات الدور' });
  } catch (error) {
    next(error);
  }
};

const createRole = async (req, res, next) => {
  try {
    const { name, label, description } = req.body;
    if (!name || !label) {
      return res.status(400).json({ error: 'اسم الدور وتسميته مطلوبان' });
    }
    const id = crypto.randomUUID();
    query(
      'INSERT INTO roles (id, name, label, description) VALUES (?, ?, ?, ?)',
      [id, name, label, description || '']
    );
    res.status(201).json({ message: 'تم إنشاء الدور', role: { id, name, label, description } });
  } catch (error) {
    next(error);
  }
};

const getLoginHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit = 20 } = req.query;

    const result = query(
      `SELECT lh.id, lh.ip_address, lh.user_agent, lh.device_type, lh.action, lh.created_at
       FROM login_history lh
       WHERE lh.user_id = ?
       ORDER BY lh.created_at DESC
       LIMIT ?`,
      [id, parseInt(limit)]
    );
    res.json({ history: result.rows });
  } catch (error) {
    next(error);
  }
};

const getActivityLog = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit = 50 } = req.query;

    const result = query(
      `SELECT al.id, al.action, al.entity_type, al.description, al.metadata, al.ip_address, al.created_at
       FROM activity_logs al
       WHERE al.user_id = ?
       ORDER BY al.created_at DESC
       LIMIT ?`,
      [id, parseInt(limit)]
    );
    res.json({ activity: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  list, getById, create, update, remove, toggleStatus, resetPassword,
  getRoles, getPermissions, getRolePermissions, updateRolePermissions, createRole,
  getLoginHistory, getActivityLog,
};
