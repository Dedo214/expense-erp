const express = require('express');
const router = express.Router();
const treasuryController = require('../controllers/treasuryController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/summary', treasuryController.getSummary);
router.get('/accounts', treasuryController.getAccounts);
router.get('/transactions', treasuryController.getTransactions);
router.post('/transactions', requireRole('super_admin', 'admin', 'accountant'), treasuryController.createTransaction);

module.exports = router;
