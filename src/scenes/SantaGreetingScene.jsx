import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createDetailedSanta } from '../three/SantaModel';
import { getWoodTexture, getVelvetTexture } from '../utils/proceduralTextures';
import { speakAsSanta, stopSantaVoice } from '../utils/santaVoice';

const GREETING_TEXT =
  'Merry Christmas, my friend. Come closer by the warm fire. I have traveled across the snowy mountains tonight, and I have brought some very special gifts just for you.';

export default function SantaGreetingScene({ muted, onOpenGifts }) {
  const mountRef = useRef(null);
  const [speaking, setSpeaking] = useState(false);
  const [waving, setWaving] = useState(true);
  const speakingRef = useRef(false);
  speakingRef.current = speaking;
  const wavingRef = useRef(true);
  wavingRef.current = waving;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#140d0c');
    scene.fog = new THREE.FogExp2('#160d0b', 0.04);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0.25, 1.95, 5.1);
    camera.lookAt(0, 1.45, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Warm hearth studio backdrop
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#452818', roughness: 0.7 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const rug = new THREE.Mesh(
      new THREE.CircleGeometry(2.8, 36),
      new THREE.MeshStandardMaterial({ map: getVelvetTexture('#6e1520'), roughness: 0.88 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.01;
    rug.receiveShadow = true;
    scene.add(rug);

    // Subtle warm pine & fairy bokeh background
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 12),
      new THREE.MeshStandardMaterial({ color: '#1b1110', roughness: 0.92 })
    );
    backWall.position.set(0, 5, -4.5);
    scene.add(backWall);

    // Lighting: warm fireplace key + cool window moonlight rim + soft fill
    const keyLight = new THREE.SpotLight('#ffd098', 42, 18, Math.PI / 4, 0.55);
    keyLight.position.set(-2.8, 4.2, 4.2);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#8ab8f0', 12, 12);
    rimLight.position.set(3.0, 2.9, -1.8);
    scene.add(rimLight);

    const warmFill = new THREE.HemisphereLight('#ffe0b5', '#2a1815', 0.85);
    scene.add(warmFill);

    // Detailed 3D Santa
    const santa = createDetailedSanta();
    santa.group.position.set(0.15, 0, 0);
    scene.add(santa.group);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      santa.update(elapsed, {
        speaking: speakingRef.current,
        waving: wavingRef.current,
      });

      camera.position.x = 0.22 + Math.sin(elapsed * 0.4) * 0.14;
      camera.lookAt(0, 1.52, 0);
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

  // Speak Santa's warm greeting cleanly on entry
  useEffect(() => {
    const waveTimer = window.setTimeout(() => setWaving(false), 3200);
    const voiceTimer = window.setTimeout(() => {
      speakAsSanta(GREETING_TEXT, {
        muted,
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      });
    }, 450);

    return () => {
      window.clearTimeout(waveTimer);
      window.clearTimeout(voiceTimer);
      stopSantaVoice();
    };
  }, [muted]);

  const replayVoice = () => {
    setWaving(true);
    window.setTimeout(() => setWaving(false), 2400);
    speakAsSanta(GREETING_TEXT, {
      muted,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <section className="scene-shell santa-greeting-scene">
      <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
      <div className="cinematic-vignette soft" aria-hidden="true" />

      <div className="santa-dialogue-dock">
        <div className="dialogue-glass">
          <p className="dialogue-speech">
            “Merry Christmas, my friend. Come closer by the warm fire—I have brought some very special gifts just for you.”
          </p>
          <div className="dialogue-actions">
            <button type="button" className="ghost-pill-btn" onClick={replayVoice}>
              {speaking ? 'Santa is speaking…' : 'Hear Santa Again'}
            </button>
            <button type="button" className="gold-primary-btn" onClick={onOpenGifts}>
              <span>See the First Gift</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
