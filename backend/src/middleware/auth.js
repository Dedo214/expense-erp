const { verifyToken } = require('../config/auth');
const { query } = require('../config/database');
const logger = require('../utils/logger');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'غير مصرح به', message: 'يرجى تسجيل الدخول أولاً' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    const result = await query(
      'SELECT u.id, u.username, u.full_name, u.email, u.is_active, u.must_change_password, r.name as role_name, r.label as role_label FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = $1 AND u.is_active = true',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'غير مصرح به', message: 'المستخدم غير موجود أو غير نشط' });
    }

    req.user = result.rows[0];
    req.userId = result.rows[0].id;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'انتهت الجلسة', message: 'يرجى تجديد تسجيل الدخول', code: 'TOKEN_EXPIRED' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'رمز غير صالح', message: 'رمز الدخول غير صالح' });
    }
    logger.error('Auth middleware error', { error: error.message });
    return res.status(500).json({ error: 'خطأ في الخادم', message: 'حدث خطأ أثناء التحقق من الهوية' });
  }
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role_name)) {
      return res.status(403).json({
        error: 'غير مسموح',
        message: 'ليس لديك صلاحية للوصول إلى هذه الميزة',
      });
    }
    next();
  };
};

const requirePermission = (permissionCode) => {
  return async (req, res, next) => {
    try {
      const result = await query(
        `SELECT 1 FROM role_permissions rp
         JOIN permissions p ON rp.permission_id = p.id
         WHERE rp.role_id = (SELECT role_id FROM users WHERE id = $1)
         AND p.code = $2`,
        [req.userId, permissionCode]
      );

      if (result.rows.length === 0) {
        return res.status(403).json({
          error: 'غير مسموح',
          message: 'ليس لديك صلاحية لهذا الإجراء',
        });
      }
      next();
    } catch (error) {
      logger.error('Permission check error', { error: error.message });
      return res.status(500).json({ error: 'خطأ في الخادم' });
    }
  };
};

const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }
  try {
    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    const result = query(
      'SELECT u.id, u.username, u.full_name, r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?',
      [decoded.userId]
    );
    req.user = result.rows[0] || null;
  } catch {
    req.user = null;
  }
  next();
};

module.exports = { authenticate, requireRole, requirePermission, optionalAuth };
