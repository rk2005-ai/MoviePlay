const LiveMessage = require('../models/LiveMessage');
const Media = require('../models/Media');
const AppError = require('../utils/AppError');

async function getLiveChat(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Live chat fetched',
      data: { items: LiveMessage.listMessages(req.params.id) },
    });
  } catch (err) {
    return next(err);
  }
}

async function postLiveChat(req, res, next) {
  try {
    const message = (req.body?.message || '').trim();
    if (!message || message.length > 300) {
      return next(new AppError('Message must be between 1 and 300 characters', 400));
    }
    if (!Media.getMediaById(req.params.id, false)) {
      return next(new AppError('Media not found', 404));
    }
    const item = LiveMessage.createMessage({
      mediaId: req.params.id,
      userId: req.user._id,
      userName: req.user.name,
      message,
    });
    return res.status(201).json({ success: true, message: 'Message sent', data: { item } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getLiveChat, postLiveChat };
