const { body, param, query, validationResult } = require('express-validator');
const logger = require('../utils/logger');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return res.status(422).json({
      error: 'خطأ في التحقق من صحة البيانات',
      errors: formattedErrors,
    });
  }
  next();
};

const expenseValidation = [
  body('category_id').isUUID().withMessage('نوع المصروف غير صالح'),
  body('amount').isFloat({ min: 0.01 }).withMessage('المبلغ يجب أن يكون أكبر من صفر'),
  body('expense_date').isISO8601().withMessage('تاريخ المصروف غير صالح'),
  body('payment_method').isIn(['cash', 'card', 'transfer', 'advance']).withMessage('طريقة الدفع غير صالحة'),
  body('description').optional().trim().isLength({ max: 1000 }).withMessage('الوصف طويل جداً'),
  handleValidationErrors,
];

const employeeValidation = [
  body('full_name').trim().isLength({ min: 3, max: 200 }).withMessage('الاسم يجب أن يكون بين 3 و 200 حرف'),
  body('employee_code').trim().isLength({ min: 3, max: 20 }).withMessage('كود الموظف غير صالح'),
  body('position').trim().isLength({ min: 2 }).withMessage('المسمى الوظيفي مطلوب'),
  body('phone').optional().matches(/^\+?[\d\s-]{7,20}$/).withMessage('رقم الهاتف غير صالح'),
  handleValidationErrors,
];

const projectValidation = [
  body('name').trim().isLength({ min: 3, max: 200 }).withMessage('اسم المشروع مطلوب'),
  body('code').trim().isLength({ min: 2, max: 20 }).withMessage('كود المشروع مطلوب'),
  body('budget').isFloat({ min: 0 }).withMessage('الميزانية يجب أن تكون أكبر من صفر'),
  handleValidationErrors,
];

const loginValidation = [
  body('username').trim().notEmpty().withMessage('اسم المستخدم مطلوب'),
  body('password').notEmpty().withMessage('كلمة المرور مطلوبة'),
  handleValidationErrors,
];

const paginationValidation = [
  query('page').optional().isInt({ min: 1 }).toInt().withMessage('رقم الصفحة غير صالح'),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt().withMessage('عدد العناصر غير صالح'),
  query('sort').optional().trim().isLength({ max: 50 }),
  query('order').optional().isIn(['ASC', 'DESC']),
  handleValidationErrors,
];

const uuidParam = (field) => [
  param(field).isUUID().withMessage(`معرف ${field} غير صالح`),
  handleValidationErrors,
];

module.exports = {
  expenseValidation,
  employeeValidation,
  projectValidation,
  loginValidation,
  paginationValidation,
  uuidParam,
  handleValidationErrors,
};
