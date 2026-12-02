import { useState, useEffect, useRef } from 'react';
import { io as socketIO } from 'socket.io-client';
import {
  PenLine, Eraser, Type, RotateCcw, RotateCw, X,
} from 'lucide-react';

const SERVER_URL = import.meta.env.VITE_API_URL?.replace('/api', '') ?? '';

const COLORS = [
  '#1a1e1a', '#ef4444', '#3b82f6', '#437056',
  '#f59e0b', '#8b5cf6', '#ec4899', '#ffffff',
];
const WIDTHS = [2, 4, 7, 12, 20];

export default function LiveWhiteboard({ roomId, isTutor }) {
  const canvasRef  = useRef(null);
  const socketRef  = useRef(null);
  const [tool,   setTool]   = useState('pen');
  const [color,  setColor]  = useState('#1a1e1a');
  const [width,  setWidth]  = useState(4);
  const [showEq, setShowEq] = useState(false);
  const [eqText, setEqText] = useState('');
  const isDrawing = useRef(false);
  const history   = useRef([]);
  const hIdx      = useRef(-1);

  const norm   = (x, y) => ({ px: x / canvasRef.current.width,  py: y / canvasRef.current.height });
  const denorm = (px, py) => ({ x: px * canvasRef.current.width, y: py * canvasRef.current.height });

  const applyImage = (dataUrl) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    };
  };

  // Resize canvas while preserving content
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = canvas.parentElement;
      const snap = canvas.toDataURL();
      canvas.width  = w;
      canvas.height = h;
      applyImage(snap);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, []);

  // Socket.io sync
  useEffect(() => {
    if (!roomId) return;
    const socket = socketIO(SERVER_URL || window.location.origin, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;
    socket.emit('board:join', roomId);

    if (!isTutor) {
      socket.emit('board:sync-request', { roomId });
      socket.on('board:sync', ({ dataUrl }) => applyImage(dataUrl));

      socket.on('board:begin', ({ tool: t, color: c, lw, px, py }) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const { x, y } = denorm(px, py);
        ctx.beginPath();
        ctx.moveTo(x, y);
        if (t === 'eraser') {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.lineWidth = lw;
        } else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = c;
          ctx.lineWidth   = lw;
          ctx.lineCap     = 'round';
          ctx.lineJoin    = 'round';
        }
      });
      socket.on('board:move', ({ px, py }) => {
        const { x, y } = denorm(px, py);
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) { ctx.lineTo(x, y); ctx.stroke(); }
      });
      socket.on('board:end', () => {});
      socket.on('board:clear', () => {
        const c = canvasRef.current;
        if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
      });
      socket.on('board:text', ({ px, py, text, color: c, fontSize }) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const { x, y } = denorm(px, py);
        const ctx = canvas.getContext('2d');
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = `${fontSize}px Inter, sans-serif`;
        ctx.fillStyle = c;
        ctx.fillText(text, x, y);
      });
      socket.on('board:eq', ({ text, color: c, fontSize }) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = `italic bold ${fontSize}px Georgia, serif`;
        ctx.fillStyle = c;
        ctx.fillText(text, canvas.width / 2 - ctx.measureText(text).width / 2, canvas.height / 2);
      });
    } else {
      socket.on('board:sync-request', ({ from }) => {
        const canvas = canvasRef.current;
        if (canvas) socket.emit('board:sync-response', { to: from, dataUrl: canvas.toDataURL() });
      });
    }

    return () => { socket.emit('board:leave', roomId); socket.disconnect(); };
  }, [roomId, isTutor]);

  const emit = (ev, data = {}) => {
    if (isTutor && socketRef.current) socketRef.current.emit(ev, { roomId, ...data });
  };

  const snap = () => {
    const canvas = canvasRef.current;
    history.current = history.current.slice(0, hIdx.current + 1);
    history.current.push(canvas.toDataURL());
    hIdx.current = history.current.length - 1;
  };

  const restore = (idx) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (idx >= 0) applyImage(history.current[idx]);
  };

  const undo = () => { hIdx.current = Math.max(-1, hIdx.current - 1); restore(hIdx.current); };
  const redo = () => {
    if (hIdx.current >= history.current.length - 1) return;
    hIdx.current++;
    restore(hIdx.current);
  };

  const clearBoard = () => {
    canvasRef.current.getContext('2d').clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    snap();
    emit('board:clear');
  };

  const getXY = (e) => {
    const canvas = canvasRef.current;
    const r = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return {
      x: (src.clientX - r.left) * (canvas.width / r.width),
      y: (src.clientY - r.top)  * (canvas.height / r.height),
    };
  };

  const onDown = (e) => {
    if (!isTutor || tool === 'text') return;
    e.preventDefault();
    isDrawing.current = true;
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getXY(e);
    const lw = tool === 'eraser' ? width * 4 : width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = lw;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth   = lw;
      ctx.lineCap     = 'round';
      ctx.lineJoin    = 'round';
    }
    emit('board:begin', { tool, color, lw, ...norm(x, y) });
  };

  const onMove = (e) => {
    if (!isTutor || !isDrawing.current) return;
    e.preventDefault();
    const { x, y } = getXY(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
    emit('board:move', norm(x, y));
  };

  const onUp = () => {
    if (!isTutor || !isDrawing.current) return;
    isDrawing.current = false;
    snap();
    emit('board:end');
  };

  const onClick = (e) => {
    if (!isTutor || tool !== 'text') return;
    const { x, y } = getXY(e);
    const text = window.prompt('Enter text for the whiteboard:');
    if (!text) return;
    const fontSize = width * 3 + 10;
    const ctx = canvasRef.current.getContext('2d');
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = `${fontSize}px Inter, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    snap();
    emit('board:text', { text, color, fontSize, ...norm(x, y) });
  };

  const placeEq = () => {
    if (!eqText.trim()) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const fontSize = Math.max(width * 2 + 14, 20);
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = `italic bold ${fontSize}px Georgia, serif`;
    ctx.fillStyle = color;
    ctx.fillText(eqText, canvas.width / 2 - ctx.measureText(eqText).width / 2, canvas.height / 2);
    snap();
    emit('board:eq', { text: eqText, color, fontSize });
    setShowEq(false);
    setEqText('');
  };

  const download = () => {
    const a = document.createElement('a');
    a.download = 'whiteboard.png';
    a.href = canvasRef.current.toDataURL();
    a.click();
  };

  return (
    <div className="flex flex-col h-full relative">
      {isTutor ? (
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-white border-b border-gray-900/10 shrink-0">
          <div className="flex items-center gap-0.5 border-r border-gray-200 pr-2.5 mr-1">
            {[{ t: 'pen', Icon: PenLine, l: 'Pen' }, { t: 'eraser', Icon: Eraser, l: 'Eraser' }, { t: 'text', Icon: Type, l: 'Text' }].map(({ t, Icon, l }) => (
              <button key={t} type="button" onClick={() => setTool(t)} aria-pressed={tool === t} aria-label={l} title={l}
                className={`w-9 h-9 flex items-center justify-center transition-colors ${tool === t ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-paper-deep'}`}>
                <Icon size={15} aria-hidden="true" />
              </button>
            ))}
            <button type="button" onClick={() => setShowEq(true)} aria-label="Write an equation" title="Equation"
              className={`w-9 h-9 text-[15px] font-serif transition-colors ${showEq ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-paper-deep'}`}>∑</button>
          </div>
          <div className="flex items-center gap-1 border-r border-gray-200 pr-2.5 mr-1">
            {COLORS.map(c => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-pressed={color === c} aria-label={`Colour ${c}`}
                className={`w-6 h-6 rounded-full border-2 ${color === c ? 'border-gray-900 ring-2 ring-white ring-inset' : 'border-gray-300'}`}
                style={{ backgroundColor: c }} />
            ))}
          </div>
          <div className="flex items-center gap-1 border-r border-gray-200 pr-2.5 mr-1">
            {WIDTHS.map(w => (
              <button key={w} type="button" onClick={() => setWidth(w)} aria-pressed={width === w} aria-label={`Line width ${w}`}
                className={`w-8 h-8 flex items-center justify-center transition-colors ${width === w ? 'bg-paper-deep outline outline-1 outline-gray-900' : 'hover:bg-paper-deep'}`}>
                <div className="rounded-full bg-gray-800" style={{ width: Math.min(w, 16), height: Math.min(w, 16) }} />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 ml-auto">
            <button type="button" onClick={undo} aria-label="Undo" title="Undo" className="w-9 h-9 flex items-center justify-center text-gray-700 hover:bg-paper-deep"><RotateCcw size={14} aria-hidden="true" /></button>
            <button type="button" onClick={redo} aria-label="Redo" title="Redo" className="w-9 h-9 flex items-center justify-center text-gray-700 hover:bg-paper-deep"><RotateCw size={14} aria-hidden="true" /></button>
            <button type="button" onClick={clearBoard} className="min-h-9 px-2.5 text-[13px] font-semibold text-red-700 underline underline-offset-4">Clear</button>
            <button type="button" onClick={download} className="min-h-9 px-2.5 text-[13px] font-semibold text-gray-900 underline underline-offset-4">Save image</button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-4 py-2 bg-paper border-b border-gray-900/10 shrink-0">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
          <span className="text-gray-900 text-[13px] font-semibold">Watching your tutor’s board</span>
          <button type="button" onClick={download} className="ml-auto min-h-9 px-2 text-[13px] font-semibold text-gray-900 underline underline-offset-4">Save image</button>
        </div>
      )}

      <div className="flex-1 relative overflow-hidden bg-white"
        style={{ backgroundImage: 'radial-gradient(circle, #e5e7eb 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
        <canvas
          ref={canvasRef}
          className="absolute inset-0 touch-none"
          style={{ cursor: !isTutor ? 'default' : tool === 'eraser' ? 'cell' : tool === 'text' ? 'text' : 'crosshair' }}
          onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
          onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}
          onClick={onClick}
        />
      </div>

      {showEq && isTutor && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-30">
          <div className="bg-white p-6 w-full max-w-sm mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-display text-[1.3rem] text-gray-900">Add an equation</h3>
              <button onClick={() => { setShowEq(false); setEqText(''); }}
                aria-label="Close" className="w-9 h-9 flex items-center justify-center text-gray-600 hover:text-gray-900"><X size={16} aria-hidden="true" /></button>
            </div>
            <p className="text-[13px] text-gray-700 mb-3">Type it as you’d write it. It goes in the middle of the board.</p>
            <input type="text" value={eqText} onChange={e => setEqText(e.target.value)}
              placeholder="e.g.  x = (-b ± √(b²−4ac)) / 2a"
              className="w-full border border-gray-900/20 px-4 py-3 text-sm font-mono focus:outline-none focus:border-gray-900"
              autoFocus onKeyDown={e => e.key === 'Enter' && placeEq()} />
            {eqText && (
              <div className="mt-3 p-4 bg-paper border-l-[3px] border-yellow-400 text-center font-serif text-lg italic text-gray-900">{eqText}</div>
            )}
            <p className="text-[12.5px] text-gray-600 mt-2">Try: 
              {['E = mc²', 'F = ma', 'PV = nRT', 'a² + b² = c²'].map(ex => (
                <button key={ex} onClick={() => setEqText(ex)} type="button" className="text-gray-900 underline underline-offset-2 mr-3 font-mono">{ex}</button>
              ))}
            </p>
            <div className="flex items-center gap-4 mt-5">
              <button onClick={() => { setShowEq(false); setEqText(''); }}
                className="min-h-11 px-3 text-[14px] font-semibold text-gray-900 underline underline-offset-4">Cancel</button>
              <button onClick={placeEq}
                className="flex-1 min-h-11 bg-gray-900 text-white font-semibold rounded-full hover:bg-green-700 text-[14px] transition-colors">Put it on the board</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
