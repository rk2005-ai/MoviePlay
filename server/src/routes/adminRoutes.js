const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const { adminOnly } = require('../middleware/adminOnly');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/userValidator');
const { updateUserRoleSchema } = require('../validators/featureValidator');

const router = express.Router();

router.use(authenticate, adminOnly);

router.get('/users', adminController.listUsers);
router.patch(
  '/users/:id/role',
  validate(idParamSchema, 'params'),
  validate(updateUserRoleSchema),
  adminController.updateUserRole
);

module.exports = router;
