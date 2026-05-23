const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { authenticate, requireRole } = require('../middleware/auth');
const { expenseValidation, uuidParam } = require('../middleware/validation');

router.use(authenticate);

router.get('/', expenseController.list);
router.get('/categories', expenseController.getCategories);
router.get('/stats', expenseController.getStats);
router.get('/export/pdf', requireRole('super_admin', 'admin', 'accountant'), expenseController.exportPDF);
router.get('/export/excel', requireRole('super_admin', 'admin', 'accountant'), expenseController.exportExcel);
router.get('/:id', uuidParam('id'), expenseController.getById);
router.post('/', expenseValidation, expenseController.create);
router.put('/:id', uuidParam('id'), expenseController.update);
router.put('/:id/approve', uuidParam('id'), requireRole('super_admin', 'admin', 'accountant'), expenseController.approve);
router.put('/:id/reject', uuidParam('id'), requireRole('super_admin', 'admin', 'accountant'), expenseController.reject);
router.delete('/:id', uuidParam('id'), expenseController.remove);

module.exports = router;
