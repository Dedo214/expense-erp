const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { authenticate, requireRole } = require('../middleware/auth');
const { projectValidation, uuidParam } = require('../middleware/validation');

router.use(authenticate);

router.get('/', projectController.list);
router.get('/:id', uuidParam('id'), projectController.getById);
router.post('/', requireRole('super_admin', 'admin'), projectValidation, projectController.create);
router.put('/:id', uuidParam('id'), requireRole('super_admin', 'admin'), projectController.update);

module.exports = router;
