const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/dashboard', reportController.getDashboardStats);
router.get('/expenses', reportController.getExpenseReport);
router.get('/export/pdf', requireRole('super_admin', 'admin', 'accountant'), reportController.exportReportPDF);
router.get('/export/excel', requireRole('super_admin', 'admin', 'accountant'), reportController.exportReportExcel);

module.exports = router;
