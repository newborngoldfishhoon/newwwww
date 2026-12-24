import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createDetailedSanta } from '../three/SantaModel';
import { createWrappedGiftBox } from '../three/GiftBox3D';
import { createGift3DObject } from '../three/GiftObjects3D';
import { getWoodTexture, getVelvetTexture } from '../utils/proceduralTextures';
import { audioEngine } from '../utils/audioEngine';

import ElectronicsGift from '../components/gifts/ElectronicsGift';
import ChessGift from '../components/gifts/ChessGift';
import ArtGift from '../components/gifts/ArtGift';
import MusicStudioGift from '../components/gifts/MusicStudioGift';
import FinanceGift from '../components/gifts/FinanceGift';
import RubiksCubeGift from '../components/gifts/RubiksCubeGift';
import HorrorGift from '../components/gifts/HorrorGift';
import DiaryGift from '../components/gifts/DiaryGift';

export default function GiftStageScene({
  gift,
  giftIndex,
  totalGifts,
  isOpened,
  onMarkOpened,
  appState,
  updateAppState,
}) {
  const mountRef = useRef(null);
  // phase: 'wrapped' | 'opening' | 'revealed' | 'interactive'
  const [phase, setPhase] = useState(isOpened ? 'interactive' : 'wrapped');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Reset phase when switching to another gift
  useEffect(() => {
    setPhase(isOpened ? 'interactive' : 'wrapped');
  }, [gift.id, isOpened]);

  const show3DStage = phase !== 'interactive';

  // 3D Stage for Santa pulling gift from bag + Gift Box Lid Opening + 3D Object Rise
  useEffect(() => {
    if (!show3DStage) return undefined;
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#120c0d');
    scene.fog = new THREE.FogExp2('#120c0d', 0.045);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 80);
    camera.position.set(0.35, 2.35, 5.8);
    camera.lookAt(0, 1.3, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Warm table & velvet pedestal
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#422618', roughness: 0.7 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.58, 0.75, 32),
      new THREE.MeshStandardMaterial({ map: getVelvetTexture('#5f121b'), roughness: 0.75 })
    );
    pedestal.position.set(0.55, 0.375, 0.75);
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    // Lighting
    const spot = new THREE.SpotLight('#ffd8a3', 48, 18, Math.PI / 4, 0.5);
    spot.position.set(-2.2, 5.2, 4.4);
    spot.castShadow = true;
    scene.add(spot);

    const rim = new THREE.PointLight('#8ab8f2', 11, 14);
    rim.position.set(3.2, 3.4, -2.0);
    scene.add(rim);

    scene.add(new THREE.HemisphereLight('#ffe5bd', '#221412', 0.85));

    // Santa beside his red bag on the left
    const santa = createDetailedSanta();
    santa.group.position.set(-1.35, 0, -0.35);
    santa.group.rotation.y = 0.42;
    scene.add(santa.group);

    // Wrapped 3D gift box on pedestal
    const giftBox = createWrappedGiftBox(gift.palette);
    giftBox.group.position.set(0.55, 0.75, 0.75);
    giftBox.group.scale.setScalar(0.88);
    scene.add(giftBox.group);

    // Detailed 3D Object hidden inside box until lid opens
    const object3D = createGift3DObject(gift.id);
    object3D.position.set(0.55, 1.0, 0.75);
    object3D.scale.setScalar(0.01);
    object3D.visible = false;
    scene.add(object3D);

    const clock = new THREE.Clock();
    let rafId = 0;
    let bagLiftTime = 0;
    let openProgress = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // First 1.2s: Santa pulls gift from his traditional red bag onto pedestal
      bagLiftTime = Math.min(bagLiftTime + dt, 1.2);
      const pullT = bagLiftTime / 1.2;
      const pullEase = 1 - Math.pow(1 - pullT, 3);
      if (pullT < 1) {
        giftBox.group.position.lerpVectors(
          new THREE.Vector3(-1.95, 1.15, 0.1),
          new THREE.Vector3(0.55, 0.75, 0.75),
          pullEase
        );
        giftBox.group.scale.setScalar(0.45 + pullEase * 0.43);
      }

      santa.update(elapsed, {
        reaching: pullT < 0.85 ? 1 - pullT : 0,
        speaking: phaseRef.current === 'opening',
      });

      if (phaseRef.current === 'opening' || phaseRef.current === 'revealed') {
        openProgress = Math.min(openProgress + dt * 0.95, 1);
        giftBox.setOpenProgress(openProgress);

        if (openProgress > 0.25) {
          object3D.visible = true;
          const rise = Math.min((openProgress - 0.25) / 0.75, 1);
          const riseEase = 1 - Math.pow(1 - rise, 3);
          object3D.position.y = 1.0 + riseEase * 1.15;
          object3D.scale.setScalar(0.01 + riseEase * 0.99);
          object3D.rotation.y = elapsed * 0.6;
        }
      } else {
        giftBox.group.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
      }

      // Gently glide camera closer during reveal
      const targetZ = phaseRef.current === 'wrapped' ? 5.8 : 4.55;
      const targetX = phaseRef.current === 'wrapped' ? 0.35 : 0.52;
      camera.position.z += (targetZ - camera.position.z) * 0.04;
      camera.position.x += (targetX - camera.position.x) * 0.04;
      camera.lookAt(phaseRef.current === 'wrapped' ? 0 : 0.55, 1.38, 0.4);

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
  }, [gift.id, gift.palette, show3DStage]);

  const handleOpenBox = () => {
    if (phase !== 'wrapped') return;
    audioEngine.ensureContext();
    audioEngine.playGiftOpen();
    setPhase('opening');
    onMarkOpened(giftIndex);
    window.setTimeout(() => setPhase('revealed'), 1150);
    window.setTimeout(() => setPhase('interactive'), 2450);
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
      {/* Subtle 1..8 progress pips only (no cluttered descriptions around gifts) */}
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
            {phase === 'revealed' && (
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
              onClick={() => setPhase('wrapped')}
              title="Replay gift unwrapping"
            >
              Replay Reveal
            </button>
          </div>
          <div className="gift-interactive-body">{renderInteractiveGift()}</div>
        </div>
      )}
    </section>
  );
}
