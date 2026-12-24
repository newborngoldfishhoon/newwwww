import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createSnowyNightWorld } from '../three/WinterEnvironment';
import { audioEngine } from '../utils/audioEngine';

const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

export default function OpeningScene({ muted, hasStarted, onBeginExperience, onComplete }) {
  const mountRef = useRef(null);
  const [phase, setPhase] = useState(hasStarted ? 'done' : 'ticking'); // ticking | chiming | done
  const [seconds, setSeconds] = useState(hasStarted ? 60 : 0);
  const [chimeCount, setChimeCount] = useState(hasStarted ? 12 : 0);
  const [transitioning, setTransitioning] = useState(false);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Unlock Web Audio cleanly on first user interaction anywhere on the page
  useEffect(() => {
    const unlock = () => {
      audioEngine.ensureContext();
      audioEngine.setMuted(mutedRef.current);
      onBeginExperience?.();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [onBeginExperience]);

  // 3D Snowy Mountain Landscape WebGL Canvas
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#09172b', 0.011);

    const camera = new THREE.PerspectiveCamera(48, container.clientWidth / container.clientHeight, 0.1, 300);
    camera.position.set(0, 3.2, 16);
    camera.lookAt(0, 3.6, -32);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const world = createSnowyNightWorld(scene, { starCount: 1000, snowCount: 1200, treeCount: 44 });

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      world.update(elapsed, dt);

      // Gentle cinematic camera breathing & push-in during midnight chimes
      const pushZ = phaseRef.current === 'chiming' || phaseRef.current === 'done' ? -2.2 : 0;
      camera.position.x = Math.sin(elapsed * 0.16) * 0.9;
      camera.position.y = 3.2 + Math.sin(elapsed * 0.25) * 0.22;
      camera.position.z += (16 + pushZ - camera.position.z) * 0.03;
      camera.lookAt(0, 3.8, -32);

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Clock 11:59 PM -> 12:00 AM animation (10 seconds smooth sweep with mechanical ticks)
  useEffect(() => {
    if (phase !== 'ticking') return undefined;
    const duration = 10000;
    const start = performance.now();
    let lastTickSec = -1;
    let raf = 0;

    const step = (now) => {
      const elapsed = Math.min(now - start, duration);
      const sec = (elapsed / duration) * 60;
      setSeconds(sec);

      const wholeSec = Math.floor(sec);
      if (wholeSec !== lastTickSec && wholeSec < 60) {
        lastTickSec = wholeSec;
        audioEngine.playTick(wholeSec % 2 === 1);
      }

      if (elapsed >= duration) {
        setSeconds(60);
        setPhase('chiming');
      } else {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  // 12 Magical Chimes at 12:00 AM
  useEffect(() => {
    if (phase !== 'chiming') return undefined;
    let count = 0;
    setChimeCount(0);

    const ringNext = () => {
      count += 1;
      setChimeCount(count);
      audioEngine.playChime(count);
      if (count >= 12) {
        window.clearInterval(timer);
        setPhase('done');
        window.setTimeout(() => {
          setTransitioning(true);
          window.setTimeout(() => onCompleteRef.current?.(), 950);
        }, 1250);
      }
    };

    ringNext();
    const timer = window.setInterval(ringNext, 760);
    return () => window.clearInterval(timer);
  }, [phase]);

  const handleBegin = () => {
    audioEngine.ensureContext();
    audioEngine.setMuted(mutedRef.current);
    onBeginExperience?.();
    setSeconds(0);
    setChimeCount(0);
    setPhase('ticking');
  };

  const handleFastForward = () => {
    audioEngine.ensureContext();
    if (phase === 'ticking') {
      setSeconds(60);
      setPhase('chiming');
    } else {
      setTransitioning(true);
      window.setTimeout(() => onCompleteRef.current?.(), 500);
    }
  };

  const isMidnight = seconds >= 60;
  const secondAngle = seconds * 6;
  const minuteAngle = isMidnight ? 0 : 354 + seconds * 0.1;
  const hourAngle = isMidnight ? 0 : 359.5 + seconds * (0.5 / 60);
  const clockText = isMidnight ? '12:00' : '11:59';
  const secText = isMidnight ? '00' : String(Math.floor(seconds) % 60).padStart(2, '0');

  return (
    <section className={`scene-shell opening-scene ${transitioning ? 'scene-fade-out' : ''}`}>
      <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
      <div className="cinematic-vignette" aria-hidden="true" />

      <div className="opening-foreground">
        {/* Ornate Antique Golden Clock */}
        <div className={`antique-clock ${phase === 'chiming' ? 'is-chiming' : ''} ${isMidnight ? 'is-midnight' : ''}`}>
          <div className="clock-halo" />
          <div className="clock-crown">
            <span className="crown-ring" />
            <span className="crown-stem" />
          </div>
          <div className="clock-bezel">
            <div className="clock-dial">
              <div className="clock-filigree" />
              {ROMAN.map((num, idx) => (
                <span
                  key={num}
                  className="clock-roman"
                  style={{ '--angle': `${idx * 30}deg` }}
                >
                  <b>{num}</b>
                </span>
              ))}
              {Array.from({ length: 60 }, (_, idx) => (
                <i
                  key={idx}
                  className={`clock-tick ${idx % 5 === 0 ? 'major' : ''}`}
                  style={{ '--angle': `${idx * 6}deg` }}
                />
              ))}
              <div className="clock-hand hour" style={{ transform: `translateX(-50%) rotate(${hourAngle}deg)` }} />
              <div className="clock-hand minute" style={{ transform: `translateX(-50%) rotate(${minuteAngle}deg)` }} />
              <div className="clock-hand second" style={{ transform: `translateX(-50%) rotate(${secondAngle}deg)` }} />
              <div className="clock-center-cap" />
              <div className="clock-readout">
                {clockText}:{secText} <small>{isMidnight ? 'AM' : 'PM'}</small>
              </div>
            </div>
          </div>
        </div>

        {(phase === 'chiming' || phase === 'done') && (
          <div className="chime-overlay" aria-live="polite">
            <div className="chime-dots">
              {Array.from({ length: 12 }, (_, idx) => (
                <span key={idx} className={idx < chimeCount ? 'lit' : ''} />
              ))}
            </div>
            {chimeCount < 12 && (
              <p className="chime-label">Midnight Chime {chimeCount} of 12</p>
            )}
          </div>
        )}
      </div>

      {/* Subtle corner controls (no centered text/buttons blocking the landscape & clock) */}
      <div className="corner-controls">
        {phase === 'done' && (
          <button type="button" className="nav-ctrl-btn" onClick={handleBegin}>
            Replay
          </button>
        )}
        <button type="button" className="nav-ctrl-btn next" onClick={handleFastForward}>
          <span>Continue</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
