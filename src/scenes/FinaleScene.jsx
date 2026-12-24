import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createSnowyNightWorld } from '../three/WinterEnvironment';
import { createDetailedSanta } from '../three/SantaModel';
import { updateResponsiveCamera } from '../three/responsiveCamera';
import { createReindeerSleigh } from '../three/ReindeerSleigh';
import { audioEngine } from '../utils/audioEngine';

const FINAL_LINES = [
  'Some people leave beautiful memories, and some leave kindness that stays forever.',
  'I hope life gives you all the happiness you once gave me.',
  'Merry Christmas! May your days always be filled with warmth, happiness and magic.',
  'With gratitude. ❤️',
];

export default function FinaleScene({ muted, onRestart }) {
  const mountRef = useRef(null);
  const [showFarewellText, setShowFarewellText] = useState(false);

  // Play Jingle Bells song during Santa's farewell departure
  useEffect(() => {
    if (!muted) {
      audioEngine.startJingleBells();
    } else {
      audioEngine.stopJingleBells();
    }
    return () => {
      audioEngine.stopJingleBells();
    };
  }, [muted]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#081426', 0.011);

    const camera = new THREE.PerspectiveCamera(48, container.clientWidth / container.clientHeight, 0.1, 260);
    updateResponsiveCamera(camera, container, 48, 74);
    camera.position.set(0, 3.3, 14.2);
    camera.lookAt(0, 2.8, -6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    container.appendChild(renderer.domElement);

    const world = createSnowyNightWorld(scene, { starCount: 1100, snowCount: 1400, treeCount: 40 });

    // Glowing Hero 3D Christmas Tree in the snowy clearing
    const heroTree = new THREE.Group();
    heroTree.position.set(-3.4, -1.5, -2.0);
    const pineMat = new THREE.MeshStandardMaterial({ color: '#143d29', roughness: 0.85 });
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.38, 1.2, 10),
      new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.95 })
    );
    trunk.position.y = 0.6;
    heroTree.add(trunk);

    const fairyLights = [];
    const lightColors = ['#ffd97d', '#ff7b82', '#7de2ff', '#ffeaa7'];
    for (let tier = 0; tier < 5; tier++) {
      const r = 2.1 - tier * 0.36;
      const h = 1.7 - tier * 0.16;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), pineMat);
      const y = 1.45 + tier * 0.92;
      cone.position.y = y;
      heroTree.add(cone);

      for (let b = 0; b < 8 - tier; b++) {
        const a = (b / (8 - tier)) * Math.PI * 2 + tier * 0.4;
        const mat = new THREE.MeshBasicMaterial({ color: lightColors[(tier + b) % lightColors.length] });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), mat);
        bulb.position.set(Math.cos(a) * (r * 0.78), y - h * 0.2, Math.sin(a) * (r * 0.78));
        heroTree.add(bulb);
        fairyLights.push({ bulb, phase: tier + b * 0.7 });
      }
    }

    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: '#ffe585' })
    );
    star.position.y = 6.05;
    heroTree.add(star);

    const treeGlow = new THREE.PointLight('#ffd27a', 12, 18);
    treeGlow.position.set(0, 3.2, 1.2);
    heroTree.add(treeGlow);
    scene.add(heroTree);

    // Santa & the exact Reindeer Sleigh he arrived on
    const santa = createDetailedSanta();
    santa.group.position.set(0.8, -1.5, -1.6);
    santa.group.rotation.y = -0.22;
    scene.add(santa.group);

    const sleigh = createReindeerSleigh({ includeSanta: false });
    sleigh.group.scale.setScalar(0.9);
    sleigh.group.position.set(2.8, -1.45, -2.5);
    sleigh.group.rotation.y = -0.18;
    scene.add(sleigh.group);

    // Trailing golden stardust behind sleigh as it flies away
    const trailCount = 90;
    const trailPos = new Float32Array(trailCount * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    const trailPoints = new THREE.Points(
      trailGeo,
      new THREE.PointsMaterial({ color: '#ffe294', size: 0.22, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending })
    );
    scene.add(trailPoints);

    const clock = new THREE.Clock();
    let raf = 0;
    let boarded = false;
    let trailIdx = 0;
    let textShown = false;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      world.update(elapsed, dt);

      // Beat 1 (0 - 2.5s): Santa stands on the snow waving goodbye warmly
      // Beat 2 (2.5 - 3.5s): Santa hops onto his reindeer sleigh
      // Beat 3 (3.5 - 10.5s): Sleigh & galloping reindeer lift off and fly away into the starry sky while Santa waves goodbye
      if (elapsed < 2.5) {
        santa.update(elapsed, { waving: true });
        sleigh.update(elapsed, 0.14);
      } else if (elapsed < 3.5) {
        const hopT = (elapsed - 2.5) / 1.0;
        const hopEase = 1 - Math.pow(1 - hopT, 3);
        santa.group.position.set(
          THREE.MathUtils.lerp(0.8, 2.65, hopEase),
          THREE.MathUtils.lerp(-1.5, -0.55, hopEase) + Math.sin(hopT * Math.PI) * 0.75,
          THREE.MathUtils.lerp(-1.6, -2.5, hopEase)
        );
        santa.group.scale.setScalar(THREE.MathUtils.lerp(1, 0.56, hopEase));
        santa.update(elapsed, { waving: true });
        sleigh.update(elapsed, 0.35);
      } else {
        if (!boarded) {
          boarded = true;
          sleigh.group.attach(santa.group);
          santa.group.position.set(-0.22, 0.55, 0);
          santa.group.rotation.y = Math.PI * 0.42;
          santa.group.scale.setScalar(0.58);
        }

        const flyT = Math.min((elapsed - 3.5) / 6.8, 1);
        const easeOut = 1 - Math.pow(1 - flyT, 2);

        sleigh.group.visible = flyT < 0.99;
        sleigh.group.position.set(
          2.8 + easeOut * 42,
          -1.45 + Math.pow(flyT, 1.25) * 22 + Math.sin(elapsed * 2.5) * 0.15,
          -2.5 - easeOut * 55
        );
        sleigh.group.rotation.y = -0.18 + flyT * 0.32;
        sleigh.group.rotation.z = Math.min(0.24, flyT * 0.35);
        sleigh.update(elapsed, 1.15);
        santa.update(elapsed, { waving: true });

        if (flyT < 0.95) {
          const arr = trailGeo.attributes.position.array;
          const i3 = (trailIdx % trailCount) * 3;
          arr[i3] = sleigh.group.position.x - 1.2 + (Math.random() - 0.5) * 0.5;
          arr[i3 + 1] = sleigh.group.position.y + 0.5 + (Math.random() - 0.5) * 0.4;
          arr[i3 + 2] = sleigh.group.position.z + (Math.random() - 0.5) * 0.5;
          trailIdx += 1;
          trailGeo.attributes.position.needsUpdate = true;
        }

        if (flyT >= 0.88 && !textShown) {
          textShown = true;
          setShowFarewellText(true);
        }
      }

      fairyLights.forEach(({ bulb, phase }) => {
        const s = 0.75 + Math.sin(elapsed * 3.5 + phase) * 0.35;
        bulb.scale.setScalar(s);
      });
      star.rotation.y = elapsed * 0.9;
      treeGlow.intensity = 11 + Math.sin(elapsed * 2.2) * 1.4;

      // Follow Santa briefly into the sky, then settle gently back onto the peaceful snowy night
      const flyWindow = elapsed > 3.5 ? Math.max(0, Math.sin(Math.min((elapsed - 3.5) / 7.5, 1) * Math.PI)) : 0;
      camera.position.x = Math.sin(elapsed * 0.18) * 0.8;
      camera.lookAt(flyWindow * 8, 2.2 + flyWindow * 4.5, -8);

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      updateResponsiveCamera(camera, container, 48, 74);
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

  return (
    <section className="scene-shell finale-scene-shell">
      <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
      <div className="cinematic-vignette soft" aria-hidden="true" />

      {showFarewellText && (
        <div className="finale-overlay" style={{ animation: 'sceneFadeIn 1.2s ease both' }}>
          <div className="finale-card">
            <p className="finale-line primary">{FINAL_LINES[0]}</p>
            <p className="finale-line">{FINAL_LINES[1]}</p>
            <p className="finale-line wish">{FINAL_LINES[2]}</p>
            <p className="finale-signoff">{FINAL_LINES[3]}</p>

            <button
              type="button"
              className="ghost-pill-btn"
              onClick={() => {
                audioEngine.stopJingleBells();
                onRestart();
              }}
            >
              Begin the Night Again ↻
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
