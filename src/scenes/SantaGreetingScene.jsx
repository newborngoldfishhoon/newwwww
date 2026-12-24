import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createDetailedSanta } from '../three/SantaModel';
import { createCozyRoomBackdrop } from '../three/CozyRoomBackdrop';
import { speakAsSanta, stopSantaVoice } from '../utils/santaVoice';

const GREETING_TEXT =
  'Ho ho ho! Merry Christmas, my friend! Oh, it feels wonderful to come inside by this crackling fire. I have packed my bag with some very special surprises just for you—are you ready to see what I brought?';

export default function SantaGreetingScene({ muted, onOpenGifts }) {
  const mountRef = useRef(null);
  const [speaking, setSpeaking] = useState(false);
  const [waving, setWaving] = useState(true);
  const [speechDone, setSpeechDone] = useState(muted);
  const speakingRef = useRef(false);
  speakingRef.current = speaking;
  const wavingRef = useRef(true);
  wavingRef.current = waving;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#21130f');
    scene.fog = new THREE.FogExp2('#21130f', 0.025);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0.25, 2.0, 5.4);
    camera.lookAt(0, 1.45, -0.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    container.appendChild(renderer.domElement);

    // Cozy fireplace, flickering flames, warm hearth & Christmas tree
    const room = createCozyRoomBackdrop(scene, { fireplaceX: -2.45, treeX: 2.85 });

    // Detailed 3D Santa
    const santa = createDetailedSanta();
    santa.group.position.set(0.2, 0, 0.25);
    scene.add(santa.group);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      room.update(elapsed);
      santa.update(elapsed, {
        speaking: speakingRef.current,
        waving: wavingRef.current,
      });

      camera.position.x = 0.22 + Math.sin(elapsed * 0.4) * 0.14;
      camera.lookAt(0, 1.52, -0.35);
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

  // Speak Santa's warm greeting cleanly on entry; reveal gift CTA once he finishes speaking
  useEffect(() => {
    const waveTimer = window.setTimeout(() => setWaving(false), 3200);
    const fallbackTimer = window.setTimeout(() => setSpeechDone(true), 9500);
    const voiceTimer = window.setTimeout(() => {
      speakAsSanta(GREETING_TEXT, {
        muted,
        excited: true,
        onStart: () => setSpeaking(true),
        onEnd: () => {
          setSpeaking(false);
          setSpeechDone(true);
        },
        onError: () => {
          setSpeaking(false);
          setSpeechDone(true);
        },
      });
    }, 450);

    return () => {
      window.clearTimeout(waveTimer);
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(voiceTimer);
      stopSantaVoice();
    };
  }, [muted]);

  const replayVoice = () => {
    setWaving(true);
    window.setTimeout(() => setWaving(false), 2400);
    speakAsSanta(GREETING_TEXT, {
      muted,
      excited: true,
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
            “Ho ho ho! Merry Christmas, my friend! Come sit by the fire—I have packed some wonderful surprises just for you!”
          </p>
          <div className="dialogue-actions">
            <button type="button" className="ghost-pill-btn" onClick={replayVoice}>
              {speaking ? 'Santa is speaking…' : 'Hear Santa Again'}
            </button>
            {speechDone && (
              <button type="button" className="gold-primary-btn" onClick={onOpenGifts}>
                <span>See the First Gift</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
