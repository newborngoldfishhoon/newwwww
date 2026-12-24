import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../utils/audioEngine';

const INKS = [
  { name: 'Midnight', color: '#1b2b44' },
  { name: 'Sepia', color: '#4d321c' },
  { name: 'Crimson', color: '#781d29' },
  { name: 'Pine', color: '#1c4432' },
];

export default function DiaryGift({ state, onChange }) {
  const textareaRef = useRef(null);
  const [isOpen, setIsOpen] = useState(state?.isOpen ?? true);
  const [pageIdx, setPageIdx] = useState(state?.pageIdx ?? 0);
  const [pages, setPages] = useState(() => state?.pages || ['', '', '', '']);
  const [ink, setInk] = useState(state?.ink || INKS[0].color);
  const [penActive, setPenActive] = useState(false);
  const [turning, setTurning] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ isOpen, pageIdx, pages, ink });
  }, [isOpen, pageIdx, pages, ink]);

  const turnPage = (dir) => {
    const next = pageIdx + dir;
    if (next < 0 || next >= pages.length) return;
    audioEngine.ensureContext();
    audioEngine.playTone(420, 0.14, 0.03, 'sine');
    setTurning(true);
    window.setTimeout(() => {
      setPageIdx(next);
      setTurning(false);
    }, 240);
  };

  const pickUpPen = () => {
    audioEngine.ensureContext();
    audioEngine.playTone(620, 0.12, 0.03, 'triangle');
    if (!isOpen) setIsOpen(true);
    setPenActive(true);
    window.setTimeout(() => textareaRef.current?.focus(), 180);
  };

  const updateCurrentPage = (val) => {
    setPages((prev) => prev.map((p, i) => (i === pageIdx ? val : p)));
  };

  return (
    <div className="diary-studio-layout">
      <div className={`diary-book ${isOpen ? 'open' : 'closed'}`}>
        {!isOpen ? (
          <button type="button" className="diary-leather-cover" onClick={() => setIsOpen(true)}>
            <span className="diary-gold-crest">✦</span>
            <strong>Personal Diary</strong>
            <small>Tap to unfasten brass clasp</small>
          </button>
        ) : (
          <div className={`diary-spread ${turning ? 'turning' : ''}`}>
            <div className="diary-page left-page">
              <div className="diary-date">December 25 · Midnight</div>
              <p className="diary-epigraph">
                “A quiet place for thoughts worth keeping long after the snow melts.”
              </p>
              <div className="diary-ink-bar">
                <span>Ink:</span>
                {INKS.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`swatch-dot small ${ink === item.color ? 'active' : ''}`}
                    style={{ background: item.color }}
                    aria-label={item.name}
                    onClick={() => setInk(item.color)}
                  />
                ))}
              </div>
              <button
                type="button"
                className={`fountain-pen-btn ${penActive ? 'writing' : ''}`}
                onClick={pickUpPen}
                title="Click fountain pen to write"
              >
                <span className="pen-nib">✒</span>
                <span>{penActive ? 'Pen ready — write on page' : 'Pick up Fountain Pen'}</span>
              </button>
            </div>

            <div className="diary-page right-page">
              <div className="panel-row-between">
                <span className="diary-page-num">Page {pageIdx + 1} of {pages.length}</span>
                <button type="button" className="chip-btn" onClick={() => setIsOpen(false)}>Close Clasp</button>
              </div>
              <textarea
                ref={textareaRef}
                className="diary-ruled-input"
                style={{ color: ink }}
                value={pages[pageIdx]}
                onFocus={() => setPenActive(true)}
                onChange={(e) => updateCurrentPage(e.target.value)}
                placeholder="Begin writing with your fountain pen…"
              />
              <div className="panel-row-between">
                <button type="button" className="chip-btn" onClick={() => turnPage(-1)} disabled={pageIdx === 0}>
                  ← Previous Page
                </button>
                <button type="button" className="chip-btn" onClick={() => turnPage(1)} disabled={pageIdx === pages.length - 1}>
                  Next Page →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
