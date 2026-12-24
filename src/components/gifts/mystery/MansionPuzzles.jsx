import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../../utils/audioEngine';

/* ---------------- CHAPTER 1: THE FOYER ---------------- */
export function FoyerChapter({ onGhostFlash, onComplete }) {
  const [paintingMoved, setPaintingMoved] = useState(0); // 0..100 drag slider
  const [rugLifted, setRugLifted] = useState(0); // 0..100 drag corner
  const [hasWindingKey, setHasWindingKey] = useState(false);
  const [boxWound, setBoxWound] = useState(false);
  const [doorUnlocked, setDoorUnlocked] = useState(false);
  const [lightPos, setLightPos] = useState({ x: 50, y: 50 });
  const ghostTriggered = useRef(false);

  const handlePaintingSlide = (val) => {
    setPaintingMoved(val);
    if (val > 72 && !ghostTriggered.current) {
      ghostTriggered.current = true;
      onGhostFlash?.('A pale Victorian figure flickers behind the cracked foyer window as thunder strikes!');
    }
  };

  const handleWindBox = () => {
    if (!hasWindingKey || boxWound) return;
    audioEngine.ensureContext();
    audioEngine.playHorrorCue('musicbox');
    setBoxWound(true);
  };

  return (
    <div
      className="mystery-room-card"
      style={{
        '--lx': `${lightPos.x}%`,
        '--ly': `${lightPos.y}%`,
      }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setLightPos({
          x: Math.round(((e.clientX - r.left) / r.width) * 100),
          y: Math.round(((e.clientY - r.top) / r.height) * 100),
        });
      }}
    >
      <div className="flashlight-mask" aria-hidden="true" />
      <div className="mystery-room-inner">
        <div className="panel-row-between">
          <strong className="panel-status">Chapter 1 · The Foyer of Whispered Promises</strong>
          <span className="mono-metric">Sweep pointer/finger to shine flashlight</span>
        </div>

        <p className="mystery-story">
          The front door slams shut behind you. Somewhere upstairs, a clock stops. Search the painting, the dusty rug, and the brass music box.
        </p>

        <div className="puzzle-grid">
          {/* Crooked Painting Drag */}
          <div className="tactile-box">
            <strong>1. Crooked Oil Painting</strong>
            <label className="range-control">
              <span>Drag painting aside ({paintingMoved}%)</span>
              <input
                type="range"
                min="0"
                max="100"
                value={paintingMoved}
                onChange={(e) => handlePaintingSlide(Number(e.target.value))}
              />
            </label>
            {paintingMoved > 70 ? (
              <div className="clue-reveal">
                Etched in plaster: <b>“THE CLOCK STOPPED AT 11:45”</b>
              </div>
            ) : (
              <span className="mono-metric">Something is scratched into the wall behind the frame…</span>
            )}
          </div>

          {/* Dusty Rug Lift */}
          <div className="tactile-box">
            <strong>2. Torn Crimson Rug</strong>
            <label className="range-control">
              <span>Pull corner back ({rugLifted}%)</span>
              <input
                type="range"
                min="0"
                max="100"
                value={rugLifted}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setRugLifted(v);
                  if (v > 80 && !hasWindingKey) {
                    audioEngine.ensureContext();
                    audioEngine.playHorrorCue('clue');
                    setHasWindingKey(true);
                  }
                }}
              />
            </label>
            {hasWindingKey ? (
              <div className="clue-reveal">Found: <b>Silver Winding Key</b>!</div>
            ) : (
              <span className="mono-metric">The floorboards bulge slightly underneath…</span>
            )}
          </div>

          {/* Brass Music Box */}
          <div className="tactile-box">
            <strong>3. Locked Brass Music Box</strong>
            {!boxWound ? (
              <button
                type="button"
                className={`chip-btn ${hasWindingKey ? 'active' : ''}`}
                disabled={!hasWindingKey}
                onClick={handleWindBox}
              >
                {hasWindingKey ? 'Insert Silver Key & Wind Music Box' : 'Needs Silver Winding Key'}
              </button>
            ) : (
              <div className="clue-reveal">
                Lullaby plays… Inside lies the <b>Study Iron Key</b> &amp; Scroll:
                <br />
                <i>“First Winter Snow, then Crimson Heart, then Midnight Star, last Silent Bell.”</i>
              </div>
            )}
          </div>
        </div>

        <div className="panel-row-between">
          <span className="mono-metric">
            {boxWound ? 'Study Iron Key acquired!' : 'Unlock the music box to find the Study Key.'}
          </span>
          <button
            type="button"
            className="gold-primary-btn"
            disabled={!boxWound || doorUnlocked}
            onClick={() => {
              audioEngine.ensureContext();
              audioEngine.playHorrorCue('unlock');
              setDoorUnlocked(true);
              onComplete?.();
            }}
          >
            <span>Unlock Library Door →</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- CHAPTER 2: THE LIBRARY ---------------- */
