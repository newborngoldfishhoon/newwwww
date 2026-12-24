import React, { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../utils/audioEngine';

const PALETTE = [
  '#1f2937',
  '#8c1c28',
  '#d9534f',
  '#e8993a',
  '#e8c967',
  '#2d7a56',
  '#2c6aa0',
  '#5d3f7d',
  '#9c5d38',
  '#f8f5ef',
];

const BRUSHES = [
  { id: 'pencil', label: 'Graphite Pencil', alpha: 0.72, scale: 0.55 },
  { id: 'charcoal', label: 'Charcoal', alpha: 0.48, scale: 1.5 },
  { id: 'watercolor', label: 'Watercolor', alpha: 0.22, scale: 2.2 },
  { id: 'acrylic', label: 'Acrylic Brush', alpha: 0.96, scale: 1.2 },
  { id: 'eraser', label: 'Eraser', alpha: 1, scale: 1.8 },
];

export default function ArtGift({ state, onChange }) {
  const canvasRef = useRef(null);
  const [strokes, setStrokes] = useState(() => state?.strokes || []);
  const [color, setColor] = useState(state?.color || '#8c1c28');
  const [brush, setBrush] = useState('acrylic');
  const [size, setSize] = useState(6);
  const drawingRef = useRef(false);
  const activeStrokeRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ strokes, color });
  }, [strokes, color]);

  const redrawCanvas = useCallback(
    (strokeList) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Warm textured cream sketchbook paper
      ctx.fillStyle = '#f8f2e4';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(175, 152, 118, 0.14)';
      ctx.lineWidth = 1;
      for (let y = 24; y < h; y += 26) {
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(w - 16, y);
        ctx.stroke();
      }

      strokeList.forEach((s) => {
        if (!s.points.length) return;
        const b = BRUSHES.find((item) => item.id === s.brush) || BRUSHES[3];
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = b.alpha;
        ctx.strokeStyle = s.brush === 'eraser' ? '#f8f2e4' : s.color;
        ctx.lineWidth = s.size * b.scale;
        ctx.beginPath();
        ctx.moveTo(s.points[0].x * w, s.points[0].y * h);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x * w, s.points[i].y * h);
        }
        ctx.stroke();
        ctx.restore();
      });
    },
    []
  );

  useEffect(() => {
    redrawCanvas(strokes);
    const onResize = () => redrawCanvas(strokes);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [strokes, redrawCanvas]);

  const getNormPoint = (ev) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (ev) => {
    audioEngine.ensureContext();
    canvasRef.current?.setPointerCapture?.(ev.pointerId);
    drawingRef.current = true;
    const pt = getNormPoint(ev);
    activeStrokeRef.current = { brush, color, size, points: [pt, pt] };
    redrawCanvas([...strokes, activeStrokeRef.current]);
  };

  const handlePointerMove = (ev) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    activeStrokeRef.current.points.push(getNormPoint(ev));
    redrawCanvas([...strokes, activeStrokeRef.current]);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    drawingRef.current = false;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setStrokes((prev) => [...prev, finished]);
  };

  const downloadSketch = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'christmas-sketchbook.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="art-studio-layout">
      <div className="sketchbook-frame">
        <div className="sketchbook-rings" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
        <canvas
          ref={canvasRef}
          className="art-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>

      <div className="art-toolbar">
        <div className="chip-grid">
          {BRUSHES.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`chip-btn ${brush === b.id ? 'active' : ''}`}
              onClick={() => setBrush(b.id)}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="swatch-palette">
          {PALETTE.map((swatch) => (
            <button
              key={swatch}
              type="button"
              className={`swatch-dot ${color === swatch && brush !== 'eraser' ? 'active' : ''}`}
              style={{ background: swatch }}
              aria-label={`Select color ${swatch}`}
              onClick={() => {
                setColor(swatch);
                if (brush === 'eraser') setBrush('acrylic');
              }}
            />
          ))}
          <input
            type="color"
            className="swatch-picker"
            value={color}
            aria-label="Custom paint color"
            onChange={(e) => {
              setColor(e.target.value);
              if (brush === 'eraser') setBrush('acrylic');
            }}
          />
        </div>

        <div className="panel-row-between">
          <label className="range-control compact">
            <span>Size {size}px</span>
            <input type="range" min="2" max="24" value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>
          <div className="chip-grid">
            <button
              type="button"
              className="chip-btn"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={!strokes.length}
            >
              Undo
            </button>
            <button type="button" className="chip-btn" onClick={() => setStrokes([])} disabled={!strokes.length}>
              Clear
            </button>
            <button type="button" className="chip-btn active" onClick={downloadSketch}>
              Save PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
