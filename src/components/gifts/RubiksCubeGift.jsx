import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { updateResponsiveCamera } from '../../three/responsiveCamera';

const PUZZLE_TYPES = [
  { id: '2x2', label: '2×2 Cube', size: 2 },
  { id: '3x3', label: '3×3 Cube', size: 3 },
  { id: '4x4', label: '4×4 Cube', size: 4 },
  { id: '5x5', label: '5×5 Cube', size: 5 },
  { id: 'pyraminx', label: 'Triangle Pyraminx', size: 3 },
];

const CUBE_FACES = [
  { key: 'U', axis: 'y', outerSign: 1, dir: -1 },
  { key: 'D', axis: 'y', outerSign: -1, dir: 1 },
  { key: 'R', axis: 'x', outerSign: 1, dir: -1 },
  { key: 'L', axis: 'x', outerSign: -1, dir: 1 },
  { key: 'F', axis: 'z', outerSign: 1, dir: -1 },
  { key: 'B', axis: 'z', outerSign: -1, dir: 1 },
];

// Exact regular tetrahedron vertices centered at origin (edge length = 2.7)
const TETRA_VERTS = [
  new THREE.Vector3(0, 1.653, 0), // U (Top)
  new THREE.Vector3(-1.35, -0.551, 0.779), // L (Front-Left)
  new THREE.Vector3(1.35, -0.551, 0.779), // R (Front-Right)
  new THREE.Vector3(0, -0.551, -1.559), // B (Back)
];

const PYRA_MOVES = [
  { key: 'U', vertIdx: 0, threshold: 0.05 },
  { key: 'L', vertIdx: 1, threshold: 0.05 },
  { key: 'R', vertIdx: 2, threshold: 0.05 },
  { key: 'B', vertIdx: 3, threshold: 0.05 },
  { key: 'u', vertIdx: 0, threshold: 0.72 },
  { key: 'l', vertIdx: 1, threshold: 0.72 },
  { key: 'r', vertIdx: 2, threshold: 0.72 },
  { key: 'b', vertIdx: 3, threshold: 0.72 },
];

function makeTriangleMesh(a, b, c, material) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function buildTetrahedronPiece(verts, outerFaces, bodyMat, faceMats) {
  const center = new THREE.Vector3()
    .add(verts[0])
    .add(verts[1])
    .add(verts[2])
    .add(verts[3])
    .multiplyScalar(0.25);

  const group = new THREE.Group();
  group.position.copy(center);

  const localVerts = verts.map((v) => v.clone().sub(center).multiplyScalar(0.955));
  const faceDefs = [
    { idx: [1, 2, 0], matIdx: 3 }, // Front (opp B)
    { idx: [2, 3, 0], matIdx: 1 }, // Right (opp L)
    { idx: [3, 1, 0], matIdx: 2 }, // Left (opp R)
    { idx: [1, 3, 2], matIdx: 0 }, // Bottom (opp U)
  ];

  faceDefs.forEach(({ idx, matIdx }) => {
    const a = localVerts[idx[0]];
    const b = localVerts[idx[1]];
    const c = localVerts[idx[2]];
    group.add(makeTriangleMesh(a, b, c, bodyMat));

    if (outerFaces.includes(matIdx)) {
      const fCenter = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
      const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      const sa = a.clone().lerp(fCenter, 0.14).addScaledVector(normal, 0.014);
      const sb = b.clone().lerp(fCenter, 0.14).addScaledVector(normal, 0.014);
      const sc = c.clone().lerp(fCenter, 0.14).addScaledVector(normal, 0.014);
      group.add(makeTriangleMesh(sa, sb, sc, faceMats[matIdx]));
    }
  });

  return group;
}

