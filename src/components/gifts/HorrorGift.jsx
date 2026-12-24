import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getVelvetTexture, getWoodTexture } from '../../utils/proceduralTextures';

const CLUES = [
  {
    id: 'watch',
    name: 'Silver Pocket Watch',
    pos: [-2.15, 0.95, -2.6],
    drama: 'SNAP! The hallway sconces blow out—and heavy footsteps echo right behind you…',
  },
  {
    id: 'mirror',
    name: 'Cracked Manor Mirror',
    pos: [2.15, 1.15, -6.8],
    drama: 'A tall shadow darts across the end of the hall as thunder shakes the glass!',
  },
  {
    id: 'key',
    name: 'Brass Attic Key',
    pos: [-2.05, 0.95, -10.8],
    drama: 'Crimson light floods the corridor—a dark figure blocks the Attic Door! Flash your beam!',
  },
];

export default function HorrorGift({ state, onChange }) {
  const mountRef = useRef(null);
  const [foundClues, setFoundClues] = useState(() => state?.foundClues || []);
  const [shadowBanished, setShadowBanished] = useState(Boolean(state?.shadowBanished));
  const [unlocked, setUnlocked] = useState(Boolean(state?.unlocked));
  const [tension, setTension] = useState(state?.unlocked ? 0 : 25);
  const [whisper, setWhisper] = useState(
    'Thunder rumbles outside the dark manor. Sweep your flashlight down the hall and find all 3 clues.'
  );

  const playerRef = useRef({ x: 0, z: 1.8, yaw: 0 });
  const moveStateRef = useRef({ forward: 0, turn: 0 });
  const flashBoostRef = useRef(0);
  const foundRef = useRef(foundClues);
  foundRef.current = foundClues;
  const shadowBanishedRef = useRef(shadowBanished);
  shadowBanishedRef.current = shadowBanished;
  const unlockedRef = useRef(unlocked);
  unlockedRef.current = unlocked;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ foundClues, shadowBanished, unlocked });
  }, [foundClues, shadowBanished, unlocked]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b14');
    scene.fog = new THREE.FogExp2('#070b14', 0.048);

    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 60);
    camera.position.set(0, 1.58, 1.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    container.appendChild(renderer.domElement);

    // Rich visible Victorian corridor architecture
    const floorMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#5c3c28', roughness: 0.72 });
    const runnerMat = new THREE.MeshStandardMaterial({ map: getVelvetTexture('#59141d'), roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#2b303d', roughness: 0.84 });
    const trimMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#422819', roughness: 0.65 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 24), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -7.2);
    scene.add(floor);

    const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 17.5), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.015, -6.4);
    scene.add(runner);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 24), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 3.8, -7.2);
    scene.add(ceiling);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.9), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.4, 1.9, -7.2);
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.9), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.4, 1.9, -7.2);
    scene.add(leftWall, rightWall);

    // Timber beams, crooked eerie picture frames & moonlit windows along the hall
    const portraits = [];
    const windowPanes = [];
    for (let z = -1; z >= -13; z -= 4) {
      const beamL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), trimMat);
      beamL.position.set(-3.3, 1.9, z);
      const beamR = beamL.clone();
      beamR.position.x = 3.3;
      const beamTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 0.28), trimMat);
      beamTop.position.set(0, 3.68, z);
      scene.add(beamL, beamR, beamTop);

      // Crooked framed portrait on left wall
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.85), trimMat);
      frame.position.set(-3.32, 1.95, z - 1.8);
      frame.rotation.x = z === -5 ? 0.14 : -0.06;
      const canvas = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.96),
        new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.7 })
      );
      canvas.rotation.y = Math.PI / 2;
      canvas.position.set(-3.27, 1.95, z - 1.8);
      canvas.rotation.x = frame.rotation.x;
      scene.add(frame, canvas);
      portraits.push(frame);

      // Tall storm window on right wall letting moonlight & lightning in
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 2.2),
        new THREE.MeshBasicMaterial({ color: '#274066' })
      );
      win.rotation.y = -Math.PI / 2;
      win.position.set(3.34, 1.95, z - 1.8);
      scene.add(win);
      windowPanes.push(win);
    }

    // Flickering wall sconces
    const sconceLights = [];
    [-3, -8, -12.5].forEach((sz) => {
      const sLight = new THREE.PointLight('#ff9a44', 3.2, 8);
      sLight.position.set(-2.9, 2.35, sz);
      scene.add(sLight);
      sconceLights.push(sLight);
    });

    // Heavy Oak Attic Door at z = -14.2
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.95, 0, -14.2);
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.9, 0.16),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('mahogany'), color: '#4d261d', roughness: 0.55 })
    );
    doorMesh.position.set(0.95, 1.45, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), new THREE.MeshStandardMaterial({ color: '#e6bd64', metalness: 0.9 }));
    knob.position.set(1.65, 1.32, 0.11);
    doorPivot.add(doorMesh, knob);
    scene.add(doorPivot);

    // Tall Cloaked Shadow Silhouette with glowing amber eyes (non-graphic suspense!)
    const shadowFigure = new THREE.Group();
    shadowFigure.position.set(0, 0, -9.5);
    const cloakMat = new THREE.MeshStandardMaterial({ color: '#07090e', roughness: 0.9 });
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.05, 12), cloakMat);
    cloak.position.y = 1.05;
    const headSil = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), cloakMat);
    headSil.position.y = 2.15;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffb84d' });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eyeL.position.set(-0.07, 2.17, 0.2);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    shadowFigure.add(cloak, headSil, eyeL, eyeR);
    shadowFigure.visible = false;
    scene.add(shadowFigure);

    // Secret Warm Golden Christmas Sanctuary behind the Attic Door
    const sanctuary = new THREE.Group();
    sanctuary.position.set(0, 0, -16.6);
    const treeMat = new THREE.MeshStandardMaterial({ color: '#1b5435', roughness: 0.78 });
    for (let t = 0; t < 4; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05 - t * 0.2, 1.05, 14), treeMat);
      cone.position.y = 0.8 + t * 0.66;
      sanctuary.add(cone);
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#ffe588' }));
    star.position.y = 3.38;
    const warmSanctuaryLight = new THREE.PointLight('#ffd27a', 14, 12);
    warmSanctuaryLight.position.set(0, 2.1, 1.0);
    sanctuary.add(star, warmSanctuaryLight);
    scene.add(sanctuary);

    // Glowing Clue Orbs on Oak Pedestals
    const clueMeshes = CLUES.map((clue) => {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.85, 14),
        trimMat
      );
      ped.position.set(clue.pos[0], 0.425, clue.pos[2]);
      scene.add(ped);

      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 1),
        new THREE.MeshStandardMaterial({
          color: '#ffe08a',
          emissive: '#ff9d3b',
          emissiveIntensity: 2.0,
          roughness: 0.15,
        })
      );
      orb.position.set(...clue.pos);
      scene.add(orb);
      return { id: clue.id, orb };
    });

    // Player Flashlight SpotLight + Moonlight Ambient + Storm Lightning
    const flashlight = new THREE.SpotLight('#fff3dc', 36, 22, 0.52, 0.65, 1.2);
    const flashTarget = new THREE.Object3D();
    scene.add(flashlight, flashTarget);
    flashlight.target = flashTarget;

    const ambient = new THREE.HemisphereLight('#5c7bb5', '#2a1b14', 0.72);
    scene.add(ambient);

    const lightningLight = new THREE.DirectionalLight('#b8d6ff', 0);
    lightningLight.position.set(6, 5, -6);
    scene.add(lightningLight);

    const onKeyDown = (e) => {
      if (e.key === 'w' || e.key === 'ArrowUp') moveStateRef.current.forward = 1;
      if (e.key === 's' || e.key === 'ArrowDown') moveStateRef.current.forward = -1;
      if (e.key === 'a' || e.key === 'ArrowLeft') moveStateRef.current.turn = 1;
      if (e.key === 'd' || e.key === 'ArrowRight') moveStateRef.current.turn = -1;
      if (e.code === 'Space') {
        e.preventDefault();
        flashBoostRef.current = 1.0;
        audioEngine.ensureContext();
        audioEngine.playHorrorCue('flash');
      }
    };
    const onKeyUp = (e) => {
      if (['w', 's', 'ArrowUp', 'ArrowDown'].includes(e.key)) moveStateRef.current.forward = 0;
      if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(e.key)) moveStateRef.current.turn = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const clock = new THREE.Clock();
    let raf = 0;
    let lastStep = 0;
    let lastHeartbeat = 0;
    let nextStorm = 4.5;
    let stormBurst = 0;
    let blackoutUntil = 0;
    let scare1Done = false;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const p = playerRef.current;
      p.yaw += moveStateRef.current.turn * dt * 2.1;
      if (moveStateRef.current.forward !== 0) {
        const speed = 3.5 * dt * moveStateRef.current.forward;
        const nx = p.x - Math.sin(p.yaw) * speed;
        const nz = p.z - Math.cos(p.yaw) * speed;
        const minZ = unlockedRef.current ? -15.2 : -13.1;
        p.x = Math.max(-2.6, Math.min(2.6, nx));
        p.z = Math.max(minZ, Math.min(2.6, nz));
        if (elapsed - lastStep > 0.62) {
          lastStep = elapsed;
          audioEngine.playHorrorCue('creak');
        }
      }

      // Camera shake during intense tension or thunder
      const shake = stormBurst > 0.25 ? (Math.random() - 0.5) * 0.04 : 0;
      camera.position.set(p.x + shake, 1.58 + Math.sin(elapsed * 2.2) * 0.02 + shake, p.z);
      camera.rotation.y = p.yaw;

      // Flashlight aimed straight ahead of player
      flashBoostRef.current = Math.max(0, flashBoostRef.current - dt * 1.4);
      flashlight.position.set(p.x, 1.55, p.z);
      flashTarget.position.set(p.x - Math.sin(p.yaw) * 6, 1.35, p.z - Math.cos(p.yaw) * 6);
      flashlight.intensity = 34 + flashBoostRef.current * 65 + Math.sin(elapsed * 14) * 1.8;

      // Storm lightning flashes & window glow
      if (!unlockedRef.current && elapsed > nextStorm) {
        stormBurst = 1.0;
        nextStorm = elapsed + 7.5 + Math.random() * 4.5;
        audioEngine.playHorrorCue('thunder');
      }
      stormBurst = Math.max(0, stormBurst - dt * 2.6);
      lightningLight.intensity = stormBurst > 0.15 ? stormBurst * 5.2 : 0;
      windowPanes.forEach((w) => {
        w.material.color.set(stormBurst > 0.2 ? '#9cc4ff' : '#26416b');
      });

      // Sconce behavior (blackout during Watch scare, crimson alert at Key!)
      const isBlackout = elapsed < blackoutUntil;
      const isAlert = foundRef.current.length === 3 && !shadowBanishedRef.current && !unlockedRef.current;
      sconceLights.forEach((sl, idx) => {
        if (isBlackout) {
          sl.intensity = 0;
        } else if (isAlert) {
          sl.color.set('#ff293b');
          sl.intensity = 6.5 + Math.sin(elapsed * 10 + idx) * 2.5;
        } else {
          sl.color.set('#ff9a44');
          sl.intensity = 3.2 + Math.sin(elapsed * 8 + idx) * 0.6;
        }
      });

      // Heartbeat pacing based on depth & threat
      if (!unlockedRef.current) {
        const beatInterval = isAlert ? 0.62 : foundRef.current.length >= 2 ? 0.95 : 1.45;
        if (elapsed - lastHeartbeat > beatInterval) {
          lastHeartbeat = elapsed;
          audioEngine.playHorrorCue('heartbeat');
        }
      }

      // Dramatic Shadow Silhouette appearances
      if (!unlockedRef.current) {
        if (foundRef.current.length === 1 && !scare1Done && p.z < -4.5) {
          scare1Done = true;
          shadowFigure.visible = true;
          shadowFigure.position.set(0.3, 0, -10.5);
          audioEngine.playHorrorCue('sting');
          setWhisper('Look ahead in the mist—someone is standing at the end of the corridor!');
          setTension(62);
        } else if (foundRef.current.length === 2 && !isAlert) {
          shadowFigure.visible = stormBurst > 0.1 || Math.sin(elapsed * 2) > 0.7;
          shadowFigure.position.set(-0.9 + Math.sin(elapsed * 1.5) * 0.8, 0, -11.5);
        } else if (isAlert) {
          // Blocks the Attic Door until player flashes their High-Beam!
          shadowFigure.visible = true;
          shadowFigure.position.set(0, 0, -12.6);
          shadowFigure.scale.setScalar(1.06 + Math.sin(elapsed * 8) * 0.04);
          if (flashBoostRef.current > 0.45 && p.z < -8.5) {
            shadowBanishedRef.current = true;
            setShadowBanished(true);
            shadowFigure.visible = false;
            audioEngine.playHorrorCue('slam');
            setTension(40);
            setWhisper('Your bright lantern beam shatters the shadow! Approach the Attic Door now!');
          }
        } else {
          shadowFigure.visible = false;
        }
      } else {
        shadowFigure.visible = false;
      }

      // Clue proximity triggers
      CLUES.forEach((clue, idx) => {
        const dist = Math.hypot(p.x - clue.pos[0], p.z - clue.pos[2]);
        const mesh = clueMeshes[idx].orb;
        mesh.rotation.y = elapsed * 1.6;
        const already = foundRef.current.includes(clue.id);
        mesh.visible = !already;
        if (!already && dist < 1.5) {
          audioEngine.ensureContext();
          audioEngine.playHorrorCue('clue');
          const nextList = [...foundRef.current, clue.id];
          foundRef.current = nextList;
          setFoundClues(nextList);
          setWhisper(clue.drama);

          if (clue.id === 'watch') {
            blackoutUntil = elapsed + 1.1;
            audioEngine.playHorrorCue('slam');
            setTension(48);
          } else if (clue.id === 'mirror') {
            stormBurst = 1.0;
            audioEngine.playHorrorCue('thunder');
            setTension(74);
          } else if (clue.id === 'key') {
            audioEngine.playHorrorCue('sting');
            setTension(95);
          }
        }
      });

      // Attic Door Twist Reveal when all 3 clues found & shadow banished
      if (foundRef.current.length === CLUES.length && shadowBanishedRef.current && p.z < -10.8 && !unlockedRef.current) {
        unlockedRef.current = true;
        setUnlocked(true);
        setTension(0);
        audioEngine.playHorrorCue('warmth');
        setWhisper(
          'The heavy oak door swings open… inside glows a warm Christmas tree! "Even in the darkest night, you carried the light. Merry Christmas."'
        );
      }

      const targetDoorAngle = unlockedRef.current ? -1.45 : 0;
      doorPivot.rotation.y += (targetDoorAngle - doorPivot.rotation.y) * 0.055;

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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const setMove = (forward, turn) => {
    audioEngine.ensureContext();
    moveStateRef.current = { forward, turn };
  };

  const triggerFlashBeam = () => {
    audioEngine.ensureContext();
    flashBoostRef.current = 1.0;
    audioEngine.playHorrorCue('flash');
  };

  const resetMystery = () => {
    playerRef.current = { x: 0, z: 1.8, yaw: 0 };
    foundRef.current = [];
    shadowBanishedRef.current = false;
    unlockedRef.current = false;
    setFoundClues([]);
    setShadowBanished(false);
    setUnlocked(false);
    setTension(25);
    setWhisper('Thunder rumbles outside the dark manor. Sweep your flashlight down the hall and find all 3 clues.');
  };

  return (
    <div className="gift-split-layout">
      <div className="gift-3d-viewport" ref={mountRef} aria-label="3D Midnight Manor Horror Thriller" />

      <div className="gift-control-panel">
        <div className="panel-row-between">
          <strong className="panel-status">
            Clues: {foundClues.length} / 3 · Tension: {tension}%
          </strong>
          <button type="button" className="chip-btn" onClick={resetMystery}>
            Restart
          </button>
        </div>

        <p className="horror-whisper">{whisper}</p>

        <div className="dpad-controls" aria-label="Explore controls">
          <div className="dpad-row">
            <button
              type="button"
              className="chip-btn"
              onPointerDown={() => setMove(1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
            >
              ↑ Walk Forward
            </button>
            <button type="button" className="chip-btn active" onClick={triggerFlashBeam}>
              ⚡ Flash High-Beam
            </button>
          </div>
          <div className="dpad-row">
            <button
              type="button"
              className="chip-btn"
              onPointerDown={() => setMove(0, 1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
            >
              ↺ Turn Left
            </button>
            <button
              type="button"
              className="chip-btn"
              onPointerDown={() => setMove(-1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
            >
              ↓ Step Back
            </button>
            <button
              type="button"
              className="chip-btn"
              onPointerDown={() => setMove(0, -1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
            >
              Turn Right ↻
            </button>
          </div>
          <span className="mono-metric">Keys: W A S D / Arrows + Spacebar to Flash Beam</span>
        </div>
      </div>
    </div>
  );
}
