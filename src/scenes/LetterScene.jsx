import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createDetailedSanta } from '../three/SantaModel';
import { createCozyRoomBackdrop } from '../three/CozyRoomBackdrop';
import { audioEngine } from '../utils/audioEngine';
import { speakAsSanta, stopSantaVoice } from '../utils/santaVoice';

const INTRO_LINE = "Wait a minute... I almost forgot. There's one last gift.";

export const LETTER_PARAGRAPHS = [
  'Merry Christmas! ❤️',
  "I don't know if I have ever properly thanked you for everything you've done for me.",
  'You were there for me in ways I might not have appreciated enough at the time. Your care, your efforts, your kindness and all those little things meant more than words could ever explain.',
  "I know things didn't turn out the way they should have. And somewhere along the way, I ended up hurting someone who never deserved that.",
  'If I could change one thing, it would be the moments when my actions caused you pain.',
  "I cannot undo the past, and I don't expect anything from you. I just want you to know that I genuinely appreciate everything you once did for me.",
  'No matter how things are today, I hope life treats you kindly.',
  'I hope you find happiness in little things, peace in difficult moments and countless reasons to smile.',
  'You deserve all the beautiful things this world has to offer.',
  'And tonight, on Christmas, I simply wanted to send you a little reminder that your kindness has never been meaningless.',
  'Merry Christmas. Take care of yourself. ❤️',
];

