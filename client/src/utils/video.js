// Helpers for YouTube links and uploaded video files.

export function youTubeId(url = '') {
  const m = String(url).match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/);
  return m ? m[1] : null;
}

export const isYouTube = (url) => !!youTubeId(url);

export function thumbnailFor(url, thumbnail, quality = 'hqdefault') {
  if (thumbnail) return thumbnail;
  const id = youTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/${quality}.jpg` : null;
}

/**
 * mode "preview": muted, no controls — a moving thumbnail.
 * mode "play":    sound on, controls, starts immediately (after a click).
 */
export function youTubeEmbed(url, { mode = 'play', start = 0 } = {}) {
  const id = youTubeId(url);
  if (!id) return url;
  const p = new URLSearchParams({ autoplay: '1', rel: '0', modestbranding: '1', playsinline: '1', iv_load_policy: '3' });
  if (mode === 'preview') {
    p.set('mute', '1');
    p.set('controls', '0');
    p.set('disablekb', '1');
    p.set('fs', '0');
    // Lets the tile hear when playback really starts, so it fades in without YouTube's overlay
    p.set('enablejsapi', '1');
    if (typeof window !== 'undefined') p.set('origin', window.location.origin);
    // No loop: looping a single video needs YouTube's "playlist" mode, which draws
    // prev / next controls over the picture. A preview never reaches the end anyway.
    if (start) p.set('start', String(start));
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${p.toString()}`;
}

// Previews are skipped for people who ask for less motion or less data.
export function previewsAllowed() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection?.saveData) return false;
  return true;
}
