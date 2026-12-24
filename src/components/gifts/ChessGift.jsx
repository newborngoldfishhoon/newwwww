import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Chess } from 'chess.js';
import { audioEngine } from '../../utils/audioEngine';
import { getWoodTexture } from '../../utils/proceduralTextures';

const PIECE_VALUES = { p: 1, n: 3, b: 3.2, r: 5, q: 9, k: 100 };

function createStauntonMesh(type, color) {
  const group = new THREE.Group();
  const isWhite = color === 'w';
  const mat = new THREE.MeshStandardMaterial({
    color: isWhite ? '#ffffff' : '#2a374f',
    emissive: isWhite ? '#332c22' : '#121b2b',
    emissiveIntensity: isWhite ? 0.3 : 0.42,
    roughness: isWhite ? 0.2 : 0.16,
    metalness: isWhite ? 0.04 : 0.42,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isWhite ? '#d9b156' : '#c7d3e6',
    emissive: isWhite ? '#3d2c0b' : '#2d3748',
    emissiveIntensity: 0.25,
    roughness: 0.24,
    metalness: 0.8,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 20), mat);
  base.position.y = 0.05;
  group.add(base);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.022, 8, 20), trimMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.105;
  group.add(ring);

  const heights = { p: 0.42, r: 0.5, n: 0.58, b: 0.64, q: 0.76, k: 0.86 };
  const h = heights[type] || 0.45;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, h, 16), mat);
  stem.position.y = 0.1 + h / 2;
  group.add(stem);

  if (type === 'p') {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), mat);
    head.position.y = 0.1 + h + 0.08;
    group.add(head);
  } else if (type === 'r') {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.16, 14), mat);
    turret.position.y = 0.1 + h + 0.06;
    group.add(turret);
  } else if (type === 'n') {
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.28), mat);
    snout.position.set(0, 0.1 + h + 0.08, isWhite ? -0.05 : 0.05);
    snout.rotation.x = isWhite ? -0.35 : 0.35;
    group.add(snout);
  } else if (type === 'b') {
    const mitre = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 14), mat);
    mitre.position.y = 0.1 + h + 0.1;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mat);
    tip.position.y = 0.1 + h + 0.23;
    group.add(mitre, tip);
  } else if (type === 'q') {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.038, 8, 16), mat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.1 + h + 0.05;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), mat);
    orb.position.y = 0.1 + h + 0.12;
    group.add(crown, orb);
  } else if (type === 'k') {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.12, 16), mat);
    collar.position.y = 0.1 + h + 0.04;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), mat);
    crossV.position.y = 0.1 + h + 0.18;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.05), mat);
    crossH.position.y = 0.1 + h + 0.21;
    group.add(collar, crossV, crossH);
  }

  return group;
}

