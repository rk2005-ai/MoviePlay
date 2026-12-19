const { z } = require('zod');
const { validateTrailer } = require('../utils/videoUtils');

const trailerSchema = z
  .object({
    label: z.string().trim().max(100).optional().default('Official Trailer'),
    provider: z.enum(['youtube', 'direct', 'hls']),
    videoUrl: z.string().trim().min(1, 'Video URL or ID is required'),
    duration: z.string().trim().max(30).optional(),
    isLive: z.boolean().optional().default(false),
  })
  .refine((data) => validateTrailer(data), {
    message: 'Invalid YouTube ID/URL or video/HLS stream URL',
    path: ['videoUrl'],
  });

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'https:' || u.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid http(s) URL' }
  )
  .optional()
  .or(z.literal(''));

const episodeSchema = z.object({
  episodeNumber: z.coerce.number().int().min(1),
  title: z.string().trim().min(1, 'Episode title is required').max(200),
  duration: z.string().trim().max(30).optional().default(''),
  synopsis: z.string().trim().max(1000).optional().default(''),
  provider: z.enum(['youtube', 'direct', 'hls']).optional().default('youtube'),
  videoUrl: z.string().trim().optional().default(''),
  isLive: z.boolean().optional().default(false),
});

const seasonSchema = z.object({
  seasonNumber: z.coerce.number().int().min(1),
  title: z.string().trim().max(120).optional().default(''),
  episodes: z.array(episodeSchema).optional().default([]),
});

const createMediaSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  type: z.enum(['movie', 'series']),
  year: z.coerce.number().int().min(1888).max(2200).optional(),
  runtime: z.string().trim().max(40).optional(),
  cert: z.enum(['U', 'UA 7+', 'UA 13+', 'UA 16+', 'A', 'NC16', 'Other']).optional(),
  rating: z.coerce.number().min(0).max(10).optional().default(0),
  industry: z.enum(['Hollywood', 'Bollywood', 'South', 'Korean', 'Other']).optional(),
  language: z.string().trim().max(60).optional(),
  platform: z.string().trim().max(60).optional(),
  category: z.string().trim().max(60).optional(),
  genres: z.array(z.string().trim().min(1)).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  isHDCam: z.boolean().optional().default(false),
  isLatest: z.boolean().optional().default(false),
  cast: z.array(z.string().trim().min(1)).optional().default([]),
  director: z.string().trim().max(120).optional(),
  synopsis: z.string().trim().max(5000).optional(),
  posterUrl: optionalUrlSchema,
  backdropUrl: optionalUrlSchema,
  accentColor: z.string().trim().max(30).optional(),
  trailers: z.array(trailerSchema).optional().default([]),
  seasons: z.array(seasonSchema).optional().default([]),
  published: z.boolean().optional().default(true),
});

const updateMediaSchema = createMediaSchema.partial();

const listMediaQuerySchema = z.object({
  type: z.enum(['movie', 'series']).optional(),
  industry: z.string().trim().max(60).optional(),
  language: z.string().trim().max(60).optional(),
  platform: z.string().trim().max(60).optional(),
  genre: z.string().trim().max(60).optional(),
  q: z.string().trim().max(120).optional(),
  year: z.coerce.number().int().min(1888).max(2200).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(48).optional().default(24),
  sort: z.enum(['latest', 'year', 'rating', 'title']).optional().default('latest'),
  featured: z.enum(['true', 'false']).optional(),
  trending: z.enum(['true', 'false']).optional(),
  latest: z.enum(['true', 'false']).optional(),
  hdcam: z.enum(['true', 'false']).optional(),
  includeUnpublished: z.enum(['true', 'false']).optional(),
});

module.exports = {
  createMediaSchema,
  updateMediaSchema,
  listMediaQuerySchema,
};
