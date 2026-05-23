const { query, transaction } = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');
const PDFGenerator = require('../utils/pdf');
const ExcelGenerator = require('../utils/excel');

const EXPENSE_NUMBER_PREFIX = 'EXP';

const generateExpenseNumber = async () => {
  const year = new Date().getFullYear();
  const result = query(
    "SELECT COUNT(*) + 1 as next FROM expenses WHERE strftime('%Y', created_at) = ?",
    [String(year)]
  );
  const next = result.rows[0].next;
  return `${EXPENSE_NUMBER_PREFIX}-${year}-${String(next).padStart(5, '0')}`;
};

const list = async (req, res, next) => {
  try {
    const {
      page = 1, limit = 20, sort = 'created_at', order = 'DESC',
      status, employee_id, project_id, category_id,
      start_date, end_date, search, user_id
    } = req.query;

    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];

    if (status) { conditions.push('e.status = ?'); params.push(status); }
    if (employee_id) { conditions.push('e.employee_id = ?'); params.push(employee_id); }
    if (project_id) { conditions.push('e.project_id = ?'); params.push(project_id); }
    if (category_id) { conditions.push('e.category_id = ?'); params.push(category_id); }
    if (user_id) { conditions.push('e.user_id = ?'); params.push(user_id); }
    if (start_date) { conditions.push('e.expense_date >= ?'); params.push(start_date); }
    if (end_date) { conditions.push('e.expense_date <= ?'); params.push(end_date); }
    if (search) {
      conditions.push('(e.description LIKE ? OR e.expense_number LIKE ? OR e.invoice_number LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (req.user && !['super_admin', 'admin', 'accountant'].includes(req.user.role_name)) {
      conditions.push('e.user_id = ?');
      params.push(req.userId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = query(`SELECT COUNT(*) as count FROM expenses e ${whereClause}`, params);
    const total = parseInt(countResult.rows[0].count);

    const allowedSorts = ['created_at', 'amount', 'expense_date', 'status'];
    const sortColumn = allowedSorts.includes(sort) ? sort : 'created_at';
    const sortOrder = order === 'ASC' ? 'ASC' : 'DESC';

    params.push(parseInt(limit), offset);

    const dataResult = query(
      `SELECT e.*, u.full_name as user_name, emp.full_name as employee_name,
              ec.name_ar as category_name, ec.icon as category_icon,
              p.name as project_name
       FROM expenses e
       LEFT JOIN users u ON e.user_id = u.id
       LEFT JOIN employees emp ON e.employee_id = emp.id
       LEFT JOIN expense_categories ec ON e.category_id = ec.id
       LEFT JOIN projects p ON e.project_id = p.id
       ${whereClause}
       ORDER BY e.${sortColumn} ${sortOrder}
       LIMIT ? OFFSET ?`,
      params
    );

    res.json({
      data: dataResult.rows,
      pagination: {
        page: parseInt(page), limit: parseInt(limit), total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = query(
      `SELECT e.*, u.full_name as user_name, emp.full_name as employee_name,
              ec.name_ar as category_name, ec.icon as category_icon,
              p.name as project_name, p.location as project_location
       FROM expenses e
       LEFT JOIN users u ON e.user_id = u.id
       LEFT JOIN employees emp ON e.employee_id = emp.id
       LEFT JOIN expense_categories ec ON e.category_id = ec.id
       LEFT JOIN projects p ON e.project_id = p.id
       WHERE e.id = ?`,
      [id]
    );

    if (!result) {
      return res.status(404).json({ error: 'المصروف غير موجود' });
    }

    const expense = result.rows[0];

    const attachments = query(
      `SELECT id, file_name, file_type, file_size FROM expense_attachments WHERE expense_id = ?`,
      [id]
    ).rows;

    expense.attachments = attachments || [];

    res.json({ expense });
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { employee_id, category_id, project_id, amount, description, payment_method, invoice_number, expense_date, notes, currency, exchange_rate } = req.body;

    const expenseNumber = await generateExpenseNumber();
    const id = require('crypto').randomUUID();

    const result = transaction(() => {
      query(
        `INSERT INTO expenses (id, expense_number, employee_id, user_id, category_id, project_id, amount, description, payment_method, invoice_number, expense_date, notes, currency, exchange_rate, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [id, expenseNumber, employee_id, req.userId, category_id, project_id || null, amount, description || '', payment_method || 'cash', invoice_number || null, expense_date || new Date().toISOString().split('T')[0], notes || '', currency || 'SAR', exchange_rate || 1, req.userId]
      );

      query(
        `INSERT INTO activity_logs (id, user_id, action, entity_type, entity_id, description)
         VALUES (?, ?, 'CREATE', 'expense', ?, ?)`,
        [require('crypto').randomUUID(), req.userId, id, `إنشاء مصروف جديد: ${expenseNumber} بمبلغ ${amount} ريال`]
      );

      return { id, expense_number: expenseNumber };
    });

    logger.info(`Expense created: ${expenseNumber}`, { userId: req.userId, amount });

    res.status(201).json({
      message: 'تم إنشاء المصروف بنجاح',
      expense: { id, expense_number: expenseNumber },
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { category_id, project_id, amount, description, payment_method, invoice_number, expense_date, notes } = req.body;

    const existing = query('SELECT status FROM expenses WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'المصروف غير موجود' });
    }
    if (existing.rows[0].status !== 'pending') {
      return res.status(400).json({ error: 'لا يمكن تعديل مصروف تمت معالجته' });
    }

    query(
      `UPDATE expenses SET category_id = COALESCE(?, category_id), project_id = COALESCE(?, project_id),
       amount = COALESCE(?, amount), description = COALESCE(?, description),
       payment_method = COALESCE(?, payment_method), invoice_number = COALESCE(?, invoice_number),
       expense_date = COALESCE(?, expense_date), notes = COALESCE(?, notes),
       updated_at = datetime('now')
       WHERE id = ?`,
      [category_id, project_id, amount, description, payment_method, invoice_number, expense_date, notes, id]
    );

    res.json({ message: 'تم تحديث المصروف' });
  } catch (error) {
    next(error);
  }
};

const approve = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;

    const expense = query('SELECT * FROM expenses WHERE id = ?', [id]);
    if (!expense) {
      return res.status(404).json({ error: 'المصروف غير موجود' });
    }

    transaction(() => {
      const result = query(
        "UPDATE expenses SET status = 'approved', approved_by = ?, approved_at = datetime('now') WHERE id = ? AND status = 'pending'",
        [req.userId, id]
      );
      if (result.changes === 0) {
        throw new AppError('لا يمكن اعتماد هذا المصروف', 400, 'INVALID_STATUS');
      }
      query(
        'INSERT INTO expense_approvals (id, expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?, ?)',
        [require('crypto').randomUUID(), id, req.userId, 'approved', comment || '']
      );
    });

    logger.info(`Expense approved: ${id}`, { userId: req.userId });
    res.json({ message: 'تم اعتماد المصروف' });
  } catch (error) {
    next(error);
  }
};

const reject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'سبب الرفض مطلوب' });
    }

    transaction(() => {
      const result = query(
        "UPDATE expenses SET status = 'rejected', rejection_reason = ? WHERE id = ? AND status = 'pending'",
        [reason, id]
      );
      if (result.changes === 0) {
        throw new AppError('لا يمكن رفض هذا المصروف', 400, 'INVALID_STATUS');
      }
      query(
        'INSERT INTO expense_approvals (id, expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?, ?)',
        [require('crypto').randomUUID(), id, req.userId, 'rejected', reason]
      );
    });

    logger.info(`Expense rejected: ${id}`, { userId: req.userId, reason });
    res.json({ message: 'تم رفض المصروف' });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = query('SELECT status FROM expenses WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'المصروف غير موجود' });
    }
    if (existing.rows[0].status !== 'pending') {
      return res.status(400).json({ error: 'لا يمكن حذف مصروف تمت معالجته' });
    }
    query('DELETE FROM expenses WHERE id = ?', [id]);
    res.json({ message: 'تم حذف المصروف' });
  } catch (error) {
    next(error);
  }
};

const exportPDF = async (req, res, next) => {
  try {
    const { ids } = req.query;
    let expenses;

    if (ids) {
      const idList = Array.isArray(ids) ? ids : ids.split(',');
      const placeholders = idList.map(() => '?').join(',');
      const result = query(
        `SELECT e.*, emp.full_name as employee_name, ec.name_ar as category_name, p.name as project_name
         FROM expenses e
         LEFT JOIN employees emp ON e.employee_id = emp.id
         LEFT JOIN expense_categories ec ON e.category_id = ec.id
         LEFT JOIN projects p ON e.project_id = p.id
         WHERE e.id IN (${placeholders})`,
        idList
      );
      expenses = result.rows;
    } else {
      const result = query(
        `SELECT e.*, emp.full_name as employee_name, ec.name_ar as category_name, p.name as project_name
         FROM expenses e
         LEFT JOIN employees emp ON e.employee_id = emp.id
         LEFT JOIN expense_categories ec ON e.category_id = ec.id
         LEFT JOIN projects p ON e.project_id = p.id
         ORDER BY e.created_at DESC LIMIT 100`
      );
      expenses = result.rows;
    }

    const pdfBuffer = await PDFGenerator.generateExpenseReport(expenses);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=expenses-report-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

const exportExcel = async (req, res, next) => {
  try {
    const { ids } = req.query;
    let expenses;

    if (ids) {
      const idList = Array.isArray(ids) ? ids : ids.split(',');
      const placeholders = idList.map(() => '?').join(',');
      const result = query(
        `SELECT e.*, emp.full_name as employee_name, ec.name_ar as category_name, p.name as project_name
         FROM expenses e
         LEFT JOIN employees emp ON e.employee_id = emp.id
         LEFT JOIN expense_categories ec ON e.category_id = ec.id
         LEFT JOIN projects p ON e.project_id = p.id
         WHERE e.id IN (${placeholders})`,
        idList
      );
      expenses = result.rows;
    } else {
      const result = query(
        `SELECT e.*, emp.full_name as employee_name, ec.name_ar as category_name, p.name as project_name
         FROM expenses e
         LEFT JOIN employees emp ON e.employee_id = emp.id
         LEFT JOIN expense_categories ec ON e.category_id = ec.id
         LEFT JOIN projects p ON e.project_id = p.id
         ORDER BY e.created_at DESC LIMIT 100`
      );
      expenses = result.rows;
    }

    const workbook = await ExcelGenerator.generateExpensesExcel(expenses);
    const buffer = await ExcelGenerator.exportToBuffer(workbook);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=expenses-${Date.now()}.xlsx`);
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;

    const dateFilter = period === 'week' ? "-1 days" : period === 'year' ? "-12 months" : "-1 months";

    const totalResult = query(
      `SELECT COUNT(*) as count, IFNULL(SUM(amount), 0) as total FROM expenses WHERE created_at >= datetime('now', '${dateFilter}')`
    );

    const approvedResult = query(
      `SELECT IFNULL(SUM(amount), 0) as total FROM expenses WHERE status = 'approved' AND created_at >= datetime('now', '${dateFilter}')`
    );

    const pendingCount = query(
      `SELECT COUNT(*) as count FROM expenses WHERE status = 'pending'`
    );

    const rejectedResult = query(
      `SELECT IFNULL(SUM(amount), 0) as total FROM expenses WHERE status = 'rejected' AND created_at >= datetime('now', '${dateFilter}')`
    );

    const monthlyResult = query(
      `SELECT strftime('%Y-%m', expense_date) as month, COUNT(*) as count, IFNULL(SUM(amount), 0) as total
       FROM expenses WHERE expense_date >= datetime('now', '-6 months')
       GROUP BY month ORDER BY month`
    );

    const topSpenders = query(
      `SELECT emp.full_name, emp.id, COUNT(*) as expense_count, IFNULL(SUM(e.amount), 0) as total
       FROM expenses e JOIN employees emp ON e.employee_id = emp.id
       WHERE e.created_at >= datetime('now', '-1 months')
       GROUP BY emp.id, emp.full_name ORDER BY total DESC LIMIT 5`
    );

    const categoryBreakdown = query(
      `SELECT ec.name_ar, ec.icon, IFNULL(SUM(e.amount), 0) as total, COUNT(*) as count
       FROM expenses e JOIN expense_categories ec ON e.category_id = ec.id
       WHERE e.created_at >= datetime('now', '${dateFilter}')
       GROUP BY ec.id, ec.name_ar, ec.icon ORDER BY total DESC`
    );

    res.json({
      total: totalResult.rows[0]?.total || 0,
      totalCount: totalResult.rows[0]?.count || 0,
      approvedTotal: approvedResult.rows[0]?.total || 0,
      pendingCount: pendingCount.rows[0]?.count || 0,
      rejectedTotal: rejectedResult.rows[0]?.total || 0,
      monthly: monthlyResult.rows || [],
      topSpenders: topSpenders.rows || [],
      categoryBreakdown: categoryBreakdown.rows || [],
    });
  } catch (error) {
    next(error);
  }
};

const getCategories = async (req, res, next) => {
  try {
    const result = query(
      'SELECT id, name, name_ar, icon, code FROM expense_categories ORDER BY name_ar'
    );
    res.json({ categories: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { list, getById, create, update, approve, reject, remove, exportPDF, exportExcel, getStats, getCategories };