export default function ChessGift({ state, onChange }) {
  const mountRef = useRef(null);
  const chessRef = useRef(null);
  if (!chessRef.current) {
    const g = new Chess();
    if (state?.pgn) {
      try {
        g.loadPgn(state.pgn);
      } catch {
        if (state?.fen) g.load(state.fen);
      }
    } else if (state?.fen) {
      try {
        g.load(state.fen);
      } catch {
        // default start position
      }
    }
    chessRef.current = g;
  }

  const [fen, setFen] = useState(chessRef.current.fen());
  const [selectedSq, setSelectedSq] = useState(null);
  const [legalTargets, setLegalTargets] = useState([]);
  const [vsAI, setVsAI] = useState(state?.vsAI ?? true);
  const [flipped, setFlipped] = useState(false);

  const selectedRef = useRef(selectedSq);
  selectedRef.current = selectedSq;
  const legalRef = useRef(legalTargets);
  legalRef.current = legalTargets;
  const vsAIRef = useRef(vsAI);
  vsAIRef.current = vsAI;
  const flippedRef = useRef(flipped);
  flippedRef.current = flipped;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ fen, pgn: chessRef.current.pgn(), vsAI });
  }, [fen, vsAI]);

  const statusText = useMemo(() => {
    const game = chessRef.current;
    if (game.isCheckmate()) return `Checkmate · ${game.turn() === 'w' ? 'Black' : 'White'} wins!`;
    if (game.isDraw()) return 'Draw';
    const turn = game.turn() === 'w' ? 'White' : 'Black';
    return game.inCheck() ? `${turn} is in check` : `${turn} to move`;
  }, [fen]);

  const syncPiecesRef = useRef(null);

  const performAIMove = () => {
    const game = chessRef.current;
    if (!vsAIRef.current || game.isGameOver() || game.turn() !== 'b') return;
    const moves = game.moves({ verbose: true });
    if (!moves.length) return;
    // Smart greedy + center preference AI
    moves.sort((a, b) => {
      const scoreA = (a.captured ? PIECE_VALUES[a.captured] * 10 : 0) + (a.san.includes('+') ? 3 : 0);
      const scoreB = (b.captured ? PIECE_VALUES[b.captured] * 10 : 0) + (b.san.includes('+') ? 3 : 0);
      return scoreB - scoreA;
    });
    const topPool = moves.slice(0, Math.min(3, moves.length));
    const chosen = topPool[Math.floor(Math.random() * topPool.length)];
    window.setTimeout(() => {
      if (chessRef.current.turn() !== 'b' || chessRef.current.isGameOver()) return;
      const move = chessRef.current.move({ from: chosen.from, to: chosen.to, promotion: 'q' });
      if (move) {
        audioEngine.playWoodMove(Boolean(move.captured));
        setFen(chessRef.current.fen());
        syncPiecesRef.current?.();
      }
    }, 480);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#222c3e');

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 60);
    camera.position.set(0, 7.6, 6.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.38;
    container.appendChild(renderer.domElement);

    // Bright 3-point lighting so every square & every piece pops clearly
    const key = new THREE.DirectionalLight('#fff8eb', 2.3);
    key.position.set(-4, 12, 7);
    const frontFill = new THREE.DirectionalLight('#ffe4c4', 1.25);
    frontFill.position.set(0, 6, 9);
    const rim = new THREE.DirectionalLight('#cde2ff', 1.45);
    rim.position.set(5, 8, -7);
    const fill = new THREE.HemisphereLight('#ffffff', '#4f3a2c', 1.5);
    scene.add(key, frontFill, rim, fill);

    // Warm oak outer board frame
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.35, 7.2),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#8f5936', roughness: 0.4 })
    );
    boardFrame.position.y = -0.18;
    scene.add(boardFrame);

    // High-contrast light ivory & warm caramel-oak squares
    const lightSqMat = new THREE.MeshStandardMaterial({ color: '#f7edd6', roughness: 0.42 });
    const darkSqMat = new THREE.MeshStandardMaterial({ color: '#a36b41', roughness: 0.46 });

    const squareMeshes = [];
    const highlightRings = {};
    const squareSize = 0.8;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sqName = `${'abcdefgh'[c]}${8 - r}`;
        const x = (c - 3.5) * squareSize;
        const z = (r - 3.5) * squareSize;
        const sq = new THREE.Mesh(
          new THREE.BoxGeometry(squareSize, 0.04, squareSize),
          (r + c) % 2 === 0 ? lightSqMat : darkSqMat
        );
        sq.position.set(x, 0, z);
        sq.userData.square = sqName;
        scene.add(sq);
        squareMeshes.push(sq);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.18, 0.3, 24),
          new THREE.MeshBasicMaterial({ color: '#ffd166', side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 0.03, z);
        ring.visible = false;
        scene.add(ring);
        highlightRings[sqName] = ring;
      }
    }

    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);

    const rebuildPieces = () => {
      while (piecesGroup.children.length) {
        piecesGroup.remove(piecesGroup.children[0]);
      }
      const board = chessRef.current.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (!piece) continue;
          const mesh = createStauntonMesh(piece.type, piece.color);
          const x = (c - 3.5) * squareSize;
          const z = (r - 3.5) * squareSize;
          mesh.position.set(x, 0.02, z);
          mesh.userData.square = `${'abcdefgh'[c]}${8 - r}`;
          mesh.traverse((child) => {
            child.userData.square = mesh.userData.square;
          });
          piecesGroup.add(mesh);
        }
      }
    };
    rebuildPieces();
    syncPiecesRef.current = rebuildPieces;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handleBoardClick = (ev) => {
      audioEngine.ensureContext();
      const game = chessRef.current;
      if (game.isGameOver()) return;
      if (vsAIRef.current && game.turn() === 'b') return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects([...piecesGroup.children, ...squareMeshes], true);
      if (!hits.length) return;
      const sq = hits[0].object.userData.square;
      if (!sq) return;

      const currentSel = selectedRef.current;
      if (currentSel && legalRef.current.includes(sq)) {
        const move = game.move({ from: currentSel, to: sq, promotion: 'q' });
        if (move) {
          audioEngine.playWoodMove(Boolean(move.captured));
          setSelectedSq(null);
          setLegalTargets([]);
          setFen(game.fen());
          rebuildPieces();
          performAIMove();
          return;
        }
      }

      const pieceOnSq = game.get(sq);
      if (pieceOnSq && pieceOnSq.color === game.turn()) {
        const moves = game.moves({ square: sq, verbose: true }).map((m) => m.to);
        setSelectedSq(sq);
        setLegalTargets(moves);
      } else {
        setSelectedSq(null);
        setLegalTargets([]);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handleBoardClick);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const targetZ = flippedRef.current ? -6.6 : 6.6;
      camera.position.z += (targetZ - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);

      Object.entries(highlightRings).forEach(([sqName, ring]) => {
        ring.visible = sqName === selectedRef.current || legalRef.current.includes(sqName);
        if (sqName === selectedRef.current) {
          ring.material.color.set('#5eead4');
        } else {
          ring.material.color.set('#ffd166');
        }
      });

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
      renderer.domElement.removeEventListener('pointerdown', handleBoardClick);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleReset = () => {
    chessRef.current.reset();
    setSelectedSq(null);
    setLegalTargets([]);
    setFen(chessRef.current.fen());
    syncPiecesRef.current?.();
  };

  const handleUndo = () => {
    chessRef.current.undo();
    if (vsAI && chessRef.current.turn() === 'b') chessRef.current.undo();
    setSelectedSq(null);
    setLegalTargets([]);
    setFen(chessRef.current.fen());
    syncPiecesRef.current?.();
  };

  const history = chessRef.current.history();

  return (
    <div className="gift-split-layout">
      <div className="gift-3d-viewport" ref={mountRef} aria-label="Playable 3D Wooden Chessboard" />
      <div className="gift-control-panel">
        <div className="panel-row-between">
          <strong className="panel-status">{statusText}</strong>
          <button type="button" className="chip-btn" onClick={() => setFlipped((f) => !f)}>
            Flip View
          </button>
        </div>

        <div className="chip-grid">
          <button type="button" className={`chip-btn ${vsAI ? 'active' : ''}`} onClick={() => setVsAI(true)}>
            vs. Santa AI
          </button>
          <button type="button" className={`chip-btn ${!vsAI ? 'active' : ''}`} onClick={() => setVsAI(false)}>
            2-Player Pass
          </button>
          <button type="button" className="chip-btn" onClick={handleUndo} disabled={!history.length}>
            Undo
          </button>
          <button type="button" className="chip-btn" onClick={handleReset}>
            New Game
          </button>
        </div>

        <div className="move-log">
          <span>Move History</span>
          <div className="move-list">
            {history.length === 0
              ? 'Tap any white piece on the 3D wooden board to begin.'
              : history.map((m, idx) => (
                  <span key={idx} className="move-pill">
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                    {m}
                  </span>
                ))}
          </div>
        </div>
      </div>
    </div>
  );
}
