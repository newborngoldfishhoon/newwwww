import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createDetailedSanta } from '../three/SantaModel';
import { createCozyRoomBackdrop } from '../three/CozyRoomBackdrop';
import { audioEngine } from '../utils/audioEngine';
import { speakAsSanta, stopSantaVoice } from '../utils/santaVoice';
import { updateResponsiveCamera } from '../three/responsiveCamera';

const INTRO_LINE = "Wait a minute... I almost forgot. There's one last gift.";

export const LETTER_PARAGRAPHS = [
  'Merry Christmas, Ashu! ❤️',
  "I don't know if I've ever properly thanked you for everything you've done for me, but today I really want to.",
  "Honestly, main aaj jis position par hoon, jo kuch bhi seekh paayi hoon, aur apne andar jo bhi changes laa paayi hoon, usmein aapka bahut bada contribution hai. You've taught me so much, helped me grow, and brought me to a stage where I can do things I probably never thought I could. Aapne mere liye jitna kiya hai, shayad main kabhi words mein explain bhi nahi kar paaungi.",
  "You've changed so many things in my life. You've given me countless reasons to be happy, supported me in ways I might not have appreciated enough, and made so many things better for me. And I genuinely want you to know that all of it means A LOT to me.",
  "I'm really sorry ki main abhi bhi unintentionally aapko hurt kar deti hoon. I never mean to do that, and I never want my actions to make you feel otherwise. Maybe I haven't been very good at expressing how much you mean to me, aur shayad isi wajah se aapko bahut kuch sehna bhi pada. But please know that I genuinely respect you, value you and care about you a lot.",
  "Aap mere liye bahut important ho, Ashu, and I don't think I've ever properly made you realise that. Main aapke liye hamesha achha hi chahti hoon. Aapki happiness, your dreams, your achievements everything matters to me. And all those plans we've made together, I still want to do them. I haven't stopped wanting those little things we once talked about.",
  "And there's something else I really wish for. I hope humara bond phir se pehle jaisa ho jaaye. Not forcefully, not because we have to, but naturally. I miss those random conversations, din se raat tk baatien stupid jokes, ek dusre ki khinchai, padhai-likhai, sharing random things and talking about absolutely nothing. I miss how we used to talk about everything without even thinking twice.",
  "I really hope ek din hum phir se waise hi baatein kar paayein. I know there's no possibility but , if things can become same again, but if there's a possibility, ...",
  "And one thing I want you to know is that I'll always wish the best for you. I know life changes, people change and things don't always go according to our plans.",
  "I don't want to force anything or expect anything from you. I just don't want the bond we've built and everything we've shared to become meaningless.",
  "Maybe I don't express things properly, maybe my actions don't always reflect what I feel, but you have genuinely made a difference in my life. And I'll always be grateful for that, Ashu.",
  "I hope this Christmas brings you happiness, peace, success and everything you've been wishing for.",
  "Thank you for being there, for believing in me, for teaching me so much and for bringing out a version of me that I'm proud of.",
  'Merry Christmas once again, Ashu. You mean a lot to me. Please take care of yourself. ❤️',
  "And Ashu, me aapke liye hamesha hu, chahe kuch bhi ho. Aap kabhi bhi mujhse kuch bhi share kr skte ho, literally anything. Me hamesha aapki baatein sunne, smjhne or support krne ke liye hu. Aapke achhe bure har time me aapke sath rehna chahti hu. Maybe me hr problem solve na kr pau but I'll always try to make things better for you. Bs kbhi ye mt sochna ki aap akele ho",
  'ik kafi bar glt smjha h sorry i really love u take care<3',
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
    updateResponsiveCamera(camera, container, 42, 72);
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
      updateResponsiveCamera(camera, container, 42, 72);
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
                    ref={(el) => {
                      if (el && activePara === idx) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }
                    }}
                    className={`letter-para ${idx === 0 || idx === LETTER_PARAGRAPHS.length - 1 ? 'salutation' : ''} ${activePara === idx ? 'is-speaking' : ''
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
