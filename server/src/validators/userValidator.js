const { z } = require('zod');

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const mediaIdParamSchema = z.object({
  mediaId: z.string().regex(objectIdRegex, 'Invalid media ID'),
});

const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid media ID'),
});

const historyBodySchema = z
  .object({
    mediaId: z.string().regex(objectIdRegex, 'Invalid media ID'),
    episodeIndex: z.coerce.number().int().min(0).optional().default(0),
    progressSeconds: z.coerce.number().min(0),
    durationSeconds: z.coerce.number().min(0).optional().default(0),
  })
  .refine(
    (data) => data.durationSeconds === 0 || data.progressSeconds <= data.durationSeconds + 30,
    {
      message: 'progressSeconds cannot exceed durationSeconds',
      path: ['progressSeconds'],
    }
  );

module.exports = {
  mediaIdParamSchema,
  idParamSchema,
  historyBodySchema,
};
