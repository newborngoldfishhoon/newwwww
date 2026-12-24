import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createDetailedSanta } from '../three/SantaModel';
import { createCozyRoomBackdrop } from '../three/CozyRoomBackdrop';
import { createWrappedGiftBox } from '../three/GiftBox3D';
import { updateResponsiveCamera } from '../three/responsiveCamera';
import { createGift3DObject } from '../three/GiftObjects3D';
import { getVelvetTexture } from '../utils/proceduralTextures';
import { audioEngine } from '../utils/audioEngine';
import { speakAsSanta, stopSantaVoice } from '../utils/santaVoice';

import ElectronicsGift from '../components/gifts/ElectronicsGift';
import ChessGift from '../components/gifts/ChessGift';
import ArtGift from '../components/gifts/ArtGift';
import MusicStudioGift from '../components/gifts/MusicStudioGift';
import FinanceGift from '../components/gifts/FinanceGift';
import RubiksCubeGift from '../components/gifts/RubiksCubeGift';
import HorrorGift from '../components/gifts/HorrorGift';
import DiaryGift from '../components/gifts/DiaryGift';

const SEARCH_LINES = [
  'Now let me look inside my bag… aha, here is something brilliant for an inventor!',
  'Ooh, let us see what else is tucked in here… ah! A classic game of strategy!',
  'Wait just a second… oh yes! Something colourful for your imagination!',
  'Let me rummage around right here… oh ho! A whole studio of melodies!',
  'Hmm, deep down in the corner… yes! Something sharp for markets and numbers!',
  'Aha! I felt a little click in my bag—a puzzle waiting for your hands!',
  'Ooh, what is this glowing lantern? A tiny midnight mystery just for you!',
  'And here in the velvet pocket… a quiet diary and pen for your own thoughts!',
];

const REVEAL_LINES = [
  'Ta-da! Your very own electronics engineering workbench!',
  'Behold! A hand-finished wooden chess set—your move!',
  'Here we go! Brushes, colours, and a blank sketchbook!',
  'Listen to this—your very own interactive music studio!',
  'There it is! Your trading desk, charts, and calculator!',
  'Look at those colours! Turn it, scramble it, or watch it solve!',
  'Keep your lantern close and explore the quiet manor!',
  'A leather diary and fountain pen, waiting for your words!',
];

