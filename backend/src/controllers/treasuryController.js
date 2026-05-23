const { query, transaction } = require('../config/database');
const logger = require('../utils/logger');

const getSummary = async (req, res, next) => {
  try {
    const mainBalance = query("SELECT IFNULL(SUM(balance), 0) as balance FROM treasury_accounts WHERE type = 'main'");
    const advancesTotal = query("SELECT IFNULL(SUM(amount), 0) as total, IFNULL(SUM(amount_spent + IFNULL(amount_returned, 0)), 0) as recovered FROM advances WHERE status = 'active'");
    const pendingApprovals = query("SELECT COUNT(*) as count FROM expenses WHERE status = 'pending'");

    res.json({
      mainBalance: mainBalance.rows[0]?.balance || 0,
      advancesTotal: advancesTotal.rows[0]?.total || 0,
      advancesRecovered: advancesTotal.rows[0]?.recovered || 0,
      pendingApprovals: pendingApprovals.rows[0]?.count || 0,
    });
  } catch (error) { next(error); }
};

const getAccounts = async (req, res, next) => {
  try {
    const result = query('SELECT * FROM treasury_accounts WHERE is_active = 1 ORDER BY name_ar');
    res.json({ accounts: result.rows });
  } catch (error) { next(error); }
};

const getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, account_id } = req.query;
    const offset = (page - 1) * limit;
    let where = '';
    const params = [];
    if (account_id) { params.push(account_id); where = 'WHERE account_id = ?'; }
    const count = query(`SELECT COUNT(*) as count FROM treasury_transactions ${where}`, params);
    params.push(parseInt(limit), offset);
    const data = query(
      `SELECT t.*, u.full_name as created_by_name, ta.name_ar as account_name
       FROM treasury_transactions t
       LEFT JOIN users u ON t.created_by = u.id
       LEFT JOIN treasury_accounts ta ON t.account_id = ta.id
       ${where} ORDER BY t.created_at DESC LIMIT ? OFFSET ?`,
      params
    );
    res.json({ data: data.rows, pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(count.rows[0]?.count || 0) } });
  } catch (error) { next(error); }
};

const createTransaction = async (req, res, next) => {
  try {
    const { account_id, type, amount, description } = req.body;

    const account = query('SELECT balance FROM treasury_accounts WHERE id = ?', [account_id]);
    if (!account.rows[0]) {
      return res.status(404).json({ error: 'الحساب غير موجود' });
    }

    const balanceBefore = parseFloat(account.rows[0].balance);
    const balanceAfter = type === 'deposit' ? balanceBefore + amount : balanceBefore - amount;

    if (balanceAfter < 0) {
      return res.status(400).json({ error: 'الرصيد غير كافٍ' });
    }

    const id = require('crypto').randomUUID();
    const year = new Date().getFullYear();

    transaction(() => {
      const txnCount = query("SELECT COUNT(*) as c FROM treasury_transactions WHERE strftime('%Y', created_at) = ?", [String(year)]);
      const seq = (txnCount.rows[0]?.c || 0) + 1;
      const txnNumber = `TXN-${year}-${String(seq).padStart(5, '0')}`;

      query(
        `INSERT INTO treasury_transactions (id, transaction_number, account_id, type, amount, balance_before, balance_after, description, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, txnNumber, account_id, type, amount, balanceBefore, balanceAfter, description || '', req.userId]
      );

      query('UPDATE treasury_accounts SET balance = ? WHERE id = ?', [balanceAfter, account_id]);
    });

    logger.info(`Treasury transaction: ${type} ${amount} on account ${account_id}`, { userId: req.userId });
    res.status(201).json({ message: 'تم تنفيذ المعاملة', transaction: { id } });
  } catch (error) { next(error); }
};

module.exports = { getSummary, getAccounts, getTransactions, createTransaction };
