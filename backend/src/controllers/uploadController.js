const { query } = require('../config/database');
const ExcelGenerator = require('../utils/excel');
const logger = require('../utils/logger');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'الملف مطلوب' });

    const { entity_type, entity_id } = req.body;
    const file = req.file;
    const id = crypto.randomUUID();

    query(
      `INSERT INTO file_uploads (id, original_name, stored_name, file_path, mime_type, file_size, entity_type, entity_id, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, file.originalname, file.filename, file.path, file.mimetype, file.size, entity_type || null, entity_id || null, req.userId]
    );

    if (entity_type === 'expense' && entity_id) {
      query(
        'INSERT INTO expense_attachments (id, expense_id, file_name, file_path, file_type, file_size, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [crypto.randomUUID(), entity_id, file.originalname, file.path, file.mimetype, file.size, req.userId]
      );
    }

    res.status(201).json({ message: 'تم رفع الملف', file: { id, original_name: file.originalname } });
  } catch (error) { next(error); }
};

const importExcel = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'ملف Excel مطلوب' });

    const rows = await ExcelGenerator.importFromFile(req.file.path);
    const expenses = rows.map(row => ExcelGenerator.parseExpenseFromRow(row));

    const result = query('SELECT id, name_ar FROM expense_categories WHERE is_active = 1');
    const categories = result.rows;

    let imported = 0;
    for (const expense of expenses) {
      if (!expense.amount || expense.amount <= 0) continue;
      const cat = categories.find(c => expense.category_name?.includes(c.name_ar));

      const id = crypto.randomUUID();
      const year = new Date().getFullYear();
      const seq = String(Date.now()).slice(-6);
      const expenseNumber = `IMP-${year}-${seq}`;

      query(
        `INSERT INTO expenses (id, expense_number, employee_id, user_id, category_id, amount, description, payment_method, expense_date, invoice_number, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [id, expenseNumber, req.userId, req.userId, cat?.id || categories[0]?.id, expense.amount, expense.description || '', expense.payment_method || 'cash', expense.expense_date || new Date().toISOString().split('T')[0], expense.invoice_number || null, req.userId]
      );
      imported++;
    }

    logger.info(`Excel import: ${imported} expenses imported`, { userId: req.userId });
    res.json({ message: `تم استيراد ${imported} مصروف بنجاح`, count: imported });
  } catch (error) { next(error); }
};

const getFiles = async (req, res, next) => {
  try {
    const { entity_type, entity_id } = req.query;
    const conditions = [];
    const params = [];
    if (entity_type) { conditions.push('entity_type = ?'); params.push(entity_type); }
    if (entity_id) { conditions.push('entity_id = ?'); params.push(entity_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = query(`SELECT * FROM file_uploads ${where} ORDER BY created_at DESC`, params);
    res.json({ files: result.rows });
  } catch (error) { next(error); }
};

const downloadFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = query('SELECT * FROM file_uploads WHERE id = ?', [id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'الملف غير موجود' });
    const file = result.rows[0];
    if (!fs.existsSync(file.file_path)) return res.status(404).json({ error: 'الملف غير موجود على الخادم' });
    res.download(file.file_path, file.original_name);
  } catch (error) { next(error); }
};

module.exports = { uploadFile, importExcel, getFiles, downloadFile };
