const { z } = require('zod');

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const reviewBodySchema = z.object({
  rating: z.coerce.number().min(1, 'Rating must be between 1 and 10').max(10),
  comment: z.string().trim().max(1000).optional().default(''),
});

const reviewParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid media ID'),
  reviewId: z.string().regex(objectIdRegex, 'Invalid review ID'),
});

const createCollectionSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(120),
  description: z.string().trim().max(500).optional().default(''),
  mediaIds: z.array(z.string().regex(objectIdRegex, 'Invalid media ID')).optional().default([]),
  order: z.coerce.number().int().min(0).optional().default(0),
  published: z.boolean().optional().default(true),
});

const updateCollectionSchema = createCollectionSchema.partial();

const updateUserRoleSchema = z.object({
  role: z.enum(['user', 'admin']),
});

module.exports = {
  reviewBodySchema,
  reviewParamsSchema,
  createCollectionSchema,
  updateCollectionSchema,
  updateUserRoleSchema,
};