function buildOctahedronPiece(centerBary, bodyMat, faceMats) {
  // Inner octahedron bridging 4 upward sub-tetrahedra at barycentric sum = 1
  const [i, j, k, l] = centerBary;
  const toWorld = (bi, bj, bk, bl) =>
    new THREE.Vector3()
      .addScaledVector(TETRA_VERTS[0], bi / 3)
      .addScaledVector(TETRA_VERTS[1], bj / 3)
      .addScaledVector(TETRA_VERTS[2], bk / 3)
      .addScaledVector(TETRA_VERTS[3], bl / 3);

  const v = [
    toWorld(i + 1, j + 1, k, l),
    toWorld(i + 1, j, k + 1, l),
    toWorld(i + 1, j, k, l + 1),
    toWorld(i, j + 1, k + 1, l),
    toWorld(i, j + 1, k, l + 1),
    toWorld(i, j, k + 1, l + 1),
  ];

  const center = new THREE.Vector3();
  v.forEach((pt) => center.add(pt));
  center.multiplyScalar(1 / 6);

  const group = new THREE.Group();
  group.position.copy(center);
  const lv = v.map((pt) => pt.clone().sub(center).multiplyScalar(0.955));

  // 8 triangular faces of the octahedron (outward winding)
  const tris = [
    { pts: [0, 3, 1], outerFace: l === 0 ? 3 : -1 },
    { pts: [1, 5, 2], outerFace: j === 0 ? 1 : -1 },
    { pts: [2, 4, 0], outerFace: k === 0 ? 2 : -1 },
    { pts: [3, 4, 5], outerFace: i === 0 ? 0 : -1 },
    { pts: [0, 1, 2], outerFace: -1 },
    { pts: [0, 4, 3], outerFace: -1 },
    { pts: [1, 3, 5], outerFace: -1 },
    { pts: [2, 5, 4], outerFace: -1 },
  ];

  tris.forEach(({ pts, outerFace }) => {
    const a = lv[pts[0]];
    const b = lv[pts[1]];
    const c = lv[pts[2]];
    group.add(makeTriangleMesh(a, b, c, bodyMat));
    if (outerFace >= 0) {
      const fCenter = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
      const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      const sa = a.clone().lerp(fCenter, 0.14).addScaledVector(normal, 0.014);
      const sb = b.clone().lerp(fCenter, 0.14).addScaledVector(normal, 0.014);
      const sc = c.clone().lerp(fCenter, 0.14).addScaledVector(normal, 0.014);
      group.add(makeTriangleMesh(sa, sb, sc, faceMats[outerFace]));
    }
  });

  return group;
}