export default function GiftStageScene({
  gift,
  giftIndex,
  totalGifts,
  isOpened,
  muted,
  onMarkOpened,
  appState,
  updateAppState,
}) {
  const mountRef = useRef(null);
  // phase: 'searching' | 'wrapped' | 'opening' | 'revealed' | 'interactive' | 'opened3d'
  const [phase, setPhase] = useState(isOpened ? 'interactive' : 'searching');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const openTimerA = useRef(null);
  const openTimerB = useRef(null);

  // Only reset phase when switching to a DIFFERENT gift (not when isOpened flips during unwrapping!)
  const prevGiftIdRef = useRef(gift.id);
  useEffect(() => {
    if (prevGiftIdRef.current !== gift.id) {
      prevGiftIdRef.current = gift.id;
      window.clearTimeout(openTimerA.current);
      window.clearTimeout(openTimerB.current);
      setPhase(isOpened ? 'interactive' : 'searching');
    }
  }, [gift.id, isOpened]);

  useEffect(() => {
    return () => {
      window.clearTimeout(openTimerA.current);
      window.clearTimeout(openTimerB.current);
      stopSantaVoice();
    };
  }, [gift.id]);

  // Santa cheerfully introduces his search when a new unopened gift starts
  useEffect(() => {
    if (phase !== 'searching') return undefined;
    const t = window.setTimeout(() => {
      speakAsSanta(SEARCH_LINES[giftIndex] || 'Let me see what I have in my bag for you!', {
        muted: mutedRef.current,
        excited: true,
      });
    }, 350);
    return () => window.clearTimeout(t);
  }, [phase, giftIndex]);

  const show3DStage = phase !== 'interactive';

  // 3D Stage: Cozy Fireplace Room + Santa searching red bag + Gift Box Reveal
  useEffect(() => {
    if (!show3DStage) return undefined;
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#21130f');
    scene.fog = new THREE.FogExp2('#21130f', 0.026);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 80);
    updateResponsiveCamera(camera, container, 42, 72);
    camera.position.set(0.3, 2.35, 5.85);
    camera.lookAt(0, 1.35, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    container.appendChild(renderer.domElement);

    // Cozy fireplace, flickering flames & decorated tree behind Santa
    const room = createCozyRoomBackdrop(scene, { fireplaceX: -2.65, treeX: 2.95 });

    // Velvet gift pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.56, 0.75, 32),
      new THREE.MeshStandardMaterial({ map: getVelvetTexture('#6e1520'), roughness: 0.72 })
    );
    pedestal.position.set(0.65, 0.375, 0.85);
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    // Santa beside his red bag on the left
    const santa = createDetailedSanta();
    santa.group.position.set(-1.3, 0, -0.2);
    santa.group.rotation.y = 0.42;
    scene.add(santa.group);

    // Warm golden glow inside Santa's red bag during searching
    const bagGlow = new THREE.PointLight('#ffd47e', 0, 5);
    bagGlow.position.set(-2.05, 1.45, 0.2);
    scene.add(bagGlow);

    // Wrapped 3D gift box
    const giftBox = createWrappedGiftBox(gift.palette);
    giftBox.group.position.set(0.65, 0.75, 0.85);
    giftBox.group.scale.setScalar(0.88);
    scene.add(giftBox.group);

    // Detailed 3D Object inside box
    const object3D = createGift3DObject(gift.id);
    object3D.position.set(0.65, 1.0, 0.85);
    object3D.scale.setScalar(0.01);
    object3D.visible = false;
    scene.add(object3D);

    // If entering opened3d (re-inspecting an already opened gift), keep box open & object revealed!
    const alreadyOpenMode = phaseRef.current === 'opened3d';
    let searchClock = alreadyOpenMode ? 4.0 : 0;
    let openProgress = alreadyOpenMode ? 1.0 : 0;
    if (alreadyOpenMode) {
      giftBox.setOpenProgress(1);
      object3D.visible = true;
      object3D.position.y = 2.15;
      object3D.scale.setScalar(1);
    }

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      room.update(elapsed);

      if (phaseRef.current === 'searching') {
        searchClock += dt;
        // Phase A (0 - 2.3s): Santa looks & rummages naturally inside his red gift bag
        if (searchClock < 2.3) {
          giftBox.group.visible = false;
          bagGlow.intensity = 3.5 + Math.sin(elapsed * 7) * 1.4;
          santa.update(elapsed, { searching: 1, speaking: true });
        } else {
          // Phase B (2.3 - 3.6s): Santa pulls gift box out in an arc onto the pedestal
          const pullT = Math.min((searchClock - 2.3) / 1.3, 1);
          const pullEase = 1 - Math.pow(1 - pullT, 3);
          bagGlow.intensity = (1 - pullEase) * 3.5;
          giftBox.group.visible = true;
          const arcY = Math.sin(pullT * Math.PI) * 0.65;
          giftBox.group.position.set(
            THREE.MathUtils.lerp(-1.9, 0.65, pullEase),
            THREE.MathUtils.lerp(1.15, 0.75, pullEase) + arcY,
            THREE.MathUtils.lerp(0.15, 0.85, pullEase)
          );
          giftBox.group.scale.setScalar(0.42 + pullEase * 0.46);
          santa.update(elapsed, { pulling: pullEase, speaking: true });

          if (pullT >= 1 && phaseRef.current === 'searching') {
            setPhase('wrapped');
          }
        }
      } else if (phaseRef.current === 'opening' || phaseRef.current === 'revealed' || phaseRef.current === 'opened3d') {
        bagGlow.intensity = 0;
        giftBox.group.visible = true;
        giftBox.group.position.set(0.65, 0.75, 0.85);
        giftBox.group.scale.setScalar(0.88);
        openProgress = Math.min(openProgress + dt * 0.95, 1);
        giftBox.setOpenProgress(openProgress);

        if (openProgress > 0.22) {
          object3D.visible = true;
          const rise = Math.min((openProgress - 0.22) / 0.78, 1);
          const riseEase = 1 - Math.pow(1 - rise, 3);
          object3D.position.y = 1.0 + riseEase * 1.15;
          object3D.scale.setScalar(0.01 + riseEase * 0.99);
          object3D.rotation.y = elapsed * 0.55;
        }
        santa.update(elapsed, { speaking: phaseRef.current === 'opening' || phaseRef.current === 'revealed' });
      } else {
        // 'wrapped' idle on pedestal
        bagGlow.intensity = 0;
        giftBox.group.visible = true;
        giftBox.group.position.set(0.65, 0.75, 0.85);
        giftBox.group.scale.setScalar(0.88);
        giftBox.group.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
        santa.update(elapsed, { speaking: false });
      }

      const zooming = phaseRef.current === 'opening' || phaseRef.current === 'revealed' || phaseRef.current === 'opened3d';
      const portraitPad = camera.aspect < 0.85 ? 0.9 : 0;
      const targetZ = (zooming ? 4.65 : 5.85) + portraitPad;
      const targetX = zooming ? 0.58 : 0.25;
      const targetY = zooming ? 2.82 : 2.35;
      camera.position.z += (targetZ - camera.position.z) * 0.04;
      camera.position.x += (targetX - camera.position.x) * 0.04;
      camera.position.y += (targetY - camera.position.y) * 0.04;
      camera.lookAt(zooming ? 0.62 : 0, zooming ? 1.48 : 1.38, zooming ? 0.55 : 0.25);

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
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [gift.id, gift.palette, show3DStage]);

  const handleOpenBox = () => {
    if (phase !== 'wrapped') return;
    audioEngine.ensureContext();
    audioEngine.playGiftOpen();
    setPhase('opening');
    onMarkOpened(giftIndex);
    speakAsSanta(REVEAL_LINES[giftIndex] || 'Look at that!', {
      muted: mutedRef.current,
      excited: true,
    });
    openTimerA.current = window.setTimeout(() => setPhase('revealed'), 1150);
    openTimerB.current = window.setTimeout(() => setPhase('interactive'), 2650);
  };

  const handleGiftChange = useCallback(
    (val) => {
      updateAppState(gift.id, val);
    },
    [gift.id, updateAppState]
  );

  const renderInteractiveGift = () => {
    switch (gift.id) {
      case 'electronics':
        return <ElectronicsGift state={appState.electronics} onChange={handleGiftChange} />;
      case 'chess':
        return <ChessGift state={appState.chess} onChange={handleGiftChange} />;
      case 'art':
        return <ArtGift state={appState.art} onChange={handleGiftChange} />;
      case 'music':
        return <MusicStudioGift state={appState.music} onChange={handleGiftChange} />;
      case 'finance':
        return <FinanceGift state={appState.finance} onChange={handleGiftChange} />;
      case 'cube':
        return <RubiksCubeGift state={appState.cube} onChange={handleGiftChange} />;
      case 'horror':
        return <HorrorGift state={appState.horror} onChange={handleGiftChange} />;
      case 'diary':
        return <DiaryGift state={appState.diary} onChange={handleGiftChange} />;
      default:
        return null;
    }
  };

  return (
    <section className="scene-shell gift-stage-shell">
      <div className="gift-progress-bar" aria-label={`Gift ${giftIndex + 1} of ${totalGifts}`}>
        {Array.from({ length: totalGifts }, (_, idx) => (
          <span
            key={idx}
            className={idx === giftIndex ? 'current' : idx < giftIndex ? 'done' : ''}
          />
        ))}
      </div>

      {phase !== 'interactive' ? (
        <div className="gift-reveal-stage" onClick={phase === 'wrapped' ? handleOpenBox : undefined}>
          <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
          <div className="cinematic-vignette soft" aria-hidden="true" />
          <div className="gift-reveal-controls">
            {phase === 'wrapped' && (
              <button type="button" className="gold-primary-btn" onClick={handleOpenBox}>
                <span>Unwrap Gift</span>
                <span aria-hidden="true">✦</span>
              </button>
            )}
            {(phase === 'revealed' || phase === 'opened3d') && (
              <button type="button" className="gold-primary-btn" onClick={() => setPhase('interactive')}>
                <span>Interact</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="gift-interactive-workspace">
          <div className="gift-interactive-header">
            <h2 className="gift-minimal-title">{gift.title}</h2>
            <button
              type="button"
              className="ghost-pill-btn small"
              onClick={() => setPhase('opened3d')}
              title="View opened 3D gift"
            >
              View 3D Gift
            </button>
          </div>
          <div className="gift-interactive-body">{renderInteractiveGift()}</div>
        </div>
      )}
    </section>
  );
}
