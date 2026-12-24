import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../../utils/audioEngine';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/* Interactive Circular Rotating Brass Caesar Cipher Wheel */
export function CipherWheelModal({ onSolved, onClose }) {
  const wheelRef = useRef(null);
  const [shift, setShift] = useState(0);
  const [answer, setAnswer] = useState('');
  const draggingRef = useRef(false);

  const updateShiftFromPointer = (clientX, clientY) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(clientY - cy, clientX - cx);
    const norm = ((angle * 180) / Math.PI + 450) % 360;
    const nextShift = Math.round((norm / 360) * 26) % 26;
    if (nextShift !== shift) {
      audioEngine.playCubeTurn();
      setShift(nextShift);
    }
  };

  const decoded = 'HFKR'
    .split('')
    .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 - shift + 26) % 26) + 65))
    .join('');

  const isSolved = answer.trim().toUpperCase() === 'ECHO';

  return (
    <div className="puzzle-modal-backdrop" onClick={onClose}>
      <div className="puzzle-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-row-between">
          <strong className="panel-status">Brass Cipher Wheel &amp; Riddle</strong>
          <button type="button" className="chip-btn" onClick={onClose}>✕</button>
        </div>
        <p className="mono-metric">Drag around the brass ring to rotate the inner alphabet (Shift -{shift})</p>

        <div
          ref={wheelRef}
          className="cipher-wheel"
          onPointerDown={(e) => {
            audioEngine.ensureContext();
            draggingRef.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            updateShiftFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) updateShiftFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
        >
          <div className="cipher-outer-ring">
            {ALPHABET.map((l, i) => (
              <span key={l} style={{ '--deg': `${(i * 360) / 26}deg` }}>{l}</span>
            ))}
          </div>
          <div className="cipher-inner-ring" style={{ transform: `rotate(${(shift * 360) / 26}deg)` }}>
            {ALPHABET.map((l, i) => (
              <span key={l} style={{ '--deg': `${(i * 360) / 26}deg` }}>{l}</span>
            ))}
          </div>
          <div className="cipher-center">
            <small>HFKR →</small>
            <strong>{decoded}</strong>
          </div>
        </div>

        <p className="mystery-story" style={{ fontSize: '15px' }}>
          “I speak without a mouth and hear without ears. I have no body, yet I come alive with wind. What am I?”
        </p>

        <div className="panel-row-between">
          <input
            type="text"
            className="mystery-input"
            placeholder="Enter decoded word…"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <button
            type="button"
            className="gold-primary-btn"
            disabled={!isSolved}
            onClick={() => {
              audioEngine.playHorrorCue('unlock');
              onSolved?.();
            }}
          >
            <span>Unlock Passage</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* Interactive Draggable Circular Grandfather Clock Dial */
export function GrandfatherClockModal({ onSolved, onClose }) {
  const dialRef = useRef(null);
  const [hour, setHour] = useState(6);
  const [minute, setMinute] = useState(0);
  const [mode, setMode] = useState('minute'); // 'hour' | 'minute'
  const draggingRef = useRef(false);

  const handleDialPointer = (clientX, clientY) => {
    const el = dialRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const angle = Math.atan2(clientY - (r.top + r.height / 2), clientX - (r.left + r.width / 2));
    const deg = ((angle * 180) / Math.PI + 450) % 360;
    if (mode === 'hour') {
      const h = Math.round(deg / 30) % 12 || 12;
      if (h !== hour) {
        audioEngine.playCubeTurn();
        setHour(h);
      }
    } else {
      const m = (Math.round(deg / 30) * 5) % 60;
      if (m !== minute) {
        audioEngine.playCubeTurn();
        setMinute(m);
      }
    }
  };

  const solved = hour === 11 && minute === 45;

  useEffect(() => {
    if (solved) {
      audioEngine.playChime(12);
    }
  }, [solved]);

  return (
    <div className="puzzle-modal-backdrop" onClick={onClose}>
      <div className="puzzle-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-row-between">
          <strong className="panel-status">Grandfather Clock ({String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')})</strong>
          <button type="button" className="chip-btn" onClick={onClose}>✕</button>
        </div>
        <div className="chip-grid">
          <button type="button" className={`chip-btn ${mode === 'hour' ? 'active' : ''}`} onClick={() => setMode('hour')}>
            Drag Hour Hand
          </button>
          <button type="button" className={`chip-btn ${mode === 'minute' ? 'active' : ''}`} onClick={() => setMode('minute')}>
            Drag Minute Hand
          </button>
        </div>

        <div
          ref={dialRef}
          className="tactile-clock-dial"
          onPointerDown={(e) => {
            audioEngine.ensureContext();
            draggingRef.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            handleDialPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) handleDialPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="tactile-num" style={{ '--deg': `${(i + 1) * 30}deg` }}>
              <b>{i + 1}</b>
            </span>
          ))}
          <div className="tactile-hand hour" style={{ transform: `translateX(-50%) rotate(${hour * 30}deg)` }} />
          <div className="tactile-hand minute" style={{ transform: `translateX(-50%) rotate(${minute * 6}deg)` }} />
          <div className="tactile-cap" />
        </div>

        {solved ? (
          <button type="button" className="gold-primary-btn" onClick={onSolved}>
            <span>Chimes Ring! Claim Mirror Hint →</span>
          </button>
        ) : (
          <span className="mono-metric">Drag the hands around the face to the time carved in the Foyer (11:45).</span>
        )}
      </div>
    </div>
  );
}

/* Interactive Swipe-to-Wipe Frosted Mirror */
export function FrostedMirrorModal({ onScare, onSolved, onClose }) {
  const canvasRef = useRef(null);
  const wipedRef = useRef(new Set());
  const scaredRef = useRef(false);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = (canvas.width = 360);
    const h = (canvas.height = 180);
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#9db6cf');
    grad.addColorStop(1, '#6682a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillText('Swipe across the frosted glass…', 56, 94);
  }, []);

  const wipe = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    wipedRef.current.add(`${Math.floor(x / 36)}-${Math.floor(y / 30)}`);
    const nextPct = Math.min(100, Math.round((wipedRef.current.size / 36) * 100));
    setPct(nextPct);
    if (nextPct >= 45 && !scaredRef.current) {
      scaredRef.current = true;
      onScare?.();
    }
  };

  return (
    <div className="puzzle-modal-backdrop" onClick={onClose}>
      <div className="puzzle-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-row-between">
          <strong className="panel-status">Frosted Manor Mirror ({pct}% cleared)</strong>
          <button type="button" className="chip-btn" onClick={onClose}>✕</button>
        </div>
        <div className="mirror-wrapper" style={{ height: '180px' }}>
          <div className="mirror-underlay">
            <span>👁 1 2 2 5</span>
          </div>
          <canvas
            ref={canvasRef}
            className="mirror-canvas"
            onPointerDown={(e) => {
              audioEngine.ensureContext();
              wipe(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1 || e.pointerType === 'touch') wipe(e);
            }}
          />
        </div>
        {pct >= 45 ? (
          <button type="button" className="gold-primary-btn" onClick={onSolved}>
            <span>Remember Code “1225” →</span>
          </button>
        ) : (
          <span className="mono-metric">Rub the ice away with your finger or mouse…</span>
        )}
      </div>
    </div>
  );
}

