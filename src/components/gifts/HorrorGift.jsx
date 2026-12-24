import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getWoodTexture } from '../../utils/proceduralTextures';

const CLUES = [
  { id: 'watch', name: 'Silver Pocket Watch', pos: [-2.4, 0.9, -2.5], note: 'Stopped at 11:59… something is still ticking softly.' },
  { id: 'mirror', name: 'Frost-Covered Mirror', pos: [2.4, 1.3, -6.5], note: 'Through the frost, warm breath traces: "Keep walking forward."' },
  { id: 'key', name: 'Brass Attic Key', pos: [-2.1, 0.85, -10.5], note: 'Heavy and warm to the touch. It fits the locked attic door ahead.' },
];

export default function HorrorGift({ state, onChange }) {
  const mountRef = useRef(null);
  const [foundClues, setFoundClues] = useState(() => state?.foundClues || []);
  const [unlocked, setUnlocked] = useState(Boolean(state?.unlocked));
  const [whisper, setWhisper] = useState('A cold draft drifts down the dark hallway. Raise your lantern and explore.');

  const playerRef = useRef({ x: 0, z: 1.5, yaw: 0 });
  const moveStateRef = useRef({ forward: 0, turn: 0 });
  const foundRef = useRef(foundClues);
  foundRef.current = foundClues;
  const unlockedRef = useRef(unlocked);
  unlockedRef.current = unlocked;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ foundClues, unlocked });
  }, [foundClues, unlocked]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#04060a');
    scene.fog = new THREE.FogExp2('#05080d', 0.14);

    const camera = new THREE.PerspectiveCamera(58, container.clientWidth / container.clientHeight, 0.1, 45);
    camera.position.set(0, 1.55, 1.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    // Dark corridor floorboards & walls
    const floorMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#2b1c15', roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.92 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 22), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -6.5);
    scene.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 22), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 3.6, -6.5);
    scene.add(ceiling);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.8), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.4, 1.8, -6.5);
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.8), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.4, 1.8, -6.5);
    scene.add(leftWall, rightWall);

    // Attic Door at z = -14.2
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.9, 0, -14.2);
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 2.75, 0.14),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('mahogany'), color: '#3b1d18', roughness: 0.65 })
    );
    doorMesh.position.set(0.9, 1.375, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshStandardMaterial({ color: '#dfb65c', metalness: 0.9 }));
    knob.position.set(1.58, 1.25, 0.1);
    doorPivot.add(doorMesh, knob);
    scene.add(doorPivot);

    // Secret heartwarming Christmas Tree sanctuary behind the attic door!
    const sanctuary = new THREE.Group();
    sanctuary.position.set(0, 0, -16.4);
    const treeMat = new THREE.MeshStandardMaterial({ color: '#1b4a30', roughness: 0.8 });
    for (let t = 0; t < 4; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95 - t * 0.18, 0.95, 12), treeMat);
      cone.position.y = 0.75 + t * 0.62;
      sanctuary.add(cone);
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#ffe588' }));
    star.position.y = 3.15;
    const warmSanctuaryLight = new THREE.PointLight('#ffcf78', 8, 9);
    warmSanctuaryLight.position.set(0, 1.9, 0.8);
    sanctuary.add(star, warmSanctuaryLight);
    scene.add(sanctuary);

    // Glowing 3D Clue Pedestals along the corridor
    const clueMeshes = CLUES.map((clue) => {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.8, 14),
        new THREE.MeshStandardMaterial({ color: '#2b2421', roughness: 0.7 })
      );
      ped.position.set(clue.pos[0], 0.4, clue.pos[2]);
      scene.add(ped);

      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 1),
        new THREE.MeshStandardMaterial({
          color: '#ffda83',
          emissive: '#ff9d3b',
          emissiveIntensity: 1.4,
          roughness: 0.2,
        })
      );
      orb.position.set(...clue.pos);
      scene.add(orb);
      return { id: clue.id, orb };
    });

    // Flickering player lantern light
    const lantern = new THREE.PointLight('#ffc87c', 7.5, 11);
    scene.add(lantern);
    const ambient = new THREE.AmbientLight('#141c2b', 0.45);
    scene.add(ambient);

    const onKeyDown = (e) => {
      if (e.key === 'w' || e.key === 'ArrowUp') moveStateRef.current.forward = 1;
      if (e.key === 's' || e.key === 'ArrowDown') moveStateRef.current.forward = -1;
      if (e.key === 'a' || e.key === 'ArrowLeft') moveStateRef.current.turn = 1;
      if (e.key === 'd' || e.key === 'ArrowRight') moveStateRef.current.turn = -1;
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

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const p = playerRef.current;
      p.yaw += moveStateRef.current.turn * dt * 2.1;
      if (moveStateRef.current.forward !== 0) {
        const speed = 3.2 * dt * moveStateRef.current.forward;
        const nx = p.x - Math.sin(p.yaw) * speed;
        const nz = p.z - Math.cos(p.yaw) * speed;
        const minZ = unlockedRef.current ? -15.0 : -13.3;
        p.x = Math.max(-2.6, Math.min(2.6, nx));
        p.z = Math.max(minZ, Math.min(2.6, nz));
        if (elapsed - lastStep > 0.7) {
          lastStep = elapsed;
          audioEngine.playHorrorCue('creak');
        }
      }

      camera.position.set(p.x, 1.55 + Math.sin(elapsed * 2) * 0.015, p.z);
      camera.rotation.y = p.yaw;

      lantern.position.set(p.x, 1.65, p.z);
      lantern.intensity = 7.2 + Math.sin(elapsed * 12) * 0.7;

      // Clue proximity check
      CLUES.forEach((clue, idx) => {
        const dist = Math.hypot(p.x - clue.pos[0], p.z - clue.pos[2]);
        const mesh = clueMeshes[idx].orb;
        mesh.rotation.y = elapsed * 1.4;
        const already = foundRef.current.includes(clue.id);
        mesh.visible = !already;
        if (!already && dist < 1.35) {
          audioEngine.ensureContext();
          audioEngine.playHorrorCue('clue');
          setFoundClues((prev) => (prev.includes(clue.id) ? prev : [...prev, clue.id]));
          setWhisper(`${clue.name}: ${clue.note}`);
        }
      });

      // Door unlock animation when all 3 clues found and near door
      if (foundRef.current.length === CLUES.length && p.z < -11.5 && !unlockedRef.current) {
        audioEngine.playHorrorCue('warmth');
        setUnlocked(true);
        setWhisper('The attic door swings open… inside glows a quiet Christmas tree: "Even in the darkest rooms, you are never alone."');
      }

      const targetDoorAngle = unlockedRef.current ? -1.45 : 0;
      doorPivot.rotation.y += (targetDoorAngle - doorPivot.rotation.y) * 0.06;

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

  const resetMystery = () => {
    playerRef.current = { x: 0, z: 1.5, yaw: 0 };
    setFoundClues([]);
    setUnlocked(false);
    setWhisper('A cold draft drifts down the dark hallway. Raise your lantern and explore.');
  };

  return (
    <div className="gift-split-layout">
      <div className="gift-3d-viewport" ref={mountRef} aria-label="3D Midnight Mystery Hallway" />

      <div className="gift-control-panel">
        <div className="panel-row-between">
          <strong className="panel-status">Clues Found: {foundClues.length} / 3</strong>
          <button type="button" className="chip-btn" onClick={resetMystery}>
            Restart
          </button>
        </div>

        <p className="horror-whisper">{whisper}</p>

        <div className="dpad-controls" aria-label="Explore controls">
          <button
            type="button"
            className="chip-btn"
            onPointerDown={() => setMove(1, 0)}
            onPointerUp={() => setMove(0, 0)}
            onPointerLeave={() => setMove(0, 0)}
          >
            ↑ Walk Forward
          </button>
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
          <span className="mono-metric">Tip: You can also use W A S D or Arrow keys</span>
        </div>
      </div>
    </div>
  );
}
