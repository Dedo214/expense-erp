const { query, transaction } = require('../config/database');
const PDFGenerator = require('../utils/pdf');
const crypto = require('crypto');

const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, employee_id, status, project_id } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];

    if (employee_id) { conditions.push('s.employee_id = ?'); params.push(employee_id); }
    if (status) { conditions.push('s.status = ?'); params.push(status); }
    if (project_id) { conditions.push('s.project_id = ?'); params.push(project_id); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const count = query(`SELECT COUNT(*) as count FROM settlements s ${where}`, params);
    params.push(parseInt(limit), offset);

    const data = query(
      `SELECT s.*, emp.full_name as employee_name, p.name as project_name,
              (SELECT COUNT(*) FROM expenses e WHERE e.employee_id = s.employee_id AND e.expense_date BETWEEN s.period_start AND s.period_end) as expense_count
       FROM settlements s
       LEFT JOIN employees emp ON s.employee_id = emp.id
       LEFT JOIN projects p ON s.project_id = p.id
       ${where} ORDER BY s.created_at DESC LIMIT ? OFFSET ?`,
      params
    );

    res.json({ data: data.rows, pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(count.rows[0]?.count || 0) } });
  } catch (error) { next(error); }
};

const create = async (req, res, next) => {
  try {
    const { employee_id, project_id, period_start, period_end, period_label } = req.body;

    const result = transaction(() => {
      const expenses = query(
        `SELECT IFNULL(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) as approved,
                IFNULL(SUM(CASE WHEN status = 'rejected' THEN amount ELSE 0 END), 0) as rejected,
                IFNULL(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending,
                IFNULL(SUM(amount), 0) as total
         FROM expenses WHERE employee_id = ? AND expense_date >= ? AND expense_date <= ?`,
        [employee_id, period_start, period_end]
      );
      const e = expenses.rows[0];
      const totalApproved = parseFloat(e.approved);
      const totalRejected = parseFloat(e.rejected);
      const totalPending = parseFloat(e.pending);
      const totalExpenses = parseFloat(e.total);

      const advance = query(
        `SELECT IFNULL(SUM(amount - amount_spent - IFNULL(amount_returned, 0)), 0) as outstanding
         FROM advances WHERE employee_id = ? AND status = 'active'`,
        [employee_id]
      );
      const advanceAmount = parseFloat(advance.rows[0]?.outstanding || 0);
      const netSettlement = totalApproved - advanceAmount;

      const id = crypto.randomUUID();
      const seq = query("SELECT COUNT(*) as c FROM settlements WHERE strftime('%Y', created_at) = ?", [String(new Date().getFullYear())]);
      const settlementNumber = `SET-${new Date().getFullYear()}-${String((seq.rows[0]?.c || 0) + 1).padStart(4, '0')}`;

      query(
        `INSERT INTO settlements (id, settlement_number, employee_id, project_id, period_label, period_start, period_end, total_expenses, total_approved, total_rejected, total_pending, advance_amount, net_settlement, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, settlementNumber, employee_id, project_id, period_label, period_start, period_end, totalExpenses, totalApproved, totalRejected, totalPending, advanceAmount, netSettlement, req.userId]
      );

      return { id, settlement_number: settlementNumber };
    });

    res.status(201).json({ message: 'تم إنشاء التسوية', settlement: result });
  } catch (error) { next(error); }
};

const approve = async (req, res, next) => {
  try {
    const { id } = req.params;
    query(
      "UPDATE settlements SET status = 'approved', approved_by = ?, approved_at = datetime('now') WHERE id = ? AND status = 'draft'",
      [req.userId, id]
    );
    const updated = query('SELECT * FROM settlements WHERE id = ?', [id]);
    if (!updated.rows[0]) return res.status(400).json({ error: 'لا يمكن اعتماد هذه التسوية' });
    res.json({ message: 'تم اعتماد التسوية', settlement: updated.rows[0] });
  } catch (error) { next(error); }
};

const exportPDF = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = query(
      `SELECT s.*, emp.full_name as employee_name, p.name as project_name
       FROM settlements s
       LEFT JOIN employees emp ON s.employee_id = emp.id
       LEFT JOIN projects p ON s.project_id = p.id
       WHERE s.id = ?`,
      [id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'التسوية غير موجودة' });
    const pdfBuffer = await PDFGenerator.generateSettlementReport(result.rows[0]);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=settlement-${result.rows[0].settlement_number}.pdf`);
    res.send(pdfBuffer);
  } catch (error) { next(error); }
};

module.exports = { list, create, approve, exportPDF };