const TARGET_BOOKS = ['Winter Snow', 'Crimson Heart', 'Midnight Star', 'Silent Bell'];

export function LibraryChapter({ onJumpScare, onComplete }) {
  const [books, setBooks] = useState(['Midnight Star', 'Winter Snow', 'Silent Bell', 'Crimson Heart']);
  const [selectedBookIdx, setSelectedBookIdx] = useState(null);
  const [shelfSolved, setShelfSolved] = useState(false);
  const [cipherShift, setCipherShift] = useState(0);
  const [riddleAnswer, setRiddleAnswer] = useState('');
  const scareDone = useRef(false);

  const swapBook = (idx) => {
    audioEngine.ensureContext();
    if (!scareDone.current && idx === 2) {
      scareDone.current = true;
      onJumpScare?.('A ghostly face lunges from behind the dusty shelves before vanishing into mist!');
    }
    if (selectedBookIdx === null) {
      setSelectedBookIdx(idx);
      return;
    }
    const next = [...books];
    const tmp = next[selectedBookIdx];
    next[selectedBookIdx] = next[idx];
    next[idx] = tmp;
    setBooks(next);
    setSelectedBookIdx(null);
    audioEngine.playWoodMove(false);

    if (next.every((b, i) => b === TARGET_BOOKS[i])) {
      audioEngine.playHorrorCue('unlock');
      setShelfSolved(true);
    }
  };

  // Caesar decoder for "HFKR" -> shift 3 backwards = "ECHO"
  const shiftWord = (word, s) =>
    word
      .split('')
      .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 - s + 26) % 26) + 65))
      .join('');

  const decodedCipher = shiftWord('HFKR', cipherShift);
  const riddleSolved = riddleAnswer.trim().toUpperCase() === 'ECHO';

  return (
    <div className="mystery-room-card">
      <div className="mystery-room-inner">
        <div className="panel-row-between">
          <strong className="panel-status">Chapter 2 · The Library of Forgotten Letters</strong>
          <span className="mono-metric">Tap two books to swap them</span>
        </div>

        <p className="mystery-story">
          A hidden passage waits behind the mahogany bookcase. Order the 4 books using the scroll from the foyer, then spin the brass cipher wheel to solve the librarian’s riddle.
        </p>

        <div className="puzzle-grid">
          <div className="tactile-box">
            <strong>1. Secret Bookcase Order</strong>
            <div className="book-row">
              {books.map((title, idx) => (
                <button
                  key={title}
                  type="button"
                  className={`book-spine ${selectedBookIdx === idx ? 'selected' : ''} ${shelfSolved ? 'solved' : ''}`}
                  onClick={() => !shelfSolved && swapBook(idx)}
                >
                  {title}
                </button>
              ))}
            </div>
            {shelfSolved ? (
              <div className="clue-reveal">Click! A secret drawer pops open with a Cipher Wheel &amp; Note: <b>“DECODE: HFKR (Shift 3)”</b></div>
            ) : (
              <span className="mono-metric">Order: Winter Snow → Crimson Heart → Midnight Star → Silent Bell</span>
            )}
          </div>

          <div className="tactile-box">
            <strong>2. Brass Caesar Cipher Wheel</strong>
            <label className="range-control">
              <span>Spin Cipher Wheel (Shift -{cipherShift})</span>
              <input
                type="range"
                min="0"
                max="10"
                value={cipherShift}
                onChange={(e) => {
                  audioEngine.ensureContext();
                  audioEngine.playCubeTurn();
                  setCipherShift(Number(e.target.value));
                }}
              />
            </label>
            <div className="clue-reveal">
              Cipher Output: <b style={{ letterSpacing: '0.25em' }}>{decodedCipher}</b>
            </div>
          </div>

          <div className="tactile-box">
            <strong>3. The Librarian’s Riddle Lock</strong>
            <p className="mono-metric">
              “I speak without a mouth and hear without ears. I have no body, yet I come alive with wind. What am I?”
            </p>
            <div className="panel-row-between">
              <input
                type="text"
                className="mystery-input"
                placeholder="Type decoded word…"
                value={riddleAnswer}
                onChange={(e) => setRiddleAnswer(e.target.value)}
              />
              <button
                type="button"
                className="gold-primary-btn"
                disabled={!shelfSolved || !riddleSolved}
                onClick={() => {
                  audioEngine.ensureContext();
                  audioEngine.playHorrorCue('unlock');
                  onComplete?.();
                }}
              >
                <span>Open Secret Passage →</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- CHAPTER 3: CLOCKWORK GALLERY & MIRROR ---------------- */
export function GalleryChapter({ onJumpScare, onComplete }) {
  const mirrorCanvasRef = useRef(null);
  const [clockHour, setClockHour] = useState(6);
  const [clockMin, setClockMin] = useState(0);
  const [clockSolved, setClockSolved] = useState(false);
  const [wipePercent, setWipePercent] = useState(0);
  const [digits, setDigits] = useState([0, 0, 0, 0]);
  const wipedSetRef = useRef(new Set());
  const mirrorScareRef = useRef(false);

  // Check if Grandfather clock set to 11:45
  useEffect(() => {
    if (clockHour === 11 && clockMin === 45 && !clockSolved) {
      audioEngine.ensureContext();
      audioEngine.playChime(12);
      setClockSolved(true);
    }
  }, [clockHour, clockMin, clockSolved]);

  // Setup wipeable frosted mirror canvas
  useEffect(() => {
    const canvas = mirrorCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = (canvas.width = 320);
    const h = (canvas.height = 140);

    // Draw frost overlay
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#9fb6cc');
    grad.addColorStop(1, '#718ba6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('Wipe frost off the mirror…', 72, 74);
  }, []);

  const wipeMirror = (e) => {
    const canvas = mirrorCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    const cell = `${Math.floor(x / 32)}-${Math.floor(y / 28)}`;
    wipedSetRef.current.add(cell);
    const pct = Math.min(100, Math.round((wipedSetRef.current.size / 36) * 100));
    setWipePercent(pct);

    if (pct >= 45 && !mirrorScareRef.current) {
      mirrorScareRef.current = true;
      onJumpScare?.('In the cleared glass, a shadow stands right behind your shoulder! Written in frost: 1 2 2 5');
    }
  };

  const padlockSolved = clockSolved && digits.join('') === '1225';

  return (
    <div className="mystery-room-card">
      <div className="mystery-room-inner">
        <div className="panel-row-between">
          <strong className="panel-status">Chapter 3 · The Clockwork Gallery &amp; Mirror</strong>
          <span className="mono-metric">Set the clock &amp; wipe the frost</span>
        </div>

        <div className="puzzle-grid">
          {/* Grandfather Clock Hands */}
          <div className="tactile-box">
            <strong>1. Broken Grandfather Clock</strong>
            <div className="clue-reveal" style={{ textAlign: 'center', fontSize: '18px' }}>
              <b>{String(clockHour).padStart(2, '0')}:{String(clockMin).padStart(2, '0')}</b>
            </div>
            <label className="range-control">
              <span>Turn Hour Hand ({clockHour})</span>
              <input type="range" min="1" max="12" value={clockHour} onChange={(e) => setClockHour(Number(e.target.value))} />
            </label>
            <label className="range-control">
              <span>Turn Minute Hand ({clockMin})</span>
              <input type="range" min="0" max="55" step="5" value={clockMin} onChange={(e) => setClockMin(Number(e.target.value))} />
            </label>
            {clockSolved ? (
              <div className="clue-reveal">Midnight bells chime! The Attic Padlock cover slides open!</div>
            ) : (
              <span className="mono-metric">Hint: Remember the time carved behind the foyer painting (11:45).</span>
            )}
          </div>

          {/* Wipe Frosted Mirror */}
          <div className="tactile-box">
            <strong>2. Frosted Corridor Mirror ({wipePercent}%)</strong>
            <div className="mirror-wrapper">
              <div className="mirror-underlay">
                <span>👁 1 2 2 5</span>
              </div>
              <canvas
                ref={mirrorCanvasRef}
                className="mirror-canvas"
                onPointerDown={wipeMirror}
                onPointerMove={(e) => {
                  if (e.buttons === 1 || e.pointerType === 'touch') wipeMirror(e);
                }}
              />
            </div>
          </div>

          {/* 4-Digit Brass Padlock */}
          <div className="tactile-box">
            <strong>3. Attic Stairwell Padlock</strong>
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
              disabled={!padlockSolved}
              onClick={() => {
                audioEngine.ensureContext();
                audioEngine.playHorrorCue('jumpscare');
                onComplete?.();
              }}
            >
              <span>Unbolt Attic Door →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
