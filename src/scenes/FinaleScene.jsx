import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createSnowyNightWorld } from '../three/WinterEnvironment';
import { createDetailedSanta } from '../three/SantaModel';
import { createReindeerSleigh } from '../three/ReindeerSleigh';

const FINAL_LINES = [
  'Some people leave beautiful memories, and some leave kindness that stays forever.',
  'I hope life gives you all the happiness you once gave me.',
  'Merry Christmas! May your days always be filled with warmth, happiness and magic.',
  'With gratitude. ❤️',
];

export default function FinaleScene({ onRestart }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#081426', 0.012);

    const camera = new THREE.PerspectiveCamera(46, container.clientWidth / container.clientHeight, 0.1, 260);
    camera.position.set(0, 3.2, 13.5);
    camera.lookAt(0, 2.2, -4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const world = createSnowyNightWorld(scene, { starCount: 1100, snowCount: 1400, treeCount: 40 });

    // Glowing Hero 3D Christmas Tree in the snowy clearing
    const heroTree = new THREE.Group();
    heroTree.position.set(-2.6, -1.5, -1.8);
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

      // Fairy light bulbs wrapping each tier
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

    // Santa standing peacefully beside his reindeer sleigh
    const santa = createDetailedSanta();
    santa.group.position.set(1.6, -1.5, -1.4);
    santa.group.rotation.y = -0.32;
    scene.add(santa.group);

    const sleigh = createReindeerSleigh({ includeSanta: false });
    sleigh.group.scale.setScalar(0.85);
    sleigh.group.position.set(4.5, -1.45, -3.4);
    sleigh.group.rotation.y = -0.38;
    scene.add(sleigh.group);

    const clock = new THREE.Clock();
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      world.update(elapsed, dt);
      santa.update(elapsed, { waving: Math.sin(elapsed * 0.6) > 0.7 });
      sleigh.update(elapsed, 0.14);

      fairyLights.forEach(({ bulb, phase }) => {
        const s = 0.75 + Math.sin(elapsed * 3.5 + phase) * 0.35;
        bulb.scale.setScalar(s);
      });
      star.rotation.y = elapsed * 0.9;
      treeGlow.intensity = 11 + Math.sin(elapsed * 2.2) * 1.4;

      camera.position.x = Math.sin(elapsed * 0.18) * 1.1;
      camera.position.y = 3.2 + Math.sin(elapsed * 0.25) * 0.2;
      camera.lookAt(0, 1.9, -2);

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

  return (
    <section className="scene-shell finale-scene-shell">
      <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
      <div className="cinematic-vignette soft" aria-hidden="true" />

      <div className="finale-overlay">
        <div className="finale-card">
          <div className="opening-eyebrow">
            <span /> CHRISTMAS NIGHT <span />
          </div>
          <p className="finale-line primary">{FINAL_LINES[0]}</p>
          <p className="finale-line">{FINAL_LINES[1]}</p>
          <p className="finale-line wish">{FINAL_LINES[2]}</p>
          <p className="finale-signoff">{FINAL_LINES[3]}</p>

          <button type="button" className="ghost-pill-btn" onClick={onRestart}>
            Begin the Night Again ↻
          </button>
        </div>
      </div>
    </section>
  );
}
