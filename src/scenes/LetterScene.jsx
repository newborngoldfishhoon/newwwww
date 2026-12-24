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
  // intro (Santa speaks first) -> pulling (Santa searches bag & takes envelope out) -> envelope -> breaking -> unfolded
  const [stage, setStage] = useState(letterState?.opened ? 'unfolded' : 'intro');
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
    santa.group.position.set(-0.35, 0, -0.45);
    santa.group.rotation.y = 0.28;
    scene.add(santa.group);

    // 3D vintage cream-and-gold envelope with red wax seal that Santa pulls from his bag
    const env3D = new THREE.Group();
    const envPaper = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.52, 0.04),
      new THREE.MeshStandardMaterial({ color: '#f3e5c6', roughness: 0.6 })
    );
    const envSeal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: '#a81826', roughness: 0.35 })
    );
    envSeal.rotation.x = Math.PI / 2;
    envSeal.position.z = 0.015;
    env3D.add(envPaper, envSeal);
    env3D.visible = false;
    scene.add(env3D);

    const bagGlow = new THREE.PointLight('#ffd47e', 0, 5);
    bagGlow.position.set(-1.95, 1.4, 0.0);
    scene.add(bagGlow);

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
    let pullClock = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      room.update(elapsed);

      if (stageRef.current === 'intro') {
        santa.group.position.x += (-0.35 - santa.group.position.x) * 0.05;
        env3D.visible = false;
        bagGlow.intensity = 0;
        santa.update(elapsed, { speaking: speakingRef.current });
      } else if (stageRef.current === 'pulling') {
        santa.group.position.x += (-1.25 - santa.group.position.x) * 0.06;
        pullClock += dt;
        if (pullClock < 1.35) {
          env3D.visible = false;
          bagGlow.intensity = 3.5 + Math.sin(elapsed * 7) * 1.2;
          santa.update(elapsed, { searching: 1, speaking: false });
        } else {
          const pullT = Math.min((pullClock - 1.35) / 1.15, 1);
          const pullEase = 1 - Math.pow(1 - pullT, 3);
          bagGlow.intensity = (1 - pullEase) * 3.5;
          env3D.visible = true;
          const arcY = Math.sin(pullT * Math.PI) * 0.55;
          env3D.position.set(
            THREE.MathUtils.lerp(-1.95, 0.2, pullEase),
            THREE.MathUtils.lerp(1.2, 1.55, pullEase) + arcY,
            THREE.MathUtils.lerp(-0.15, 1.1, pullEase)
          );
          env3D.scale.setScalar(0.55 + pullEase * 0.7);
          env3D.rotation.y = (1 - pullEase) * -0.5;
          santa.update(elapsed, { pulling: pullEase, speaking: false });
          if (pullT >= 1 && stageRef.current === 'pulling') {
            setStage('envelope');
          }
        }
      } else {
        santa.group.position.x += (-1.55 - santa.group.position.x) * 0.06;
        env3D.visible = false;
        bagGlow.intensity = 0;
        santa.update(elapsed, { speaking: speakingRef.current });
      }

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

  // Beat 1: Santa speaks first ("Wait a minute... I almost forgot. There's one last gift."),
  // then Beat 2: he reaches into his red bag and takes out the envelope.
  useEffect(() => {
    if (stage !== 'intro') return undefined;
    let moved = false;
    const proceedToPull = () => {
      if (moved) return;
      moved = true;
      setSpeaking(false);
      setStage('pulling');
    };
    const fallbackTimer = window.setTimeout(proceedToPull, muted ? 1600 : 7500);
    const t = window.setTimeout(() => {
      speakAsSanta(INTRO_LINE, {
        muted,
        excited: true,
        onStart: () => setSpeaking(true),
        onEnd: () => {
          window.clearTimeout(fallbackTimer);
          proceedToPull();
        },
        onError: () => {
          window.clearTimeout(fallbackTimer);
          proceedToPull();
        },
      });
    }, 350);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(fallbackTimer);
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

  const breakTimerRef = useRef(null);
  const autoOpenRef = useRef(null);

  const handleBreakSeal = () => {
    if (stageRef.current !== 'envelope') return;
    window.clearTimeout(autoOpenRef.current);
    audioEngine.ensureContext();
    audioEngine.playWaxBreak();
    stopSantaVoice();
    setStage('breaking');
    breakTimerRef.current = window.setTimeout(() => {
      setStage('unfolded');
      setRevealedCount(1);
      setActivePara(0);
      startNarration(false);
    }, 1250);
  };

  // Automatically break the wax seal & open the envelope after Santa brings it out
  useEffect(() => {
    if (stage !== 'envelope') return undefined;
    autoOpenRef.current = window.setTimeout(() => {
      handleBreakSeal();
    }, 900);
    return () => {
      window.clearTimeout(autoOpenRef.current);
    };
  }, [stage]);

  useEffect(() => {
    return () => {
      window.clearTimeout(autoOpenRef.current);
      window.clearTimeout(breakTimerRef.current);
    };
  }, []);

  const handleRevealAll = () => {
    setRevealedAll(true);
    setRevealedCount(LETTER_PARAGRAPHS.length);
  };

  return (
    <section className="scene-shell letter-scene-shell">
      <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
      <div className="cinematic-vignette soft" aria-hidden="true" />

      {stage === 'intro' || stage === 'pulling' ? (
        <div className="santa-dialogue-dock">
          <div style={{ textAlign: 'center' }}>
            <p className="santa-last-quote">“{INTRO_LINE}”</p>
          </div>
        </div>
      ) : stage !== 'unfolded' ? (
        <div className="envelope-stage">
          <div
            className={`vintage-envelope ${stage === 'breaking' ? 'is-breaking' : ''}`}
            onClick={handleBreakSeal}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleBreakSeal();
            }}
            aria-label="Opening your personal letter"
          >
            <div className="envelope-flap-top" />
            <div className="envelope-gold-border" />
            <div className="red-wax-seal">
              <span className="seal-half left">♥</span>
              <span className="seal-half right">♥</span>
            </div>
          </div>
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
