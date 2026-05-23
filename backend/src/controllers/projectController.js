const { query } = require('../config/database');

const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, status, branch_id, sort = 'created_at', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let p = 1;

    if (search) { conditions.push(`(name ILIKE $${p} OR code ILIKE $${p} OR location ILIKE $${p})`); params.push(`%${search}%`); p++; }
    if (status) { conditions.push(`status = $${p++}`); params.push(status); }
    if (branch_id) { conditions.push(`branch_id = $${p++}`); params.push(branch_id); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const count = await query(`SELECT COUNT(*) as count FROM projects ${where}`, params);
    const total = parseInt(count.rows[0].count);

    const data = await query(
      `SELECT p.*,
              (SELECT COUNT(*) FROM employees WHERE project_id = p.id) as employee_count,
              CASE WHEN p.budget > 0 THEN ROUND((p.spent / p.budget * 100)::numeric, 1) ELSE 0 END as completion_percentage
       FROM projects p ${where}
       ORDER BY p.${sort} ${order} LIMIT $${p} OFFSET $${p + 1}`,
      [...params, parseInt(limit), offset]
    );

    res.json({ data: data.rows, pagination: { page: parseInt(page), limit: parseInt(limit), total, totalPages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
};

const getById = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT p.*,
              (SELECT COUNT(*) FROM employees WHERE project_id = p.id) as employee_count,
              (SELECT COUNT(*) FROM expenses WHERE project_id = p.id) as expense_count,
              (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE project_id = p.id AND status = 'approved') as approved_expenses
       FROM projects p WHERE p.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'المشروع غير موجود' });
    res.json({ project: result.rows[0] });
  } catch (error) { next(error); }
};

const create = async (req, res, next) => {
  try {
    const { name, code, description, location, city, budget, start_date, end_date, client_name, client_phone, contract_number, branch_id } = req.body;
    const result = await query(
      `INSERT INTO projects (name, code, description, location, city, budget, start_date, end_date, client_name, client_phone, contract_number, branch_id, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [name, code, description, location, city, budget, start_date, end_date, client_name, client_phone, contract_number, branch_id, req.userId]
    );
    res.status(201).json({ message: 'تم إنشاء المشروع', project: result.rows[0] });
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
      if (['name', 'description', 'location', 'city', 'status', 'budget', 'start_date', 'end_date', 'client_name', 'client_phone', 'contract_number'].includes(key)) {
        setClauses.push(`${key} = $${idx++}`);
        params.push(value);
      }
    }
    if (setClauses.length === 0) return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    setClauses.push('updated_at = NOW()');
    const result = await query(`UPDATE projects SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`, params);
    res.json({ message: 'تم تحديث المشروع', project: result.rows[0] });
  } catch (error) { next(error); }
};

module.exports = { list, getById, create, update };
