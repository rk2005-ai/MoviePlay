const express = require('express');
const collectionController = require('../controllers/collectionController');
const { authenticate } = require('../middleware/auth');
const { adminOnly } = require('../middleware/adminOnly');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/userValidator');
const {
  createCollectionSchema,
  updateCollectionSchema,
} = require('../validators/featureValidator');

const router = express.Router();

router.get('/', collectionController.listPublicCollections);
router.get('/admin', authenticate, adminOnly, collectionController.listAdminCollections);
router.post(
  '/',
  authenticate,
  adminOnly,
  validate(createCollectionSchema),
  collectionController.createCollection
);
router.put(
  '/:id',
  authenticate,
  adminOnly,
  validate(idParamSchema, 'params'),
  validate(updateCollectionSchema),
  collectionController.updateCollection
);
router.delete(
  '/:id',
  authenticate,
  adminOnly,
  validate(idParamSchema, 'params'),
  collectionController.deleteCollection
);

module.exports = router;
