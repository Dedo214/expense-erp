const { query } = require('../config/database');

class OfflineSyncService {
  static async getSyncData(userId, lastSync) {
    const since = lastSync || new Date(0).toISOString();

    const [expenses, employees, projects, transactions, settlements] = await Promise.all([
      query('SELECT * FROM expenses WHERE updated_at > $1 AND (user_id = $2 OR $2 IS NULL)', [since, userId]),
      query('SELECT * FROM employees WHERE updated_at > $1', [since]),
      query('SELECT * FROM projects WHERE updated_at > $1', [since]),
      query('SELECT * FROM treasury_transactions WHERE created_at > $1', [since]),
      query('SELECT * FROM settlements WHERE updated_at > $1', [since]),
    ]);

    return {
      timestamp: new Date().toISOString(),
      data: {
        expenses: expenses.rows,
        employees: employees.rows,
        projects: projects.rows,
        transactions: transactions.rows,
        settlements: settlements.rows,
      },
    };
  }

  static async processPendingSync(items) {
    const results = [];
    for (const item of items) {
      try {
        switch (item.entityType) {
          case 'expense':
            await query(
              'INSERT INTO expenses (id, expense_number, employee_id, user_id, category_id, amount, description, expense_date, status, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW()) ON CONFLICT (id) DO UPDATE SET amount = EXCLUDED.amount, description = EXCLUDED.description',
              [item.data.id, item.data.expense_number, item.data.employee_id, item.data.user_id, item.data.category_id, item.data.amount, item.data.description, item.data.expense_date, 'pending']
            );
            results.push({ id: item.id, status: 'synced' });
            break;
          default:
            results.push({ id: item.id, status: 'unknown_type' });
        }
      } catch (error) {
        results.push({ id: item.id, status: 'failed', error: error.message });
      }
    }
    return results;
  }
}

module.exports = OfflineSyncService;
