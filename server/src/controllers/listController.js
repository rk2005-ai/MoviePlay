const CustomList = require('../models/CustomList');
const Media = require('../models/Media');
const AppError = require('../utils/AppError');

async function getMyLists(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Custom lists fetched',
      data: { items: CustomList.getUserLists(req.user._id) },
    });
  } catch (err) {
    return next(err);
  }
}

async function createList(req, res, next) {
  try {
    const title = (req.body?.title || '').trim();
    if (title.length < 2 || title.length > 80) {
      return next(new AppError('List title must be 2 to 80 characters', 400));
    }
    const item = CustomList.createList({
      userId: req.user._id,
      title,
      description: (req.body?.description || '').trim().slice(0, 300),
      isPublic: req.body?.isPublic !== false,
    });
    return res.status(201).json({ success: true, message: 'List created', data: { item } });
  } catch (err) {
    return next(err);
  }
}

async function toggleMediaInList(req, res, next) {
  try {
    const { listId, mediaId } = req.params;
    const list = CustomList.getList(listId, req.user._id);
    if (!list) return next(new AppError('List not found', 404));
    if (!Media.getMediaById(mediaId, false)) return next(new AppError('Media not found', 404));
    const result = CustomList.toggleListMedia(listId, mediaId, req.user._id);
    return res.status(200).json({
      success: true,
      message: result.added ? 'Added to list' : 'Removed from list',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteList(req, res, next) {
  try {
    const item = CustomList.deleteList(req.params.listId, req.user._id);
    if (!item) return next(new AppError('List not found', 404));
    return res.status(200).json({ success: true, message: 'List deleted', data: {} });
  } catch (err) {
    return next(err);
  }
}

async function getSharedList(req, res, next) {
  try {
    const item = CustomList.getPublicList(req.params.slug);
    if (!item) return next(new AppError('Shared list not found or is private', 404));
    return res.status(200).json({ success: true, message: 'Shared list fetched', data: { item } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getMyLists, createList, toggleMediaInList, deleteList, getSharedList };