export default function RubiksCubeGift({ state, onChange }) {
  const mountRef = useRef(null);
  const [puzzleType, setPuzzleType] = useState(state?.puzzleType || '3x3');
  const [movesByPuzzle, setMovesByPuzzle] = useState(() => state?.movesByPuzzle || {});
  const [busy, setBusy] = useState(false);

  const queueRef = useRef([]);
  const busyRef = useRef(false);
  const puzzleRef = useRef(puzzleType);
  puzzleRef.current = puzzleType;
  const movesRef = useRef(movesByPuzzle);
  movesRef.current = movesByPuzzle;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ puzzleType, movesByPuzzle });
  }, [puzzleType, movesByPuzzle]);

  const enqueueMoveRef = useRef(null);
  const currentMoves = movesByPuzzle[puzzleType] || [];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    queueRef.current = [];
    busyRef.current = false;
    setBusy(false);

    const cfg = PUZZLE_TYPES.find((p) => p.id === puzzleType) || PUZZLE_TYPES[1];
    const isPyra = puzzleType === 'pyraminx';
    const N = cfg.size;
    const spacing = 2.85 / N;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#111a28');

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 40);
    updateResponsiveCamera(camera, container, 40, 60);
    camera.position.set(4.5, 3.6, 5.1);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    container.appendChild(renderer.domElement);

    const key = new THREE.DirectionalLight('#fff6e9', 2.2);
    key.position.set(5, 8, 6);
    const fill = new THREE.DirectionalLight('#9ec7ff', 1.25);
    fill.position.set(-5, -2, 4);
    const backRim = new THREE.DirectionalLight('#ffd79c', 1.0);
    backRim.position.set(-3, 5, -6);
    scene.add(key, fill, backRim, new THREE.HemisphereLight('#ffffff', '#222b3a', 1.05));

    const puzzleRoot = new THREE.Group();
    // Clean, steady isometric angle (no auto-rotation)
    puzzleRoot.rotation.set(0.14, isPyra ? -0.32 : -0.42, 0);
    scene.add(puzzleRoot);

    const pivot = new THREE.Group();
    puzzleRoot.add(pivot);

    const blackMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.28, metalness: 0.12 });
    const stickerMats = {
      px: new THREE.MeshStandardMaterial({ color: '#e23139', roughness: 0.16 }),
      nx: new THREE.MeshStandardMaterial({ color: '#f0741d', roughness: 0.16 }),
      py: new THREE.MeshStandardMaterial({ color: '#f7f3ea', roughness: 0.16 }),
      ny: new THREE.MeshStandardMaterial({ color: '#f3cf26', roughness: 0.16 }),
      pz: new THREE.MeshStandardMaterial({ color: '#21a65b', roughness: 0.16 }),
      nz: new THREE.MeshStandardMaterial({ color: '#2569d6', roughness: 0.16 }),
    };

    const pieces = [];

    if (isPyra) {
      const pyraFaceMats = [
        new THREE.MeshStandardMaterial({ color: '#f3cf26', roughness: 0.18, side: THREE.DoubleSide }), // Bottom Yellow
        new THREE.MeshStandardMaterial({ color: '#e23139', roughness: 0.18, side: THREE.DoubleSide }), // Right Red
        new THREE.MeshStandardMaterial({ color: '#2569d6', roughness: 0.18, side: THREE.DoubleSide }), // Left Blue
        new THREE.MeshStandardMaterial({ color: '#21a65b', roughness: 0.18, side: THREE.DoubleSide }), // Front Green
      ];
      const pyraBodyMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.3, side: THREE.DoubleSide });

      // 10 upward sub-tetrahedra
      for (let i = 0; i <= 2; i++) {
        for (let j = 0; j <= 2 - i; j++) {
          for (let k = 0; k <= 2 - i - j; k++) {
            const l = 2 - i - j - k;
            const corners = [
              [i + 1, j, k, l],
              [i, j + 1, k, l],
              [i, j, k + 1, l],
              [i, j, k, l + 1],
            ].map(([bi, bj, bk, bl]) =>
              new THREE.Vector3()
                .addScaledVector(TETRA_VERTS[0], bi / 3)
                .addScaledVector(TETRA_VERTS[1], bj / 3)
                .addScaledVector(TETRA_VERTS[2], bk / 3)
                .addScaledVector(TETRA_VERTS[3], bl / 3)
            );
            const outerFaces = [];
            if (i === 0) outerFaces.push(0);
            if (j === 0) outerFaces.push(1);
            if (k === 0) outerFaces.push(2);
            if (l === 0) outerFaces.push(3);
            const pMesh = buildTetrahedronPiece(corners, outerFaces, pyraBodyMat, pyraFaceMats);
            puzzleRoot.add(pMesh);
            pieces.push(pMesh);
          }
        }
      }

      // 4 center octahedra filling the middle triangles of the 4 faces
      for (let i = 0; i <= 1; i++) {
        for (let j = 0; j <= 1 - i; j++) {
          for (let k = 0; k <= 1 - i - j; k++) {
            const l = 1 - i - j - k;
            const oMesh = buildOctahedronPiece([i, j, k, l], pyraBodyMat, pyraFaceMats);
            puzzleRoot.add(oMesh);
            pieces.push(oMesh);
          }
        }
      }
    } else {
      const offset = (N - 1) / 2;
      const cubieSize = spacing * 0.93;
      const stickerSize = spacing * 0.79;
      const half = cubieSize / 2 + 0.004;

      for (let xi = 0; xi < N; xi++) {
        for (let yi = 0; yi < N; yi++) {
          for (let zi = 0; zi < N; zi++) {
            // Only create surface cubies for speed on 4x4 & 5x5
            if (xi > 0 && xi < N - 1 && yi > 0 && yi < N - 1 && zi > 0 && zi < N - 1) continue;
            const cubie = new THREE.Group();
            cubie.position.set((xi - offset) * spacing, (yi - offset) * spacing, (zi - offset) * spacing);
            cubie.add(new THREE.Mesh(new THREE.BoxGeometry(cubieSize, cubieSize, cubieSize), blackMat));

            const addSticker = (mat, px, py, pz, rx, ry) => {
              const tile = new THREE.Mesh(new THREE.PlaneGeometry(stickerSize, stickerSize), mat);
              tile.position.set(px, py, pz);
              tile.rotation.set(rx, ry, 0);
              cubie.add(tile);
            };

            if (xi === N - 1) addSticker(stickerMats.px, half, 0, 0, 0, Math.PI / 2);
            if (xi === 0) addSticker(stickerMats.nx, -half, 0, 0, 0, -Math.PI / 2);
            if (yi === N - 1) addSticker(stickerMats.py, 0, half, 0, -Math.PI / 2, 0);
            if (yi === 0) addSticker(stickerMats.ny, 0, -half, 0, Math.PI / 2, 0);
            if (zi === N - 1) addSticker(stickerMats.pz, 0, 0, half, 0, 0);
            if (zi === 0) addSticker(stickerMats.nz, 0, 0, -half, 0, Math.PI);

            puzzleRoot.add(cubie);
            pieces.push(cubie);
          }
        }
      }
    }

    const selectLayer = (moveObj) => {
      if (isPyra) {
        const axis = TETRA_VERTS[moveObj.vertIdx].clone().normalize();
        const selected = pieces.filter((p) => p.position.dot(axis) > moveObj.threshold);
        return { axis, selected, targetAngle: moveObj.dir * ((Math.PI * 2) / 3) };
      }
      const layerCoord = moveObj.layerVal * spacing;
      const selected = pieces.filter((p) => Math.abs(p.position[moveObj.axis] - layerCoord) < spacing * 0.35);
      return { axis: moveObj.axis, selected, targetAngle: moveObj.dir * (Math.PI / 2) };
    };

    const snapCubeGrid = (p) => {
      if (isPyra) return;
      const off = (N - 1) / 2;
      const snapCoord = (v) => (Math.round(v / spacing - off) + off) * spacing;
      p.position.set(snapCoord(p.position.x), snapCoord(p.position.y), snapCoord(p.position.z));
    };

    const applyInstantMove = (moveObj) => {
      const { axis, selected, targetAngle } = selectLayer(moveObj);
      pivot.rotation.set(0, 0, 0);
      pivot.quaternion.identity();
      pivot.updateMatrixWorld();
      selected.forEach((p) => pivot.attach(p));
      if (isPyra) {
        pivot.setRotationFromAxisAngle(axis, targetAngle);
      } else {
        pivot.rotation[axis] = targetAngle;
      }
      pivot.updateMatrixWorld();
      selected.forEach((p) => {
        puzzleRoot.attach(p);
        snapCubeGrid(p);
      });
      pivot.rotation.set(0, 0, 0);
      pivot.quaternion.identity();
    };

    // Replay saved moves for this puzzle type on mount
    const savedList = movesRef.current[puzzleType] || [];
    savedList.forEach((m) => applyInstantMove(m));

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
      const { axis, selected, targetAngle } = selectLayer(next);
      pivot.rotation.set(0, 0, 0);
      pivot.quaternion.identity();
      pivot.updateMatrixWorld();
      selected.forEach((p) => pivot.attach(p));
      audioEngine.playCubeTurn();

      if (next.record) {
        setMovesByPuzzle((prev) => ({
          ...prev,
          [puzzleType]: [...(prev[puzzleType] || []), next],
        }));
      }

      activeTurn = {
        axis,
        selected,
        angle: 0,
        absTarget: Math.abs(targetAngle),
        sign: Math.sign(targetAngle),
        speed: next.speed || 7.5,
      };
    };

    enqueueMoveRef.current = (turnList) => {
      queueRef.current.push(...turnList);
      startNextTurn();
    };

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
      puzzleRoot.rotation.y += dx * 0.01;
      puzzleRoot.rotation.x = Math.max(-1.2, Math.min(1.2, puzzleRoot.rotation.x + dy * 0.01));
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
        activeTurn.angle += dt * activeTurn.speed;
        const done = activeTurn.angle >= activeTurn.absTarget;
        const curAngle = (done ? activeTurn.absTarget : activeTurn.angle) * activeTurn.sign;
        if (isPyra) {
          pivot.setRotationFromAxisAngle(activeTurn.axis, curAngle);
        } else {
          pivot.rotation[activeTurn.axis] = curAngle;
        }
        if (done) {
          pivot.updateMatrixWorld();
          activeTurn.selected.forEach((p) => {
            puzzleRoot.attach(p);
            snapCubeGrid(p);
          });
          pivot.rotation.set(0, 0, 0);
          pivot.quaternion.identity();
          activeTurn = null;
          startNextTurn();
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      updateResponsiveCamera(camera, container, 40, 60);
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
  }, [puzzleType]);

  const currentCfg = PUZZLE_TYPES.find((p) => p.id === puzzleType) || PUZZLE_TYPES[1];
  const isPyra = puzzleType === 'pyraminx';

  const buildCubeMove = (faceCfg, inverse = false, innerSlice = false) => {
    const N = currentCfg.size;
    const outerLayer = ((N - 1) / 2) * faceCfg.outerSign;
    const innerLayer = ((N - 3) / 2) * faceCfg.outerSign;
    return {
      key: (innerSlice ? faceCfg.key.toLowerCase() : faceCfg.key) + (inverse ? "'" : ''),
      axis: faceCfg.axis,
      layerVal: innerSlice ? innerLayer : outerLayer,
      dir: inverse ? -faceCfg.dir : faceCfg.dir,
      speed: 7.5,
      record: true,
    };
  };

  const turnPyra = (cfg, inverse = false) => {
    audioEngine.ensureContext();
    enqueueMoveRef.current?.([
      {
        key: cfg.key + (inverse ? "'" : ''),
        vertIdx: cfg.vertIdx,
        threshold: cfg.threshold,
        dir: inverse ? -1 : 1,
        speed: 8.5,
        record: true,
      },
    ]);
  };

  const handleScramble = () => {
    if (busyRef.current) return;
    audioEngine.ensureContext();
    const list = [];
    if (isPyra) {
      for (let i = 0; i < 12; i++) {
        const m = PYRA_MOVES[Math.floor(Math.random() * PYRA_MOVES.length)];
        list.push({
          key: m.key,
          vertIdx: m.vertIdx,
          threshold: m.threshold,
          dir: Math.random() > 0.5 ? 1 : -1,
          speed: 14,
          record: true,
        });
      }
    } else {
      const allowInner = currentCfg.size >= 4;
      for (let i = 0; i < 14; i++) {
        const f = CUBE_FACES[Math.floor(Math.random() * CUBE_FACES.length)];
        const inv = Math.random() > 0.5;
        const inner = allowInner && Math.random() > 0.55;
        const mv = buildCubeMove(f, inv, inner);
        mv.speed = 13.5;
        list.push(mv);
      }
    }
    enqueueMoveRef.current?.(list);
  };

  const handleSolve = () => {
    if (busyRef.current || currentMoves.length === 0) return;
    audioEngine.ensureContext();
    const reverseList = [...currentMoves].reverse().map((m) => ({
      ...m,
      dir: -m.dir,
      speed: 10.5,
      record: false,
    }));
    setMovesByPuzzle((prev) => ({ ...prev, [puzzleType]: [] }));
    enqueueMoveRef.current?.(reverseList);
  };

  return (
    <div className="gift-split-layout">
      <div className="gift-3d-viewport" ref={mountRef} aria-label="Interactive 3D Puzzle Set" />
      <div className="gift-control-panel">
        <div className="chip-grid">
          {PUZZLE_TYPES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip-btn ${puzzleType === p.id ? 'active' : ''}`}
              disabled={busy}
              onClick={() => {
                audioEngine.ensureContext();
                setPuzzleType(p.id);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="panel-row-between">
          <strong className="panel-status">
            {currentMoves.length === 0 ? 'Solved' : `${currentMoves.length} turns from solved`}
          </strong>
          <span className="mono-metric">Drag puzzle to orbit</span>
        </div>

        {isPyra ? (
          <div className="cube-face-controls">
            {PYRA_MOVES.map((m) => (
              <div key={m.key} className="cube-pair">
                <button type="button" className="chip-btn" onClick={() => turnPyra(m, false)}>
                  {m.key}
                </button>
                <button type="button" className="chip-btn" onClick={() => turnPyra(m, true)}>
                  {m.key}′
                </button>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="cube-face-controls">
              {CUBE_FACES.map((f) => (
                <div key={f.key} className="cube-pair">
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      audioEngine.ensureContext();
                      enqueueMoveRef.current?.([buildCubeMove(f, false, false)]);
                    }}
                  >
                    {f.key}
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      audioEngine.ensureContext();
                      enqueueMoveRef.current?.([buildCubeMove(f, true, false)]);
                    }}
                  >
                    {f.key}′
                  </button>
                </div>
              ))}
            </div>
            {currentCfg.size >= 4 && (
              <div className="cube-face-controls">
                {CUBE_FACES.map((f) => (
                  <div key={f.key.toLowerCase()} className="cube-pair">
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => {
                        audioEngine.ensureContext();
                        enqueueMoveRef.current?.([buildCubeMove(f, false, true)]);
                      }}
                    >
                      {f.key.toLowerCase()}
                    </button>
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => {
                        audioEngine.ensureContext();
                        enqueueMoveRef.current?.([buildCubeMove(f, true, true)]);
                      }}
                    >
                      {f.key.toLowerCase()}′
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div className="chip-grid">
          <button type="button" className="chip-btn active" onClick={handleScramble} disabled={busy}>
            Scramble
          </button>
          <button type="button" className="chip-btn active" onClick={handleSolve} disabled={busy || currentMoves.length === 0}>
            Animate Solve
          </button>
        </div>
      </div>
    </div>
  );
}