export default function LetterScene({
  muted,
  letterState,
  onUpdateLetter,
  onFinishLetter,
}) {
  const mountRef = useRef(null);
  const [stage, setStage] = useState(letterState?.opened ? 'unfolded' : 'envelope'); // envelope | breaking | unfolded
  const [revealedCount, setRevealedCount] = useState(
    letterState?.revealedAll ? LETTER_PARAGRAPHS.length : letterState?.opened ? LETTER_PARAGRAPHS.length : 0
  );
  const [activePara, setActivePara] = useState(-1);
  const [revealedAll, setRevealedAll] = useState(Boolean(letterState?.revealedAll));
  const [speaking, setSpeaking] = useState(false);

  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const onUpdateLetterRef = useRef(onUpdateLetter);
  onUpdateLetterRef.current = onUpdateLetter;

  useEffect(() => {
    onUpdateLetterRef.current?.({
      opened: stage === 'unfolded',
      revealedAll,
    });
  }, [stage, revealedAll]);

  // Warm 3D Santa & Floating Golden Particles Background
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#21130f');
    scene.fog = new THREE.FogExp2('#21130f', 0.028);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 60);
    camera.position.set(0, 1.85, 5.4);
    camera.lookAt(0, 1.5, -0.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    container.appendChild(renderer.domElement);

    const room = createCozyRoomBackdrop(scene, { fireplaceX: -2.6, treeX: 2.9 });

    const santa = createDetailedSanta();
    santa.group.position.set(-1.55, 0, -0.65);
    santa.group.rotation.y = 0.45;
    scene.add(santa.group);

    // Floating warm golden dust particles
    const count = 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9;
      pos[i * 3 + 1] = Math.random() * 5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#ffdf9a',
      size: 0.06,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      room.update(elapsed);
      santa.update(elapsed, {
        speaking: speakingRef.current,
        searching: stageRef.current === 'envelope' ? 0.35 : 0,
      });

      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        arr[i * 3 + 1] += dt * 0.18;
        arr[i * 3] += Math.sin(elapsed + i) * dt * 0.08;
        if (arr[i * 3 + 1] > 5) arr[i * 3 + 1] = 0;
      }
      pGeo.attributes.position.needsUpdate = true;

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
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Santa's intro line when arriving at the envelope
  useEffect(() => {
    if (stage !== 'envelope') return undefined;
    const t = window.setTimeout(() => {
      speakAsSanta(INTRO_LINE, {
        muted,
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      });
    }, 350);
    return () => {
      window.clearTimeout(t);
      stopSantaVoice();
    };
  }, [stage, muted]);

  // Fallback progressive text reveal when muted or speech unavailable
  useEffect(() => {
    if (stage !== 'unfolded' || revealedAll) return undefined;
    if (!muted && 'speechSynthesis' in window) return undefined;
    const timer = window.setInterval(() => {
      setRevealedCount((c) => {
        if (c >= LETTER_PARAGRAPHS.length) {
          setRevealedAll(true);
          window.clearInterval(timer);
          return c;
        }
        setActivePara(c);
        return c + 1;
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [stage, revealedAll, muted]);

  const startNarration = (revealInstantly = false) => {
    const fullText = LETTER_PARAGRAPHS.join('\n\n');
    speakAsSanta(fullText, {
      muted,
      rate: 0.85,
      pitch: 0.94,
      onStart: () => setSpeaking(true),
      onParagraph: (pIdx) => {
        setActivePara(pIdx);
        if (!revealInstantly) {
          setRevealedCount((prev) => Math.max(prev, pIdx + 1));
        }
      },
      onEnd: () => {
        setSpeaking(false);
        setActivePara(-1);
        setRevealedCount(LETTER_PARAGRAPHS.length);
        setRevealedAll(true);
      },
      onError: () => {
        setSpeaking(false);
        setRevealedCount(LETTER_PARAGRAPHS.length);
        setRevealedAll(true);
      },
    });
  };

  const handleBreakSeal = () => {
    if (stage !== 'envelope') return;
    audioEngine.ensureContext();
    audioEngine.playWaxBreak();
    stopSantaVoice();
    setStage('breaking');
    window.setTimeout(() => {
      setStage('unfolded');
      setRevealedCount(1);
      setActivePara(0);
      startNarration(false);
    }, 1250);
  };

  const handleRevealAll = () => {
    setRevealedAll(true);
    setRevealedCount(LETTER_PARAGRAPHS.length);
  };

  return (
    <section className="scene-shell letter-scene-shell">
      <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
      <div className="cinematic-vignette soft" aria-hidden="true" />

      {stage !== 'unfolded' ? (
        <div className="envelope-stage">
          <p className="santa-last-quote">“{INTRO_LINE}”</p>
          <div
            className={`vintage-envelope ${stage === 'breaking' ? 'is-breaking' : ''}`}
            onClick={handleBreakSeal}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleBreakSeal();
            }}
            aria-label="Break the red wax seal to open your personal letter"
          >
            <div className="envelope-flap-top" />
            <div className="envelope-gold-border" />
            <div className="envelope-address">
              <span>To Someone Unforgettable</span>
              <small>Christmas Eve · Midnight</small>
            </div>
            <div className="red-wax-seal">
              <span className="seal-half left">♥</span>
              <span className="seal-half right">♥</span>
            </div>
          </div>
          <button type="button" className="gold-primary-btn" onClick={handleBreakSeal}>
            <span>Break Wax Seal &amp; Read Letter</span>
            <span aria-hidden="true">✦</span>
          </button>
        </div>
      ) : (
        <div className="parchment-stage">
          <article className="parchment-letter">
            <div className="parchment-gold-frame" />
            <div className="parchment-scroll">
              {LETTER_PARAGRAPHS.slice(0, revealedAll ? LETTER_PARAGRAPHS.length : Math.max(1, revealedCount)).map(
                (para, idx) => (
                  <p
                    key={idx}
                    className={`letter-para ${idx === 0 || idx === LETTER_PARAGRAPHS.length - 1 ? 'salutation' : ''} ${
                      activePara === idx ? 'is-speaking' : ''
                    }`}
                  >
                    {para}
                  </p>
                )
              )}
            </div>

            <div className="letter-toolbar">
              {!revealedAll && (
                <button type="button" className="ghost-pill-btn" onClick={handleRevealAll}>
                  Reveal Entire Letter
                </button>
              )}
              <button type="button" className="ghost-pill-btn" onClick={() => startNarration(true)}>
                {speaking ? 'Reading Aloud…' : 'Listen to Santa Read'}
              </button>
              <button type="button" className="gold-primary-btn" onClick={onFinishLetter}>
                <span>Step Outside Under the Stars</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
