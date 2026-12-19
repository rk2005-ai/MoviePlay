const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a YouTube video ID from a URL or raw 11-char ID.
 * Returns null if invalid.
 */
function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (YOUTUBE_ID_REGEX.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return YOUTUBE_ID_REGEX.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') {
        const id = url.searchParams.get('v');
        return YOUTUBE_ID_REGEX.test(id) ? id : null;
      }
      const embedMatch = url.pathname.match(/^\/(embed|shorts|v)\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) return embedMatch[2];
    }
  } catch {
    return null;
  }

  return null;
}

function isValidDirectVideoUrl(input) {
  if (!input || typeof input !== 'string') return false;
  try {
    const url = new URL(input.trim());
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function validateTrailer(trailer) {
  if (!trailer || typeof trailer !== 'object') return false;
  if (trailer.provider === 'youtube') {
    return Boolean(extractYouTubeId(trailer.videoUrl));
  }
  if (trailer.provider === 'direct' || trailer.provider === 'hls') {
    return isValidDirectVideoUrl(trailer.videoUrl);
  }
  return false;
}

module.exports = {
  extractYouTubeId,
  isValidDirectVideoUrl,
  validateTrailer,
};
