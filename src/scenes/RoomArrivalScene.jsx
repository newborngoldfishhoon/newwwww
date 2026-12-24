import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createSnowyNightWorld } from '../three/WinterEnvironment';
import { createReindeerSleigh } from '../three/ReindeerSleigh';
import { getWoodTexture, getVelvetTexture } from '../utils/proceduralTextures';
import { audioEngine } from '../utils/audioEngine';
import { speakAsSanta, stopSantaVoice } from '../utils/santaVoice';
import { updateResponsiveCamera } from '../three/responsiveCamera';

export default function RoomArrivalScene({ muted, onEnterGreeting }) {
  const mountRef = useRef(null);
  const [arrived, setArrived] = useState(false);
  const [knocking, setKnocking] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#0c192c', 0.009);

    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 280);
    updateResponsiveCamera(camera, container, 50, 74);
    camera.position.set(0, 2.1, 8.8);
    camera.lookAt(0, 2.3, -12);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // Exterior snowy mountain world seen through the large panoramic window
    const world = createSnowyNightWorld(scene, { starCount: 800, snowCount: 1000, treeCount: 38 });
    world.group.position.z = -14;

    // Warm Christmas Room interior around z = [0 .. 11]
    const room = new THREE.Group();
    scene.add(room);

    const darkOak = new THREE.MeshStandardMaterial({
      map: getWoodTexture('walnut'),
      color: '#52301e',
      roughness: 0.72,
    });
    const warmPlaster = new THREE.MeshStandardMaterial({
      color: '#2e1e19',
      roughness: 0.88,
    });
    const crimsonVelvet = new THREE.MeshStandardMaterial({
      map: getVelvetTexture('#781622'),
      roughness: 0.8,
    });

    // Hardwood floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), darkOak);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 5);
    room.add(floor);

    // Cozy velvet hearth rug
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.8), crimsonVelvet);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.02, 5.2);
    room.add(rug);

    // Ceiling & side walls
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), darkOak);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 6.2, 5);
    room.add(ceiling);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.4), warmPlaster);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-7.5, 3.1, 5);
    room.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.4), warmPlaster);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(7.5, 3.1, 5);
    room.add(rightWall);

    // Front wall framing a HUGE panoramic window at z = -1.2
    const wallTop = new THREE.Mesh(new THREE.BoxGeometry(16, 1.35, 0.4), warmPlaster);
    wallTop.position.set(0, 5.55, -1.2);
    const wallBottom = new THREE.Mesh(new THREE.BoxGeometry(16, 1.05, 0.4), darkOak);
    wallBottom.position.set(0, 0.5, -1.2);
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(4.3, 4.2, 0.4), warmPlaster);
    wallLeft.position.set(-5.85, 3.0, -1.2);
    const wallRight = new THREE.Mesh(new THREE.BoxGeometry(4.3, 4.2, 0.4), warmPlaster);
    wallRight.position.set(5.85, 3.0, -1.2);
    room.add(wallTop, wallBottom, wallLeft, wallRight);

    // Window wooden frame & slender side mullions (keep center glass completely clear for Santa's sleigh!)
    const frameH = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 0.48), darkOak);
    frameH.position.set(0, 4.92, -1.2);
    const frameSill = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.2, 0.65), darkOak);
    frameSill.position.set(0, 1.02, -1.12);
    const mullionL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.9, 0.2), darkOak);
    mullionL.position.set(-2.35, 2.95, -1.2);
    const mullionR = mullionL.clone();
    mullionR.position.x = 2.35;
    room.add(frameH, frameSill, mullionL, mullionR);

    // Faint warm window glass reflection
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 3.9),
      new THREE.MeshPhysicalMaterial({
        color: '#b8d7f5',
        transparent: true,
        opacity: 0.08,
        roughness: 0.08,
        metalness: 0.1,
        transmission: 0.6,
      })
    );
    glass.position.set(0, 2.98, -1.2);
    room.add(glass);

    // Warm pine garland & glowing fairy bulbs around window frame
    const pineMat = new THREE.MeshStandardMaterial({ color: '#1a422c', roughness: 0.85 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffd984' });
    for (let i = -10; i <= 10; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), pineMat);
      puff.position.set(i * 0.36, 4.86 - Math.cos(i * 0.3) * 0.1, -0.92);
      room.add(puff);
      if (i % 2 === 0) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bulbMat);
        bulb.position.set(i * 0.36, 4.74 - Math.cos(i * 0.3) * 0.1, -0.82);
        room.add(bulb);
      }
    }

    // Warm Fireplace hearth on the left side
    const hearthGroup = new THREE.Group();
    hearthGroup.position.set(-4.6, 0, 2.6);
    hearthGroup.rotation.y = Math.PI * 0.38;
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#453b37', roughness: 0.92 });
    const hearthBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 0.9), stoneMat);
    hearthBody.position.y = 1.4;
    const fireCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 14, 14),
      new THREE.MeshBasicMaterial({ color: '#ff9636' })
    );
    fireCore.scale.set(1.3, 0.9, 0.6);
    fireCore.position.set(0, 0.52, 0.42);
    hearthGroup.add(hearthBody, fireCore);
    room.add(hearthGroup);

    // Warm fireplace light + chandelier amber fill
    const fireLight = new THREE.PointLight('#ff943b', 9.5, 18);
    fireLight.position.set(-3.4, 1.8, 3.2);
    room.add(fireLight);

    const warmCeilingLight = new THREE.PointLight('#ffd498', 5.5, 22);
    warmCeilingLight.position.set(1.5, 4.9, 4.0);
    room.add(warmCeilingLight);

    // Decorated Christmas tree glow on right corner
    const treeRight = new THREE.Group();
    treeRight.position.set(4.1, 0, 1.8);
    for (let t = 0; t < 4; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.35 - t * 0.25, 1.35, 12), pineMat);
      cone.position.y = 0.9 + t * 0.88;
      treeRight.add(cone);
    }
    const treeStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshBasicMaterial({ color: '#ffe084' })
    );
    treeStar.position.y = 4.35;
    treeRight.add(treeStar);
    room.add(treeRight);

    // Santa on his realistic Reindeer Sleigh outside the window + dedicated warm moonlight spotlight
    const sleighRig = createReindeerSleigh({ includeSanta: true });
    sleighRig.group.scale.setScalar(0.88);
    sleighRig.group.position.set(-28, 8.2, -16);
    sleighRig.group.rotation.y = -0.18;
    scene.add(sleighRig.group);

    const sleighLight = new THREE.PointLight('#ffe0a8', 16, 22);
    sleighLight.position.set(-1, 5.2, -6.5);
    scene.add(sleighLight);

    const clock = new THREE.Clock();
    let rafId = 0;
    let bellsPlayed = false;
    let arrivedFlag = false;
    let footstepsTimer = 0;
    let knockTimer = 0;
    let voiceTimer = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      world.update(elapsed, dt);

      // Flicker warm hearth firelight
      fireLight.intensity = 8.8 + Math.sin(elapsed * 9.3) * 1.1 + Math.cos(elapsed * 15) * 0.6;
      fireCore.scale.y = 0.85 + Math.sin(elapsed * 11) * 0.14;

      // Phase 1 (0-4.2s): Camera smoothly glides from room toward the panoramic window
      const camT = Math.min(elapsed / 4.2, 1);
      const camEase = 1 - Math.pow(1 - camT, 3);
      camera.position.z = 8.8 - camEase * 7.25; // -> z = 1.55 near window
      camera.position.y = 2.1 + camEase * 0.72; // -> y = 2.82
      camera.position.x = Math.sin(elapsed * 0.35) * 0.12;
      camera.lookAt(0, 2.75, -14);

      if (camT > 0.45 && !bellsPlayed) {
        bellsPlayed = true;
        audioEngine.playSleighBells();
      }

      // Phase 2 (2.0s - 7.8s): Santa & Reindeer Sleigh glide from left sky and stop outside the window
      const sleighT = Math.min(Math.max((elapsed - 2.0) / 5.8, 0), 1);
      const sleighEase = 1 - Math.pow(1 - sleighT, 3);
      sleighRig.group.position.x = -28 + sleighEase * 26.8; // stops gently at x = -1.2 right outside window
      sleighRig.group.position.y = 8.5 - sleighEase * 6.0 + Math.sin(elapsed * 2.2) * 0.12;
      sleighRig.group.position.z = -17 + sleighEase * 6.8; // -> z = -10.2 outside window
      sleighRig.group.rotation.z = (1 - sleighEase) * -0.14;
      sleighRig.update(elapsed, sleighT < 0.96 ? 1.0 : 0.15);

      if (sleighT >= 0.98 && !arrivedFlag) {
        arrivedFlag = true;
        // Santa walks up to the door through the snow, knocks gently, speaks, then lets user open the door
        footstepsTimer = window.setTimeout(() => {
          audioEngine.playSnowFootsteps(4);
        }, 250);
        knockTimer = window.setTimeout(() => {
          setKnocking(true);
          audioEngine.playDoorKnock(3);
        }, 2200);
        voiceTimer = window.setTimeout(() => {
          setKnocking(false);
          let shown = false;
          const showButton = () => {
            if (shown) return;
            shown = true;
            setArrived(true);
          };
          // Safety fallback in case browser speech synthesis is silent/blocked
          const fallbackTimer = window.setTimeout(showButton, 4200);
          speakAsSanta('Ho ho... anyone awake? May I come inside?', {
            muted: mutedRef.current,
            excited: true,
            onEnd: () => {
              window.clearTimeout(fallbackTimer);
              showButton();
            },
            onError: () => {
              window.clearTimeout(fallbackTimer);
              showButton();
            },
          });
        }, 3050);
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      updateResponsiveCamera(camera, container, 50, 74);
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(footstepsTimer);
      window.clearTimeout(knockTimer);
      window.clearTimeout(voiceTimer);
      stopSantaVoice();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section className="scene-shell room-scene">
      <div ref={mountRef} className="webgl-backdrop" aria-hidden="true" />
      <div className="cinematic-vignette soft" aria-hidden="true" />

      {arrived && (
        <div className="scene-arrival-cta">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              className={`gold-primary-btn ${knocking ? 'is-knocking' : ''}`}
              onClick={() => {
                audioEngine.ensureContext();
                stopSantaVoice();
                onEnterGreeting();
              }}
            >
              <span>Let Santa Inside</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
