import { useState, useRef, useEffect } from 'react';

const WHATSAPP_NUMBER = '2347065896598';
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello, I found you on Education Naija & Overseas and I have a question.')}`;
const BTN_SIZE = 56;
const STORAGE_KEY = 'wa-btn-pos';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getInitialPos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const p = JSON.parse(saved);
      return {
        x: clamp(p.x, 0, window.innerWidth  - BTN_SIZE),
        y: clamp(p.y, 0, window.innerHeight - BTN_SIZE),
      };
    }
  } catch { /* ignore bad saved position */ }
  // On phones and tablets, sit above the sticky action bars some pages have at the bottom.
  const bottomGap = window.innerWidth < 1024 ? 96 : 24;
  return {
    x: window.innerWidth  - BTN_SIZE - 20,
    y: window.innerHeight - BTN_SIZE - bottomGap,
  };
}

/** Official WhatsApp glyph (24×24). */
function WhatsAppGlyph({ size = 28 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

export default function DraggableWhatsApp() {
  const [pos, setPos] = useState(getInitialPos);
  const [isDragging, setIsDragging] = useState(false);
  const posRef      = useRef(pos);
  const btnRef      = useRef(null);
  const dragging    = useRef(false);
  const hasMoved    = useRef(false);
  const startMouse  = useRef({ x: 0, y: 0 });
  const startPos    = useRef({ x: 0, y: 0 });

  /* Keep posRef in sync so onPointerUp closure reads latest value */
  useEffect(() => { posRef.current = pos; }, [pos]);

  /* Clamp on resize */
  useEffect(() => {
    const onResize = () =>
      setPos(p => ({
        x: clamp(p.x, 0, window.innerWidth  - BTN_SIZE),
        y: clamp(p.y, 0, window.innerHeight - BTN_SIZE),
      }));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const openChat = () => window.open(WHATSAPP_URL, '_blank', 'noopener,noreferrer');

  const onPointerDown = (e) => {
    e.preventDefault();
    dragging.current  = true;
    hasMoved.current  = false;
    startMouse.current = { x: e.clientX, y: e.clientY };
    startPos.current   = { ...posRef.current };
    btnRef.current?.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!dragging.current) return;
    const dx = e.clientX - startMouse.current.x;
    const dy = e.clientY - startMouse.current.y;
    if (!hasMoved.current && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      hasMoved.current = true;
      setIsDragging(true);
    }
    setPos({
      x: clamp(startPos.current.x + dx, 0, window.innerWidth  - BTN_SIZE),
      y: clamp(startPos.current.y + dy, 0, window.innerHeight - BTN_SIZE),
    });
  };

  const onPointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    setIsDragging(false);
    if (hasMoved.current) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(posRef.current)); } catch { /* storage full or blocked */ }
    } else {
      openChat();
    }
  };

  // Show the label on whichever side has more room.
  const labelOnLeft = pos.x > window.innerWidth / 2;

  return (
    <div
      ref={btnRef}
      role="button"
      tabIndex={0}
      aria-label="Chat with us on WhatsApp"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openChat(); } }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        width: BTN_SIZE,
        height: BTN_SIZE,
        touchAction: 'none',
        zIndex: 40,
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      className={`wa-fab group rounded-full outline-none ${isDragging ? 'cursor-grabbing' : 'cursor-pointer'}`}
    >
      {/* Soft attention rings — play a few times on load, then stop */}
      <span className="wa-ring absolute inset-0 rounded-full bg-[#25D366]" aria-hidden="true" />
      <span className="wa-ring wa-ring--late absolute inset-0 rounded-full bg-[#25D366]" aria-hidden="true" />

      {/* The button face */}
      <span
        className={`relative flex items-center justify-center w-full h-full rounded-full text-white
          bg-gradient-to-b from-[#2fe073] to-[#1ebe5a]
          ring-1 ring-inset ring-white/25
          shadow-[0_10px_25px_-6px_rgba(18,140,74,0.55),0_4px_10px_-4px_rgba(0,0,0,0.25)]
          transition-transform duration-200 ease-out
          group-hover:scale-[1.06] group-active:scale-95
          group-focus-visible:ring-2 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-paper group-focus-visible:ring-gray-900
          ${isDragging ? 'scale-110 shadow-[0_18px_35px_-8px_rgba(18,140,74,0.6),0_6px_14px_-6px_rgba(0,0,0,0.3)]' : ''}`}
      >
        <WhatsAppGlyph size={28} />

        {/* "We're online" dot */}
        <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5" aria-hidden="true">
          <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-yellow-400 ring-2 ring-white" />
        </span>
      </span>

      {/* Hover / focus label */}
      <span
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap
          ${labelOnLeft ? 'right-full mr-3 origin-right' : 'left-full ml-3 origin-left'}
          rounded-full bg-gray-900 text-white pl-3.5 pr-4 py-2 text-[13px] font-semibold
          shadow-[0_8px_20px_-8px_rgba(0,0,0,0.45)]
          opacity-0 scale-95 transition-all duration-200
          ${isDragging ? '' : 'group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100'}`}
      >
        <span className="inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#25D366]" aria-hidden="true" />
          Chat with us on WhatsApp
        </span>
      </span>
    </div>
  );
}
