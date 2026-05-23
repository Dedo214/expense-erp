const { query } = require('../config/database');
const PDFGenerator = require('../utils/pdf');
const ExcelGenerator = require('../utils/excel');

const getDashboardStats = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;
    const dateFilter = period === 'week' ? "-7 days" : period === 'year' ? "-12 months" : "-1 months";

    const total = query(`SELECT IFNULL(SUM(amount),0) as total, COUNT(*) as count FROM expenses WHERE created_at >= datetime('now', '${dateFilter}')`);
    const approved = query(`SELECT IFNULL(SUM(amount),0) as total FROM expenses WHERE status='approved' AND created_at >= datetime('now', '${dateFilter}')`);
    const pending = query(`SELECT COUNT(*) as count FROM expenses WHERE status='pending'`);
    const rejected = query(`SELECT IFNULL(SUM(amount),0) as total FROM expenses WHERE status='rejected' AND created_at >= datetime('now', '${dateFilter}')`);
    const monthly = query(`SELECT strftime('%Y-%m', expense_date) as month, IFNULL(SUM(amount),0) as total FROM expenses WHERE expense_date >= datetime('now', '-12 months') GROUP BY month ORDER BY month`);
    const categories = query(`SELECT ec.name_ar, ec.icon, IFNULL(SUM(e.amount),0) as total, COUNT(*) as count FROM expenses e JOIN expense_categories ec ON e.category_id=ec.id WHERE e.created_at >= datetime('now', '${dateFilter}') GROUP BY ec.id,ec.name_ar,ec.icon ORDER BY total DESC`);
    const employees = query(`SELECT COUNT(*) as total, IFNULL(SUM(CASE WHEN is_active=1 THEN 1 ELSE 0 END),0) as active FROM employees`);
    const projects = query(`SELECT COUNT(*) as total, IFNULL(SUM(CASE WHEN status='active' THEN 1 ELSE 0 END),0) as active FROM projects`);

    res.json({
      totalExpenses: total.rows[0]?.total || 0,
      totalCount: total.rows[0]?.count || 0,
      approvedTotal: approved.rows[0]?.total || 0,
      pendingCount: pending.rows[0]?.count || 0,
      rejectedTotal: rejected.rows[0]?.total || 0,
      monthlyData: monthly.rows || [],
      categoryBreakdown: categories.rows || [],
      employeeStats: employees.rows[0] || { total: 0, active: 0 },
      projectStats: projects.rows[0] || { total: 0, active: 0 },
    });
  } catch (error) { next(error); }
};

const getExpenseReport = async (req, res, next) => {
  try {
    const { start_date, end_date, employee_id, project_id, category_id, status, group_by } = req.query;
    const conditions = [];
    const params = [];

    if (start_date) { conditions.push('e.expense_date >= ?'); params.push(start_date); }
    if (end_date) { conditions.push('e.expense_date <= ?'); params.push(end_date); }
    if (employee_id) { conditions.push('e.employee_id = ?'); params.push(employee_id); }
    if (project_id) { conditions.push('e.project_id = ?'); params.push(project_id); }
    if (category_id) { conditions.push('e.category_id = ?'); params.push(category_id); }
    if (status) { conditions.push('e.status = ?'); params.push(status); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    let queryStr;
    if (group_by === 'employee') {
      queryStr = `SELECT emp.full_name as group_key, IFNULL(SUM(e.amount),0) as total, COUNT(*) as count FROM expenses e JOIN employees emp ON e.employee_id=emp.id ${where} GROUP BY emp.id,emp.full_name ORDER BY total DESC`;
    } else if (group_by === 'project') {
      queryStr = `SELECT p.name as group_key, IFNULL(SUM(e.amount),0) as total, COUNT(*) as count FROM expenses e JOIN projects p ON e.project_id=p.id ${where} GROUP BY p.id,p.name ORDER BY total DESC`;
    } else if (group_by === 'category') {
      queryStr = `SELECT ec.name_ar as group_key, ec.icon, IFNULL(SUM(e.amount),0) as total, COUNT(*) as count FROM expenses e JOIN expense_categories ec ON e.category_id=ec.id ${where} GROUP BY ec.id,ec.name_ar,ec.icon ORDER BY total DESC`;
    } else {
      queryStr = `SELECT e.*, emp.full_name as employee_name, ec.name_ar as category_name, ec.icon as category_icon, p.name as project_name FROM expenses e LEFT JOIN employees emp ON e.employee_id=emp.id LEFT JOIN expense_categories ec ON e.category_id=ec.id LEFT JOIN projects p ON e.project_id=p.id ${where} ORDER BY e.expense_date DESC`;
    }

    const result = query(queryStr, params);
    res.json({ data: result.rows });
  } catch (error) { next(error); }
};

const exportReportPDF = async (req, res, next) => {
  try {
    const result = query(
      `SELECT e.*, emp.full_name as employee_name, ec.name_ar as category_name, p.name as project_name
       FROM expenses e
       LEFT JOIN employees emp ON e.employee_id = emp.id
       LEFT JOIN expense_categories ec ON e.category_id = ec.id
       LEFT JOIN projects p ON e.project_id = p.id
       ORDER BY e.expense_date DESC LIMIT 500`
    );
    const pdfBuffer = await PDFGenerator.generateExpenseReport(result.rows);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) { next(error); }
};

const exportReportExcel = async (req, res, next) => {
  try {
    const result = query(
      `SELECT e.*, emp.full_name as employee_name, ec.name_ar as category_name, p.name as project_name
       FROM expenses e
       LEFT JOIN employees emp ON e.employee_id = emp.id
       LEFT JOIN expense_categories ec ON e.category_id = ec.id
       LEFT JOIN projects p ON e.project_id = p.id
       ORDER BY e.expense_date DESC LIMIT 500`
    );
    const workbook = await ExcelGenerator.generateExpensesExcel(result.rows);
    const buffer = await ExcelGenerator.exportToBuffer(workbook);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=report-${Date.now()}.xlsx`);
    res.send(buffer);
  } catch (error) { next(error); }
};

module.exports = { getDashboardStats, getExpenseReport, exportReportPDF, exportReportExcel };
