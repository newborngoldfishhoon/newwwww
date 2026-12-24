import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../../utils/audioEngine';

export default function ChaseSequence({ onEscaped, onCaught }) {
  const [distance, setDistance] = useState(0); // 0 -> 100 (escape at 100)
  const [wraithGap, setWraithGap] = useState(14); // meters behind player; 0 = caught
  const [lane, setLane] = useState(1); // 0=Left, 1=Center, 2=Right
  const [obstacleLane, setObstacleLane] = useState(null); // null or 0/1/2
  const [wraithHunting, setWraithHunting] = useState(false); // when true, must HOLD HIDE
  const [hiding, setHiding] = useState(false);
  const [boltProgress, setBoltProgress] = useState(0); // 0 -> 100 swipe deadbolt at end
  const [alertText, setAlertText] = useState('RUN! Swipe or tap Sprint—watch for fallen debris and hide when the Wraith sweeps!');

  const stateRef = useRef({
    distance: 0,
    wraithGap: 14,
    lane: 1,
    obstacleLane: null,
    wraithHunting: false,
    hiding: false,
    finished: false,
  });
  stateRef.current.lane = lane;
  stateRef.current.hiding = hiding;

  const swipeStartRef = useRef(null);

  useEffect(() => {
    let lastTick = performance.now();
    let huntTimer = 4.2;
    let huntDuration = 0;
    let obstacleTimer = 2.4;
    let beatTimer = 0;

    const timer = window.setInterval(() => {
      if (stateRef.current.finished) return;
      const now = performance.now();
      const dt = Math.min((now - lastTick) / 1000, 0.2);
      lastTick = now;

      const s = stateRef.current;

      // Heartbeat pulse
      beatTimer += dt;
      if (beatTimer > (s.wraithGap < 6 || s.wraithHunting ? 0.48 : 0.85)) {
        beatTimer = 0;
        audioEngine.playHorrorCue('heartbeat');
      }

      if (s.distance >= 100) return;

      // Wraith Crimson Scan / Hide Event
      if (!s.wraithHunting) {
        huntTimer -= dt;
        if (huntTimer <= 0 && s.distance > 18 && s.distance < 90) {
          s.wraithHunting = true;
          setWraithHunting(true);
          huntDuration = 2.7;
          audioEngine.playHorrorCue('jumpscare');
          setAlertText('THE WRAITH IS SCANNING THE HALL! HOLD "HIDE IN WARDROBE" NOW!');
        }
      } else {
        huntDuration -= dt;
        if (!s.hiding) {
          s.wraithGap = Math.max(0, s.wraithGap - dt * 5.2);
          setWraithGap(Number(s.wraithGap.toFixed(1)));
        }
        if (huntDuration <= 0) {
          s.wraithHunting = false;
          setWraithHunting(false);
          huntTimer = 5.5;
          setAlertText('It passed! Keep sprinting toward the Attic Sanctuary Door!');
        }
      }

      // Debris lane obstacles
      obstacleTimer -= dt;
      if (obstacleTimer <= 0 && !s.wraithHunting) {
        const obs = Math.floor(Math.random() * 3);
        s.obstacleLane = obs;
        setObstacleLane(obs);
        obstacleTimer = 3.2;
        window.setTimeout(() => {
          if (stateRef.current.finished) return;
          if (stateRef.current.obstacleLane === stateRef.current.lane && !stateRef.current.hiding) {
            audioEngine.playHorrorCue('slam');
            stateRef.current.wraithGap = Math.max(0, stateRef.current.wraithGap - 3.6);
            setWraithGap(Number(stateRef.current.wraithGap.toFixed(1)));
            setAlertText('You tripped on fallen timber! Dodge Left/Right!');
          }
          stateRef.current.obstacleLane = null;
          setObstacleLane(null);
        }, 1250);
      }

      // Wraith steadily creeps closer if player pauses
      if (!s.hiding && !s.wraithHunting) {
        s.wraithGap = Math.max(0, s.wraithGap - dt * 1.45);
        setWraithGap(Number(s.wraithGap.toFixed(1)));
      }

      if (s.wraithGap <= 0 && !s.finished) {
        s.finished = true;
        audioEngine.playHorrorCue('jumpscare');
        onCaught?.();
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [onCaught]);

  const sprintStep = () => {
    const s = stateRef.current;
    if (s.finished || s.distance >= 100) return;
    audioEngine.ensureContext();
    if (s.wraithHunting) {
      // Moving during scan draws Wraith closer!
      audioEngine.playHorrorCue('sting');
      s.wraithGap = Math.max(0, s.wraithGap - 2.5);
      setWraithGap(Number(s.wraithGap.toFixed(1)));
      return;
    }
    audioEngine.playHorrorCue('creak');
    s.distance = Math.min(100, s.distance + 7.5);
    s.wraithGap = Math.min(16, s.wraithGap + 0.55);
    setDistance(s.distance);
    setWraithGap(Number(s.wraithGap.toFixed(1)));
    if (s.distance >= 100) {
      setAlertText('YOU REACHED THE ATTIC DOOR! Slide the Iron Deadbolt shut to lock it out!');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') setLane((l) => Math.max(0, l - 1));
      if (e.key === 'ArrowRight' || e.key === 'd') setLane((l) => Math.min(2, l + 1));
      if (e.key === 'ArrowUp' || e.key === 'w' || e.code === 'Space') {
        e.preventDefault();
        sprintStep();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleTouchAreaDown = (e) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleTouchAreaUp = (e) => {
    if (!swipeStartRef.current) return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
      setLane((l) => (dx > 0 ? Math.min(2, l + 1) : Math.max(0, l - 1)));
    } else {
      sprintStep();
    }
  };

  return (
    <div
      className={`chase-arena ${wraithHunting ? 'crimson-alert' : ''} ${hiding ? 'is-hiding' : ''}`}
      onPointerDown={handleTouchAreaDown}
      onPointerUp={handleTouchAreaUp}
    >
      <div className="panel-row-between">
        <strong className="panel-status">Escape Progress: {Math.round(distance)}%</strong>
        <span className="mono-metric" style={{ color: wraithGap < 5 ? '#ff7b89' : '#fbbf24' }}>
          Wraith Behind You: {wraithGap.toFixed(1)}m
        </span>
      </div>

      <div className="chase-track">
        {[0, 1, 2].map((lIdx) => (
          <div key={lIdx} className={`chase-lane ${lane === lIdx ? 'player-here' : ''}`}>
            {obstacleLane === lIdx && <div className="debris-block">⚠ Timber</div>}
            {lane === lIdx && <div className="player-marker">{hiding ? '🫣 Hiding' : '🔦 You'}</div>}
          </div>
        ))}
      </div>

      <p className="horror-whisper">{alertText}</p>

      {distance < 100 ? (
        <div className="chase-controls" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <div className="dpad-row">
            <button type="button" className="chip-btn" onClick={() => setLane((l) => Math.max(0, l - 1))}>
              ← Dodge Left
            </button>
            <button type="button" className="gold-primary-btn" onClick={sprintStep}>
              <span>RUN! (Tap / Swipe Up)</span>
            </button>
            <button type="button" className="chip-btn" onClick={() => setLane((l) => Math.min(2, l + 1))}>
              Dodge Right →
            </button>
          </div>
          <button
            type="button"
            className={`status-toggle-btn ${hiding ? 'on' : ''}`}
            onPointerDown={() => setHiding(true)}
            onPointerUp={() => setHiding(false)}
            onPointerLeave={() => setHiding(false)}
          >
            {hiding ? 'HOLDING BREATH IN WARDROBE…' : 'HOLD TO HIDE IN WARDROBE'}
          </button>
        </div>
      ) : (
        <div className="deadbolt-box" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <label className="range-control">
            <span>Slide Heavy Deadbolt Shut ({boltProgress}%)</span>
            <input
              type="range"
              min="0"
              max="100"
              value={boltProgress}
              onChange={(e) => {
                const v = Number(e.target.value);
                setBoltProgress(v);
                if (v >= 95 && !stateRef.current.finished) {
                  stateRef.current.finished = true;
                  audioEngine.playHorrorCue('unlock');
                  onEscaped?.();
                }
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}
