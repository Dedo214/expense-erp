const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const { authenticate, requireRole } = require('../middleware/auth');
const { employeeValidation, uuidParam } = require('../middleware/validation');

router.use(authenticate);

router.get('/', employeeController.list);
router.get('/:id', uuidParam('id'), employeeController.getById);
router.post('/', requireRole('super_admin', 'admin'), employeeValidation, employeeController.create);
router.put('/:id', uuidParam('id'), requireRole('super_admin', 'admin'), employeeController.update);
router.patch('/:id/toggle-status', uuidParam('id'), requireRole('super_admin', 'admin'), employeeController.toggleStatus);

module.exports = router;
