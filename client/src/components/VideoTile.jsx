import { useEffect, useId, useRef, useState } from 'react';
import { VolumeX } from 'lucide-react';
import { isYouTube, thumbnailFor, youTubeEmbed, previewsAllowed } from '../utils/video';

/*
 * A video thumbnail that behaves like a streaming service:
 *  • hover (or keyboard focus) for a moment → a muted preview fades in
 *  • autoPreview → previews by itself while it is on screen (good for a featured video / phones)
 *  • click → onPlay(); with playing={true} the tile becomes the real player, sound on
 * Only one preview runs at a time across the page.
 */

const BUS = 'video-preview';
// The tile currently previewing because someone hovered/focused it. Auto-previews never
// claim this slot — they only pause while a hover preview is running.
let current = null;
const claim = (id) => { current = id; window.dispatchEvent(new CustomEvent(BUS, { detail: id })); };
const release = (id) => { if (current !== id) return; current = null; window.dispatchEvent(new CustomEvent(BUS, { detail: null })); };

export default function VideoTile({
  url,
  thumbnail,
  title = 'Video',
  duration,
  playing = false,
  onPlay,
  autoPreview = false,
  hoverPreview = true,
  preview: controlledPreview, // parent-controlled hover (e.g. a whole list row)
  previewStart = 12,
  playSize = 'lg',
  interactive = true,
  className = '',
}) {
  const id = useId();
  const box = useRef(null);
  const hoverTimer = useRef(null);
  const [allowed] = useState(previewsAllowed);
  const [hovering, setHovering] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [othersPreviewing, setOthersPreviewing] = useState(false);
  const [ready, setReady] = useState(false);

  const yt = isYouTube(url);
  const thumb = thumbnailFor(url, thumbnail);

  const userPreview = allowed && !playing && (controlledPreview ?? hovering);
  const wantsPreview = userPreview || (allowed && !playing && autoPreview && onScreen && !othersPreviewing);

  useEffect(() => { if (!wantsPreview) setReady(false); }, [wantsPreview]);

  // Reveal the YouTube preview only once it is genuinely playing, plus a moment for
  // YouTube's own start-up overlay (pause icon) to clear. We listen to the player's
  // state messages; a fallback timer covers browsers that block them.
  const frame = useRef(null);
  const handshake = useRef(null);
  useEffect(() => {
    if (!wantsPreview || !yt) return undefined;
    let revealTimer = null;
    const reveal = (ms) => { if (!revealTimer) revealTimer = setTimeout(() => setReady(true), ms); };
    const fallback = setTimeout(() => reveal(0), 9000);
    const onMessage = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      clearInterval(handshake.current); // the player answered
      let data = e.data;
      try { if (typeof data === 'string') data = JSON.parse(data); } catch { return; }
      if (data?.info?.playerState === 1) reveal(3000); // 1 = playing
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(revealTimer); clearTimeout(fallback); clearInterval(handshake.current);
    };
  }, [wantsPreview, yt]);

  // The player only starts listening a moment after the frame loads, so keep saying
  // hello (as YouTube's own API library does) until it replies.
  const listenToPlayer = () => {
    clearInterval(handshake.current);
    let tries = 0;
    handshake.current = setInterval(() => {
      tries += 1;
      try {
        frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id, channel: 'widget' }), '*');
      } catch { /* ignore — fallback timer still reveals */ }
      if (tries >= 30) clearInterval(handshake.current);
    }, 250);
  };

  // A hover/focus preview claims the page; everything else stands down until it ends
  useEffect(() => {
    if (!userPreview) return undefined;
    claim(id);
    return () => release(id);
  }, [userPreview, id]);

  useEffect(() => {
    const onBus = (e) => {
      if (e.detail === id) return;
      setOthersPreviewing(!!e.detail);
      if (e.detail && controlledPreview === undefined) setHovering(false);
    };
    window.addEventListener(BUS, onBus);
    return () => window.removeEventListener(BUS, onBus);
  }, [id, controlledPreview]);

  // autoPreview only while mostly visible
  useEffect(() => {
    if (!autoPreview || !box.current) return undefined;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting && e.intersectionRatio >= 0.6), { threshold: [0, 0.6, 1] });
    io.observe(box.current);
    return () => io.disconnect();
  }, [autoPreview]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const startHover = (e) => {
    if (!hoverPreview || controlledPreview !== undefined) return;
    if (e?.pointerType && e.pointerType !== 'mouse') return; // touch: tap means play
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setHovering(true), 450);
  };
  const endHover = () => { clearTimeout(hoverTimer.current); setHovering(false); };

  // ── Real player (after a click) ──
  if (playing) {
    return (
      <div ref={box} className={`relative aspect-video bg-black overflow-hidden ${className}`}>
        {yt ? (
          <iframe
            src={youTubeEmbed(url, { mode: 'play' })}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 w-full h-full"
          />
        ) : (
          <video src={url} controls autoPlay playsInline className="absolute inset-0 w-full h-full bg-black" />
        )}
      </div>
    );
  }

  const disc = playSize === 'lg' ? 'w-16 h-16' : 'w-8 h-8';
  const tri = playSize === 'lg' ? 'w-6 h-6 ml-1' : 'w-3.5 h-3.5 ml-0.5';

  const content = (
    <>
      {thumb ? (
        <img src={thumb} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gray-800" />
      )}

      {/* Muted preview — slightly over-scaled to crop YouTube's chrome, fades in once playing */}
      {wantsPreview && (
        <div className={`absolute inset-0 overflow-hidden transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">
          {yt ? (
            <iframe
              ref={frame}
              src={youTubeEmbed(url, { mode: 'preview', start: previewStart })}
              title=""
              tabIndex={-1}
              allow="autoplay; encrypted-media"
              onLoad={listenToPlayer}
              className="absolute top-1/2 left-1/2 w-[135%] h-[135%] -translate-x-1/2 -translate-y-1/2 pointer-events-none border-0"
            />
          ) : (
            <video src={url} muted autoPlay loop playsInline preload="metadata"
              onPlaying={() => setReady(true)}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
          )}
        </div>
      )}

      {/* Play disc + labels */}
      <span className={`absolute left-3 bottom-3 ${playSize === 'lg' ? 'sm:left-5 sm:bottom-5' : 'left-1.5 bottom-1.5'} ${disc} rounded-full bg-yellow-400 flex items-center justify-center transition-transform duration-200 group-hover:scale-105`} aria-hidden="true">
        <svg viewBox="0 0 24 24" className={`${tri} fill-gray-900`}><path d="M8 5v14l11-7z" /></svg>
      </span>
      {wantsPreview && ready && playSize === 'lg' && (
        <span className="absolute left-3 top-3 sm:left-5 sm:top-5 inline-flex items-center gap-1.5 bg-black/70 text-white text-[12px] font-medium px-2.5 py-1">
          <VolumeX size={13} aria-hidden="true" /> Preview · click to play with sound
        </span>
      )}
      {duration && (
        <span className={`absolute right-2 bottom-2 bg-black/75 text-white tabular-nums ${playSize === 'lg' ? 'text-[13px] px-2 py-0.5' : 'text-[11px] px-1.5'}`}>{duration}</span>
      )}
    </>
  );

  const shared = {
    ref: box,
    onPointerEnter: startHover,
    onPointerLeave: endHover,
    className: `group relative block w-full aspect-video bg-gray-200 overflow-hidden text-left ${className}`,
  };

  if (!interactive) return <div {...shared}>{content}</div>;
  return (
    <button type="button" {...shared} onClick={onPlay} onFocus={() => hoverPreview && controlledPreview === undefined && setHovering(true)} onBlur={endHover}
      aria-label={`Play ${title}${duration ? ` (${duration})` : ''}`}>
      {content}
    </button>
  );
}
