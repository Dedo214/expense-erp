const express = require('express');
const router = express.Router();
const settlementController = require('../controllers/settlementController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/', settlementController.list);
router.post('/', requireRole('super_admin', 'admin', 'accountant'), settlementController.create);
router.put('/:id/approve', requireRole('super_admin', 'admin', 'accountant'), settlementController.approve);
router.get('/:id/pdf', settlementController.exportPDF);

module.exports = router;
