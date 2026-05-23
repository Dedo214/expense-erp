const { query } = require('../config/database');
const logger = require('../utils/logger');

const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, status, role_key, project_id, branch_id, sort = 'created_at', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (search) {
      conditions.push(`(e.full_name ILIKE $${paramIndex} OR e.employee_code ILIKE $${paramIndex} OR e.position ILIKE $${paramIndex})`);
      params.push(`%${search}%`); paramIndex++;
    }
    if (status) { conditions.push(`e.is_active = $${paramIndex++}`); params.push(status === 'active'); }
    if (role_key) { conditions.push(`e.role_key = $${paramIndex++}`); params.push(role_key); }
    if (project_id) { conditions.push(`e.project_id = $${paramIndex++}`); params.push(project_id); }
    if (branch_id) { conditions.push(`e.branch_id = $${paramIndex++}`); params.push(branch_id); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query(`SELECT COUNT(*) as count FROM employees e ${where}`, params);
    const total = parseInt(countResult.rows[0].count);

    const dataResult = await query(
      `SELECT e.*, p.name as project_name, b.name as branch_name,
              COALESCE((SELECT SUM(amount) FROM expenses WHERE employee_id = e.id), 0) as total_expenses
       FROM employees e
       LEFT JOIN projects p ON e.project_id = p.id
       LEFT JOIN branches b ON e.branch_id = b.id
       ${where}
       ORDER BY e.${sort} ${order}
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, parseInt(limit), offset]
    );

    res.json({ data: dataResult.rows, pagination: { page: parseInt(page), limit: parseInt(limit), total, totalPages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
};

const getById = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT e.*, p.name as project_name, b.name as branch_name,
              (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE employee_id = e.id) as total_expenses,
              (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE employee_id = e.id AND status = 'approved') as approved_expenses,
              (SELECT COUNT(*) FROM expenses WHERE employee_id = e.id) as expense_count
       FROM employees e
       LEFT JOIN projects p ON e.project_id = p.id
       LEFT JOIN branches b ON e.branch_id = b.id
       WHERE e.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'الموظف غير موجود' });
    res.json({ employee: result.rows[0] });
  } catch (error) { next(error); }
};

const create = async (req, res, next) => {
  try {
    const { full_name, employee_code, email, phone, national_id, position, department, role_key, branch_id, project_id, hire_date, salary, bank_name, bank_account, iban, notes } = req.body;
    const result = await query(
      `INSERT INTO employees (full_name, employee_code, email, phone, national_id, position, department, role_key, branch_id, project_id, hire_date, salary, bank_name, bank_account, iban, notes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
      [full_name, employee_code, email, phone, national_id, position, department, role_key, branch_id, project_id, hire_date, salary, bank_name, bank_account, iban, notes, req.userId]
    );
    res.status(201).json({ message: 'تم إضافة الموظف', employee: result.rows[0] });
  } catch (error) { next(error); }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = req.body;
    const setClauses = [];
    const params = [id];
    let idx = 2;

    for (const [key, value] of Object.entries(fields)) {
      if (['full_name', 'email', 'phone', 'position', 'department', 'role_key', 'salary', 'is_active', 'project_id', 'branch_id'].includes(key)) {
        setClauses.push(`${key} = $${idx++}`);
        params.push(value);
      }
    }

    if (setClauses.length === 0) return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });

    setClauses.push('updated_at = NOW()');
    const result = await query(`UPDATE employees SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`, params);
    res.json({ message: 'تم تحديث الموظف', employee: result.rows[0] });
  } catch (error) { next(error); }
};

const toggleStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query('UPDATE employees SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING id, full_name, is_active', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'الموظف غير موجود' });
    res.json({ message: result.rows[0].is_active ? 'تم تفعيل الموظف' : 'تم إيقاف الموظف', employee: result.rows[0] });
  } catch (error) { next(error); }
};

module.exports = { list, getById, create, update, toggleStatus };
