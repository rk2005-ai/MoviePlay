const Collection = require('../models/Collection');
const AppError = require('../utils/AppError');

async function listPublicCollections(_req, res, next) {
  try {
    const items = Collection.listCollections().filter((item) => item.mediaIds.length > 0);
    return res.status(200).json({ success: true, message: 'Collections fetched', data: { items } });
  } catch (err) {
    return next(err);
  }
}

async function listAdminCollections(_req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Admin collections fetched',
      data: { items: Collection.listCollections(true) },
    });
  } catch (err) {
    return next(err);
  }
}

async function createCollection(req, res, next) {
  try {
    const item = Collection.createCollection(req.body);
    return res.status(201).json({ success: true, message: 'Collection created', data: { item } });
  } catch (err) {
    return next(err);
  }
}

async function updateCollection(req, res, next) {
  try {
    const item = Collection.updateCollection(req.params.id, req.body);
    if (!item) return next(new AppError('Collection not found', 404));
    return res.status(200).json({ success: true, message: 'Collection updated', data: { item } });
  } catch (err) {
    return next(err);
  }
}

async function deleteCollection(req, res, next) {
  try {
    const item = Collection.deleteCollection(req.params.id);
    if (!item) return next(new AppError('Collection not found', 404));
    return res.status(200).json({ success: true, message: 'Collection deleted', data: {} });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPublicCollections,
  listAdminCollections,
  createCollection,
  updateCollection,
  deleteCollection,
};