/* Interactive 4-Digit Brass Padlock Modal */
export function PadlockModal({ onSolved, onClose }) {
  const [digits, setDigits] = useState([0, 0, 0, 0]);
  const solved = digits.join('') === '1225';

  return (
    <div className="puzzle-modal-backdrop" onClick={onClose}>
      <div className="puzzle-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-row-between">
          <strong className="panel-status">Attic Stairwell Brass Padlock</strong>
          <button type="button" className="chip-btn" onClick={onClose}>✕</button>
        </div>
        <p className="mono-metric">Spin the 4 brass tumblers to the code etched in the mirror:</p>
        <div className="tumbler-row">
          {digits.map((d, i) => (
            <button
              key={i}
              type="button"
              className="tumbler-dial"
              onClick={() => {
                audioEngine.ensureContext();
                audioEngine.playCubeTurn();
                setDigits((prev) => prev.map((v, idx) => (idx === i ? (v + 1) % 10 : v)));
              }}
            >
              {d}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="gold-primary-btn"
          disabled={!solved}
          onClick={() => {
            audioEngine.playHorrorCue('unlock');
            onSolved?.();
          }}
        >
          <span>Unbolt Attic Door →</span>
        </button>
      </div>
    </div>
  );
}

/* Interactive Book Reordering Shelf Modal */
const TARGET_BOOKS = ['Winter Snow', 'Crimson Heart', 'Midnight Star', 'Silent Bell'];

export function BookshelfModal({ onJumpScare, onSolved, onClose }) {
  const [books, setBooks] = useState(['Midnight Star', 'Winter Snow', 'Silent Bell', 'Crimson Heart']);
  const [picked, setPicked] = useState(null);
  const scaredRef = useRef(false);

  const solved = books.every((b, i) => b === TARGET_BOOKS[i]);

  const tapBook = (idx) => {
    audioEngine.ensureContext();
    if (!scaredRef.current && idx === 2) {
      scaredRef.current = true;
      onJumpScare?.();
    }
    if (picked === null) {
      setPicked(idx);
      return;
    }
    const next = [...books];
    const tmp = next[picked];
    next[picked] = next[idx];
    next[idx] = tmp;
    setBooks(next);
    setPicked(null);
    audioEngine.playWoodMove(false);
  };

  return (
    <div className="puzzle-modal-backdrop" onClick={onClose}>
      <div className="puzzle-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-row-between">
          <strong className="panel-status">Mahogany Bookshelf</strong>
          <button type="button" className="chip-btn" onClick={onClose}>✕</button>
        </div>
        <p className="mono-metric">
          Tap two books to swap them into order: <b>Winter Snow → Crimson Heart → Midnight Star → Silent Bell</b>
        </p>
        <div className="book-row">
          {books.map((title, idx) => (
            <button
              key={title}
              type="button"
              className={`book-spine ${picked === idx ? 'selected' : ''} ${solved ? 'solved' : ''}`}
              onClick={() => !solved && tapBook(idx)}
            >
              {title}
            </button>
          ))}
        </div>
        {solved && (
          <button
            type="button"
            className="gold-primary-btn"
            onClick={() => {
              audioEngine.playHorrorCue('unlock');
              onSolved?.();
            }}
          >
            <span>Open Secret Drawer (Cipher Clue) →</span>
          </button>
        )}
      </div>
    </div>
  );
}
