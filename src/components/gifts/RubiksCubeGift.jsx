import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';

const FACES = [
  { key: 'U', axis: 'y', layer: 1, dir: -1 },
  { key: 'D', axis: 'y', layer: -1, dir: 1 },
  { key: 'R', axis: 'x', layer: 1, dir: -1 },
  { key: 'L', axis: 'x', layer: -1, dir: 1 },
  { key: 'F', axis: 'z', layer: 1, dir: -1 },
  { key: 'B', axis: 'z', layer: -1, dir: 1 },
];

export default function RubiksCubeGift({ state, onChange }) {
  const mountRef = useRef(null);
  const [moves, setMoves] = useState(() => state?.moves || []);
  const [busy, setBusy] = useState(false);

  const queueRef = useRef([]);
  const busyRef = useRef(false);
  const movesRef = useRef(moves);
  movesRef.current = moves;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ moves });
  }, [moves]);

  const enqueueMoveRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c131d');

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 40);
    camera.position.set(4.6, 3.8, 5.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const key = new THREE.DirectionalLight('#fff5e6', 2.0);
    key.position.set(5, 8, 6);
    const fill = new THREE.DirectionalLight('#8ab8ff', 0.9);
    fill.position.set(-5, -3, -4);
    scene.add(key, fill, new THREE.HemisphereLight('#ffffff', '#1b2230', 0.85));

    const cubeRoot = new THREE.Group();
    scene.add(cubeRoot);

    const pivot = new THREE.Group();
    cubeRoot.add(pivot);

    const blackMat = new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.28, metalness: 0.1 });
    const stickerMats = {
      px: new THREE.MeshStandardMaterial({ color: '#d42c33', roughness: 0.18 }), // Right Red
      nx: new THREE.MeshStandardMaterial({ color: '#e66c1c', roughness: 0.18 }), // Left Orange
      py: new THREE.MeshStandardMaterial({ color: '#f3efe4', roughness: 0.18 }), // Up White
      ny: new THREE.MeshStandardMaterial({ color: '#f0ca28', roughness: 0.18 }), // Down Yellow
      pz: new THREE.MeshStandardMaterial({ color: '#219453', roughness: 0.18 }), // Front Green
      nz: new THREE.MeshStandardMaterial({ color: '#2160c2', roughness: 0.18 }), // Back Blue
    };

    const cubies = [];
    const spacing = 0.96;
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const cubie = new THREE.Group();
          cubie.position.set(x * spacing, y * spacing, z * spacing);

          const core = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), blackMat);
          cubie.add(core);

          const addSticker = (mat, px, py, pz, rx, ry) => {
            const tile = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), mat);
            tile.position.set(px, py, pz);
            tile.rotation.set(rx, ry, 0);
            cubie.add(tile);
          };

          if (x === 1) addSticker(stickerMats.px, 0.455, 0, 0, 0, Math.PI / 2);
          if (x === -1) addSticker(stickerMats.nx, -0.455, 0, 0, 0, -Math.PI / 2);
          if (y === 1) addSticker(stickerMats.py, 0, 0.455, 0, -Math.PI / 2, 0);
          if (y === -1) addSticker(stickerMats.ny, 0, -0.455, 0, Math.PI / 2, 0);
          if (z === 1) addSticker(stickerMats.pz, 0, 0, 0.455, 0, 0);
          if (z === -1) addSticker(stickerMats.nz, 0, 0, -0.455, 0, Math.PI);

          cubeRoot.add(cubie);
          cubies.push(cubie);
        }
      }
    }

    // Helper to apply instant rotation (for restoring persisted state)
    const applyInstantMove = (moveObj) => {
      const { axis, layer, dir } = moveObj;
      const targetPos = layer * spacing;
      const selected = cubies.filter((c) => Math.abs(c.position[axis] - targetPos) < 0.25);
      pivot.rotation.set(0, 0, 0);
      pivot.updateMatrixWorld();
      selected.forEach((c) => pivot.attach(c));
      pivot.rotation[axis] = dir * (Math.PI / 2);
      pivot.updateMatrixWorld();
      selected.forEach((c) => {
        cubeRoot.attach(c);
        c.position.set(
          Math.round(c.position.x / spacing) * spacing,
          Math.round(c.position.y / spacing) * spacing,
          Math.round(c.position.z / spacing) * spacing
        );
      });
      pivot.rotation.set(0, 0, 0);
    };

    // Replay saved moves instantly on mount
    movesRef.current.forEach((m) => applyInstantMove(m));

    // Animated turn state
    let activeTurn = null;

    const startNextTurn = () => {
      if (activeTurn || queueRef.current.length === 0) {
        if (!activeTurn && queueRef.current.length === 0) {
          busyRef.current = false;
          setBusy(false);
        }
        return;
      }
      busyRef.current = true;
      setBusy(true);
      const next = queueRef.current.shift();
      const { axis, layer, dir, speed = 7.5, record = true } = next;
      const targetPos = layer * spacing;
      const selected = cubies.filter((c) => Math.abs(c.position[axis] - targetPos) < 0.25);
      pivot.rotation.set(0, 0, 0);
      pivot.updateMatrixWorld();
      selected.forEach((c) => pivot.attach(c));
      audioEngine.playCubeTurn();

      if (record) {
        setMoves((prev) => [...prev, { key: next.key, axis, layer, dir }]);
      }

      activeTurn = {
        axis,
        dir,
        selected,
        angle: 0,
        targetAngle: dir * (Math.PI / 2),
        speed,
      };
    };

    enqueueMoveRef.current = (turnList) => {
      queueRef.current.push(...turnList);
      startNextTurn();
    };

    // Smooth orbit drag rotation
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      cubeRoot.rotation.y += dx * 0.01;
      cubeRoot.rotation.x = Math.max(-1.1, Math.min(1.1, cubeRoot.rotation.x + dy * 0.01));
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (activeTurn) {
        const step = dt * activeTurn.speed;
        activeTurn.angle += step;
        const done = activeTurn.angle >= Math.PI / 2;
        pivot.rotation[activeTurn.axis] = done ? activeTurn.targetAngle : activeTurn.dir * activeTurn.angle;
        if (done) {
          pivot.updateMatrixWorld();
          activeTurn.selected.forEach((c) => {
            cubeRoot.attach(c);
            c.position.set(
              Math.round(c.position.x / spacing) * spacing,
              Math.round(c.position.y / spacing) * spacing,
              Math.round(c.position.z / spacing) * spacing
            );
          });
          pivot.rotation.set(0, 0, 0);
          activeTurn = null;
          startNextTurn();
        }
      } else if (!dragging) {
        cubeRoot.rotation.y += dt * 0.14;
      }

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
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const turnFace = (faceCfg, inverse = false) => {
    audioEngine.ensureContext();
    enqueueMoveRef.current?.([
      {
        key: faceCfg.key + (inverse ? "'" : ''),
        axis: faceCfg.axis,
        layer: faceCfg.layer,
        dir: inverse ? -faceCfg.dir : faceCfg.dir,
        speed: 7.5,
        record: true,
      },
    ]);
  };

  const handleScramble = () => {
    if (busyRef.current) return;
    audioEngine.ensureContext();
    const list = [];
    for (let i = 0; i < 12; i++) {
      const f = FACES[Math.floor(Math.random() * FACES.length)];
      const inv = Math.random() > 0.5;
      list.push({
        key: f.key + (inv ? "'" : ''),
        axis: f.axis,
        layer: f.layer,
        dir: inv ? -f.dir : f.dir,
        speed: 13,
        record: true,
      });
    }
    enqueueMoveRef.current?.(list);
  };

  const handleSolve = () => {
    if (busyRef.current || movesRef.current.length === 0) return;
    audioEngine.ensureContext();
    const reverseList = [...movesRef.current].reverse().map((m) => ({
      key: m.key,
      axis: m.axis,
      layer: m.layer,
      dir: -m.dir,
      speed: 10.5,
      record: false,
    }));
    setMoves([]);
    enqueueMoveRef.current?.(reverseList);
  };

  return (
    <div className="gift-split-layout">
      <div className="gift-3d-viewport" ref={mountRef} aria-label="Interactive 3D Rubik's Cube" />
      <div className="gift-control-panel">
        <div className="panel-row-between">
          <strong className="panel-status">{moves.length === 0 ? 'Solved' : `${moves.length} turns from solved`}</strong>
          <span className="mono-metric">Drag cube to orbit</span>
        </div>

        <div className="cube-face-controls">
          {FACES.map((f) => (
            <div key={f.key} className="cube-pair">
              <button type="button" className="chip-btn" onClick={() => turnFace(f, false)}>
                {f.key}
              </button>
              <button type="button" className="chip-btn" onClick={() => turnFace(f, true)}>
                {f.key}′
              </button>
            </div>
          ))}
        </div>

        <div className="chip-grid">
          <button type="button" className="chip-btn active" onClick={handleScramble} disabled={busy}>
            Scramble
          </button>
          <button type="button" className="chip-btn active" onClick={handleSolve} disabled={busy || moves.length === 0}>
            Animate Solve
          </button>
        </div>
      </div>
    </div>
  );
}
