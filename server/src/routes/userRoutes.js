const express = require('express');
const userController = require('../controllers/userController');
const listController = require('../controllers/listController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { mediaIdParamSchema, historyBodySchema } = require('../validators/userValidator');

const router = express.Router();

router.use(authenticate);

router.get('/watchlist', userController.getWatchlist);
router.post(
  '/watchlist/:mediaId',
  validate(mediaIdParamSchema, 'params'),
  userController.addToWatchlist
);
router.delete(
  '/watchlist/:mediaId',
  validate(mediaIdParamSchema, 'params'),
  userController.removeFromWatchlist
);

router.get('/history', userController.getHistory);
router.post('/history', validate(historyBodySchema), userController.upsertHistory);
router.delete(
  '/history/:mediaId',
  validate(mediaIdParamSchema, 'params'),
  userController.removeHistory
);

router.get('/lists', listController.getMyLists);
router.post('/lists', listController.createList);
router.patch('/lists/:listId/toggle/:mediaId', listController.toggleMediaInList);
router.delete('/lists/:listId', listController.deleteList);

module.exports = router;
