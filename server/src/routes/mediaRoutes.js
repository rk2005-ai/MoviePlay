const express = require('express');
const mediaController = require('../controllers/mediaController');
const reviewController = require('../controllers/reviewController');
const liveChatController = require('../controllers/liveChatController');
const { authenticate, optionalAuthenticate } = require('../middleware/auth');
const { adminOnly } = require('../middleware/adminOnly');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const {
  createMediaSchema,
  updateMediaSchema,
  listMediaQuerySchema,
} = require('../validators/mediaValidator');
const { idParamSchema } = require('../validators/userValidator');
const { reviewBodySchema, reviewParamsSchema } = require('../validators/featureValidator');

const router = express.Router();

router.get('/featured', mediaController.getFeatured);
router.get('/trending', mediaController.getTrending);
router.get('/latest', mediaController.getLatest);
router.get('/live', mediaController.getLiveMedia);
router.get('/admin/stats', authenticate, adminOnly, mediaController.getAdminStats);
router.get('/admin/tmdb-search', authenticate, adminOnly, mediaController.tmdbLookup);
router.post('/upload', authenticate, adminOnly, upload.single('image'), mediaController.uploadImage);

router.get('/', optionalAuthenticate, validate(listMediaQuerySchema, 'query'), mediaController.listMedia);
router.get('/:id', validate(idParamSchema, 'params'), mediaController.getMediaById);

router.get('/:id/live-chat', validate(idParamSchema, 'params'), liveChatController.getLiveChat);
router.post(
  '/:id/live-chat',
  authenticate,
  validate(idParamSchema, 'params'),
  liveChatController.postLiveChat
);

router.get('/:id/reviews', validate(idParamSchema, 'params'), reviewController.listReviews);
router.post(
  '/:id/reviews',
  authenticate,
  validate(idParamSchema, 'params'),
  validate(reviewBodySchema),
  reviewController.upsertReview
);
router.delete(
  '/:id/reviews/:reviewId',
  authenticate,
  validate(reviewParamsSchema, 'params'),
  reviewController.deleteReview
);

router.post('/', authenticate, adminOnly, validate(createMediaSchema), mediaController.createMedia);
router.put(
  '/:id',
  authenticate,
  adminOnly,
  validate(idParamSchema, 'params'),
  validate(updateMediaSchema),
  mediaController.updateMedia
);
router.delete(
  '/:id',
  authenticate,
  adminOnly,
  validate(idParamSchema, 'params'),
  mediaController.deleteMedia
);

module.exports = router;
