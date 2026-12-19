import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { ExternalLink, Film, PictureInPicture2, Radio } from 'lucide-react';
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from '../../utils/video';

export function VideoPlayer({
  trailer,
  title = 'Trailer',
  initialProgressSeconds = 0,
  onProgress = null,
}) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const lastSavedRef = useRef(0);
  const [embedError, setEmbedError] = useState(false);
  const [streamError, setStreamError] = useState('');
  const [levels, setLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState(-1);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    setEmbedError(false);
    setStreamError('');
    setLevels([]);
    setSelectedLevel(-1);
  }, [trailer?.videoUrl, trailer?.provider]);

  // HLS (.m3u8) live & adaptive streaming setup
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || trailer?.provider !== 'hls' || !trailer?.videoUrl) return undefined;

    let hls;
    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: Boolean(trailer.isLive),
      });
      hlsRef.current = hls;
      hls.loadSource(trailer.videoUrl);
      hls.attachMedia(videoEl);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (data.levels?.length) {
          setLevels(
            data.levels.map((lvl, idx) => ({
              index: idx,
              label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
            }))
          );
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setStreamError('Unable to load HLS stream. Check the stream URL or CORS headers.');
            hls.destroy();
          }
        }
      });
    } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = trailer.videoUrl;
    } else {
      setStreamError('HLS streaming is not supported in this browser.');
    }

    return () => {
      hlsRef.current = null;
      if (hls) {
        hls.destroy();
      }
    };
  }, [trailer?.provider, trailer?.videoUrl, trailer?.isLive]);

  // Resume saved progress for non-live VOD playback
  useEffect(() => {
    const videoEl = videoRef.current;
    if (
      !videoEl ||
      trailer?.isLive ||
      trailer?.provider === 'youtube' ||
      !initialProgressSeconds ||
      initialProgressSeconds <= 0
    ) {
      return undefined;
    }

    const handleLoaded = () => {
      if (
        Number.isFinite(videoEl.duration) &&
        videoEl.duration > 0 &&
        initialProgressSeconds < videoEl.duration - 2
      ) {
        videoEl.currentTime = initialProgressSeconds;
      }
    };
    videoEl.addEventListener('loadedmetadata', handleLoaded);
    return () => videoEl.removeEventListener('loadedmetadata', handleLoaded);
  }, [initialProgressSeconds, trailer?.videoUrl, trailer?.isLive, trailer?.provider]);

  const handleQualityChange = (levelIdx) => {
    setSelectedLevel(levelIdx);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
  };

  const handleSpeedChange = (rate) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handlePiP = async () => {
    const el = videoRef.current;
    if (!el || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      // ignore if browser blocks PiP
    }
  };

  if (!trailer || !trailer.videoUrl) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
        <Film className="mb-3 h-10 w-10 text-zinc-600" />
        <p className="text-sm font-medium text-zinc-300">No playable trailer or stream available</p>
        <p className="mt-1 text-xs text-zinc-500">
          An official trailer or authorized stream has not been added for this title yet.
        </p>
      </div>
    );
  }

  if (trailer.provider === 'youtube') {
    const embedUrl = getYouTubeEmbedUrl(trailer.videoUrl);
    const watchUrl = getYouTubeWatchUrl(trailer.videoUrl);

    if (!embedUrl || embedError) {
      return (
        <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 text-center">
          <p className="text-sm font-medium text-zinc-200">
            Embedded playback is unavailable for this video.
          </p>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Watch on YouTube <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-zinc-800 bg-black">
          <iframe
            src={embedUrl}
            title={`${title} — ${trailer.label || 'Official Trailer'}`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onError={() => setEmbedError(true)}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span className="inline-flex items-center gap-2">
            {trailer.isLive && (
              <span className="inline-flex items-center gap-1 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                <Radio className="h-3 w-3" /> Live
              </span>
            )}
            {trailer.label || 'Official Trailer'}
          </span>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300"
          >
            Open on YouTube <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    );
  }

  const emitProgress = (force = false) => {
    const el = videoRef.current;
    if (!el || !onProgress || trailer.isLive || !Number.isFinite(el.duration)) return;
    const now = Date.now();
    if (!force && now - lastSavedRef.current < 5000) return;
    lastSavedRef.current = now;

    const current = Math.floor(el.currentTime || 0);
    const duration = Math.floor(el.duration || 0);
    if (current > 0) {
      onProgress(current, duration);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-black">
        {trailer.isLive && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-rose-600/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            Live
          </div>
        )}

        {streamError ? (
          <div className="flex aspect-video w-full flex-col items-center justify-center p-6 text-center">
            <p className="text-sm font-medium text-rose-300">{streamError}</p>
          </div>
        ) : (
          <video
            ref={videoRef}
            src={trailer.provider === 'direct' ? trailer.videoUrl : undefined}
            controls
            playsInline
            preload="metadata"
            onTimeUpdate={() => emitProgress(false)}
            onPause={() => emitProgress(true)}
            onEnded={() => emitProgress(true)}
            onError={() => setStreamError('Failed to play video stream.')}
            className="aspect-video w-full"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <span>
          {trailer.label || (trailer.provider === 'hls' ? 'HLS Adaptive Stream' : 'Authorized Demo Playback')}
          {trailer.isLive ? ' • Live broadcast' : ' • Progress saves automatically'}
        </span>

        <div className="flex items-center gap-2">
          {levels.length > 0 && (
            <select
              aria-label="Stream quality"
              value={selectedLevel}
              onChange={(e) => handleQualityChange(Number(e.target.value))}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200 focus:border-rose-500 focus:outline-none"
            >
              <option value={-1}>Quality: Auto</option>
              {levels.map((lvl) => (
                <option key={lvl.index} value={lvl.index}>
                  {lvl.label}
                </option>
              ))}
            </select>
          )}

          {!trailer.isLive && (
            <select
              aria-label="Playback speed"
              value={playbackRate}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200 focus:border-rose-500 focus:outline-none"
            >
              {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                <option key={rate} value={rate}>
                  {rate}x
                </option>
              ))}
            </select>
          )}

          {typeof document !== 'undefined' && document.pictureInPictureEnabled && (
            <button
              type="button"
              onClick={handlePiP}
              title="Picture-in-Picture"
              aria-label="Toggle Picture-in-Picture"
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-800"
            >
              <PictureInPicture2 className="h-3.5 w-3.5" />
              PiP
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
