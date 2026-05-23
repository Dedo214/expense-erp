const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/', requireRole('super_admin', 'admin'), userController.list);
router.get('/roles', requireRole('super_admin', 'admin'), userController.getRoles);
router.get('/permissions', requireRole('super_admin', 'admin'), userController.getPermissions);
router.get('/roles/:roleId/permissions', requireRole('super_admin', 'admin'), userController.getRolePermissions);
router.put('/roles/:roleId/permissions', requireRole('super_admin', 'admin'), userController.updateRolePermissions);
router.post('/roles', requireRole('super_admin'), userController.createRole);
router.get('/:id', requireRole('super_admin', 'admin'), userController.getById);
router.post('/', requireRole('super_admin', 'admin'), userController.create);
router.put('/:id', requireRole('super_admin', 'admin'), userController.update);
router.delete('/:id', requireRole('super_admin'), userController.remove);
router.patch('/:id/toggle-status', requireRole('super_admin', 'admin'), userController.toggleStatus);
router.post('/:id/reset-password', requireRole('super_admin', 'admin'), userController.resetPassword);
router.get('/:id/login-history', requireRole('super_admin', 'admin'), userController.getLoginHistory);
router.get('/:id/activity', requireRole('super_admin', 'admin'), userController.getActivityLog);

module.exports = router;
