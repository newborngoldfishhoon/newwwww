import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getVelvetTexture, getWoodTexture } from '../../utils/proceduralTextures';
import PenguinReward3D from './mystery/PenguinReward3D';

function makeClockCanvasTex(hour, min) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8edd2';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#75501b';
  ctx.lineWidth = 8;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.fillStyle = '#2d1e10';
    ctx.beginPath();
    ctx.arc(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hour hand
  const ha = ((hour % 12) + min / 60) * (Math.PI / 6);
  ctx.strokeStyle = '#1e140b';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.sin(ha) * 62, 128 - Math.cos(ha) * 62);
  ctx.stroke();

  // Minute hand
  const ma = min * (Math.PI / 30);
  ctx.strokeStyle = '#8f1826';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.sin(ma) * 90, 128 - Math.cos(ma) * 90);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWallSymbolTex(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1412';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#ffda85';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSymbolIconTex(symbol, bg) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = '#e6c06e';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 112, 240);
  ctx.fillStyle = '#fff5db';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function HorrorGift({ state, onChange }) {
  const mountRef = useRef(null);
  const [stage, setStage] = useState(state?.stage || 'explore'); // explore | chase | reward
  const [ghostFlash, setGhostFlash] = useState(false);
  const [crimsonAlert, setCrimsonAlert] = useState(false);
  const [hiding, setHiding] = useState(false);

  const playerRef = useRef({ x: 0, z: 2.0, yaw: 0 });
  const moveRef = useRef({ forward: 0, turn: 0 });
  const hidingRef = useRef(false);
  hidingRef.current = hiding;
  const stageRef = useRef(stage);
  stageRef.current = stage;

  const progressRef = useRef({
    paintingSlid: Boolean(state?.paintingSlid),
    rugPulled: Boolean(state?.rugPulled),
    hasKey: Boolean(state?.hasKey),
    musicBoxOpen: Boolean(state?.musicBoxOpen),
    bookOrder: state?.bookOrder || [2, 0, 3, 1], // target: [0, 1, 2, 3]
    pickedBook: null,
    booksSolved: Boolean(state?.booksSolved),
    clockStep: state?.clockStep || 0, // 0->1->2->3 (3 = 11:45)
    mirrorWipes: state?.mirrorWipes || 0, // 0->3 (3 = cleared revealing 1225)
    padDigits: state?.padDigits || [0, 0, 0, 0], // target [1, 2, 2, 5]
    chaseZ: -28,
    wraithGap: 14,
  });

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const saveProgress = () => {
    const p = progressRef.current;
    onChangeRef.current?.({
      stage: stageRef.current,
      paintingSlid: p.paintingSlid,
      rugPulled: p.rugPulled,
      hasKey: p.hasKey,
      musicBoxOpen: p.musicBoxOpen,
      bookOrder: p.bookOrder,
      booksSolved: p.booksSolved,
      clockStep: p.clockStep,
      mirrorWipes: p.mirrorWipes,
      padDigits: p.padDigits,
    });
  };

  useEffect(() => {
    if (stage === 'reward') return undefined;
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b14');
    scene.fog = new THREE.FogExp2('#070b14', 0.04);

    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 80);
    camera.position.set(playerRef.current.x, 1.58, playerRef.current.z);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    const floorMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#5c3d28', roughness: 0.72 });
    const runnerMat = new THREE.MeshStandardMaterial({ map: getVelvetTexture('#661722'), roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#2b3342', roughness: 0.82 });
    const woodTrim = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#452a1b', roughness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#eec568', emissive: '#593d08', emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.25 });

    // 4-Zone 3D Mansion Hall (z from +4 to -58)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 66), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -28);
    scene.add(floor);

    const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 60), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.015, -28);
    scene.add(runner);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 66), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 3.85, -28);
    scene.add(ceiling);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(66, 3.9), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.6, 1.9, -28);
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(66, 3.9), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.6, 1.9, -28);
    scene.add(leftWall, rightWall);

    const windows = [];
    for (let z = 1; z >= -55; z -= 5) {
      const beamL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.85, 0.28), woodTrim);
      beamL.position.set(-3.45, 1.9, z);
      const beamR = beamL.clone();
      beamR.position.x = 3.45;
      scene.add(beamL, beamR);

      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.1), new THREE.MeshBasicMaterial({ color: '#2b4775' }));
      win.rotation.y = -Math.PI / 2;
      win.position.set(3.52, 2.0, z - 2.3);
      scene.add(win);
      windows.push(win);
    }

    const clickables = [];
    const register = (mesh, id, payload) => {
      mesh.userData.interactId = id;
      mesh.userData.payload = payload;
      mesh.traverse((c) => {
        c.userData.interactId = id;
        c.userData.payload = payload;
      });
      clickables.push(mesh);
    };

    // --- ROOM 1: FOYER (z = +2 to -7.5) ---
    const painting = new THREE.Group();
    painting.position.set(-3.48, 1.95, -1.8);
    painting.rotation.x = 0.14;
    painting.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 1.05), goldMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.12, 0.84), new THREE.MeshStandardMaterial({ color: '#422621' }))
    );
    register(painting, 'painting');
    scene.add(painting);

    const clueTime = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.42), new THREE.MeshBasicMaterial({ map: makeWallSymbolTex('11:45') }));
    clueTime.rotation.y = Math.PI / 2;
    clueTime.position.set(-3.55, 1.95, -1.8);
    scene.add(clueTime);

    const rug = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 2.3), new THREE.MeshStandardMaterial({ color: '#9c1c2e', roughness: 0.85 }));
    rug.position.set(1.0, 0.03, -2.8);
    register(rug, 'rug');
    scene.add(rug);

    const keyMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.04, 10, 20),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', emissive: '#94a3b8', emissiveIntensity: 1.0, metalness: 0.9 })
    );
    keyMesh.rotation.x = Math.PI / 2;
    keyMesh.position.set(1.15, 0.08, -2.8);
    register(keyMesh, 'key');
    scene.add(keyMesh);

    const table = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), woodTrim);
    table.position.set(2.3, 0.425, -4.6);
    const musicBox = new THREE.Group();
    musicBox.position.set(2.3, 0.95, -4.6);
    const mbBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.4), goldMat);
    const mbLidPivot = new THREE.Group();
    mbLidPivot.position.set(0, 0.12, -0.2);
    const mbLid = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.42), goldMat);
    mbLid.position.set(0, 0.03, 0.2);
    mbLidPivot.add(mbLid);
    musicBox.add(mbBase, mbLidPivot);
    register(musicBox, 'musicBox');
    scene.add(table, musicBox);

    const libDoorPivot = new THREE.Group();
    libDoorPivot.position.set(-1.1, 0, -7.5);
    const libDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.1, 0.18), woodTrim);
    libDoor.position.set(1.1, 1.55, 0);
    libDoorPivot.add(libDoor);
    scene.add(libDoorPivot);

    // --- ROOM 2: LIBRARY — PURE 3D ANIMATED BOOKS ON SHELF (NO TEXT MODAL!) ---
    const shelfUnit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 3.6), woodTrim);
    shelfUnit.position.set(-3.15, 1.4, -12.2);
    scene.add(shelfUnit);

    const bookMeta = [
      { sym: '❄', col: '#3b82f6' },
      { sym: '♥', col: '#e11d48' },
      { sym: '★', col: '#a855f7' },
      { sym: '🔔', col: '#eab308' },
    ];
    // Carved golden symbol plaques above the bookshelf showing target order ❄ ♥ ★ 🔔
    bookMeta.forEach((bm, idx) => {
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.48),
        new THREE.MeshBasicMaterial({ map: makeSymbolIconTex(bm.sym, '#1b1412') })
      );
      plaque.rotation.y = Math.PI / 2;
      plaque.position.set(-2.78, 2.45, -13.2 + idx * 0.65);
      scene.add(plaque);
    });

    const bookMeshes = bookMeta.map((bm, id) => {
      const mat = new THREE.MeshStandardMaterial({
        map: makeSymbolIconTex(bm.sym, bm.col),
        emissive: bm.col,
        emissiveIntensity: 0.25,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.34), mat);
      mesh.position.set(-2.72, 1.55, -13.2);
      register(mesh, 'book', id);
      scene.add(mesh);
      return mesh;
    });

    const secretDoorPivot = new THREE.Group();
    secretDoorPivot.position.set(-1.1, 0, -17.5);
    secretDoorPivot.add(
      (() => {
        const d = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.1, 0.2), woodTrim);
        d.position.set(1.1, 1.55, 0);
        return d;
      })()
    );
    scene.add(secretDoorPivot);

    // --- ROOM 3: CLOCKWORK GALLERY — 3D CLOCK, WIPEABLE 3D MIRROR, 3D PADLOCK TUMBLERS ---
    const gfClock = new THREE.Group();
    gfClock.position.set(-2.6, 0, -21.5);
    const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.8, 0.7), woodTrim);
    clockBody.position.y = 1.4;
    const clockFaceMat = new THREE.MeshBasicMaterial({ map: makeClockCanvasTex(6, 0) });
    const clockFaceMesh = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), clockFaceMat);
    clockFaceMesh.rotation.y = Math.PI / 2;
    clockFaceMesh.position.set(0.49, 2.15, 0);
    gfClock.add(clockBody, clockFaceMesh);
    register(gfClock, 'clock');
    scene.add(gfClock);

    // 3D Mirror on Right Wall (click/wipe directly in 3D to clear frost & reveal 1225!)
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(3.45, 1.75, -23.5);
    const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.85, 1.35), goldMat);
    const mirrorTextMat = new THREE.MeshBasicMaterial({ map: makeWallSymbolTex('❄ ❄ ❄') });
    const mGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.65), mirrorTextMat);
    mGlass.rotation.y = -Math.PI / 2;
    mGlass.position.x = -0.06;
    mirrorGroup.add(mFrame, mGlass);
    register(mirrorGroup, 'mirror');
    scene.add(mirrorGroup);

    // Attic Door at z = -27.5 with 4 physical clickable 3D tumbler dials (`1 2 2 5`)
    const atticDoorPivot = new THREE.Group();
    atticDoorPivot.position.set(-1.15, 0, -27.5);
    const atticDoor = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 3.2, 0.22),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('mahogany'), color: '#4f1e19', roughness: 0.5 })
    );
    atticDoor.position.set(1.15, 1.6, 0);
    atticDoorPivot.add(atticDoor);
    scene.add(atticDoorPivot);

    const tumblerMats = [0, 1, 2, 3].map((idx) => {
      const m = new THREE.MeshBasicMaterial({ map: makeWallSymbolTex('0') });
      const dial = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.1), m);
      dial.position.set(-0.6 + idx * 0.4, 1.45, -27.32);
      register(dial, 'tumbler', idx);
      scene.add(dial);
      return { dial, mat: m };
    });

    // --- 3D CLOAKED GHOST / WRAITH + CHASE OBSTACLES + WARDROBE + SANCTUARY DOOR ---
    const wraith = new THREE.Group();
    wraith.position.set(0, 0, -24);
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.2, 14), new THREE.MeshStandardMaterial({ color: '#06080d', roughness: 0.9 }));
    cloak.position.y = 1.1;
    const headSil = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), new THREE.MeshStandardMaterial({ color: '#06080d' }));
    headSil.position.y = 2.28;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff3b4e' });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
    eyeL.position.set(-0.08, 2.3, 0.21);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    wraith.add(cloak, headSil, eyeL, eyeR);
    wraith.visible = false;
    scene.add(wraith);

    // 3D Fallen Timber obstacles in Chase zone (-33 to -54)
    const chaseTimbers = [-34, -40, -46, -51].map((tz, i) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.55), woodTrim);
      t.position.set(((i % 3) - 1) * 1.9, 0.28, tz);
      scene.add(t);
      return t;
    });

    // Sanctuary Door at z = -56 (Click/Slide bolt to win!)
    const sanctDoor = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.3, 0.24), goldMat);
    sanctDoor.position.set(0, 1.65, -56);
    register(sanctDoor, 'sanctuaryDoor');
    scene.add(sanctDoor);

    // Lighting
    const flashlight = new THREE.SpotLight('#fff3dc', 42, 24, 0.58, 0.65, 1.1);
    const flashTarget = new THREE.Object3D();
    scene.add(flashlight, flashTarget);
    flashlight.target = flashTarget;
    scene.add(new THREE.HemisphereLight('#6f8fc9', '#2d1e15', 0.92));

    const sconces = [-2, -12, -22, -32, -42, -52].map((sz) => {
      const l = new THREE.PointLight('#ff9c47', 4.8, 12);
      l.position.set(0, 2.9, sz);
      scene.add(l);
      return l;
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let dragDist = 0;
    let lastX = 0;

    const clockStates = [
      [6, 0],
      [9, 15],
      [11, 30],
      [11, 45],
    ];

    const triggerScare = () => {
      audioEngine.ensureContext();
      audioEngine.playHorrorCue('jumpscare');
      setGhostFlash(true);
      window.setTimeout(() => setGhostFlash(false), 1200);
    };

    const handleInteract = (id, payload) => {
      audioEngine.ensureContext();
      const pr = progressRef.current;

      if (id === 'painting' && !pr.paintingSlid) {
        pr.paintingSlid = true;
        triggerScare();
        saveProgress();
      } else if (id === 'rug' && !pr.rugPulled) {
        audioEngine.playHorrorCue('creak');
        pr.rugPulled = true;
        saveProgress();
      } else if (id === 'key' && pr.rugPulled && !pr.hasKey) {
        audioEngine.playHorrorCue('clue');
        pr.hasKey = true;
        saveProgress();
      } else if (id === 'musicBox' && pr.hasKey && !pr.musicBoxOpen) {
        audioEngine.playHorrorCue('musicbox');
        pr.musicBoxOpen = true;
        saveProgress();
      } else if (id === 'book' && pr.musicBoxOpen && !pr.booksSolved) {
        const slotIdx = pr.bookOrder.indexOf(payload);
        if (pr.pickedBook === null) {
          pr.pickedBook = slotIdx;
          if (slotIdx === 2) triggerScare();
        } else {
          const next = [...pr.bookOrder];
          const tmp = next[pr.pickedBook];
          next[pr.pickedBook] = next[slotIdx];
          next[slotIdx] = tmp;
          pr.bookOrder = next;
          pr.pickedBook = null;
          audioEngine.playWoodMove(false);
          if (next.every((v, i) => v === i)) {
            pr.booksSolved = true;
            audioEngine.playHorrorCue('unlock');
          }
          saveProgress();
        }
      } else if (id === 'clock' && pr.booksSolved && pr.clockStep < 3) {
        pr.clockStep += 1;
        const [hh, mm] = clockStates[pr.clockStep];
        clockFaceMat.map = makeClockCanvasTex(hh, mm);
        clockFaceMat.needsUpdate = true;
        audioEngine.playCubeTurn();
        if (pr.clockStep === 3) audioEngine.playChime(12);
        saveProgress();
      } else if (id === 'mirror' && pr.booksSolved && pr.mirrorWipes < 3) {
        pr.mirrorWipes += 1;
        audioEngine.playCubeTurn();
        if (pr.mirrorWipes === 1) mirrorTextMat.map = makeWallSymbolTex('❄ 1 2 ❄');
        if (pr.mirrorWipes === 2) mirrorTextMat.map = makeWallSymbolTex('1 2 2 ❄');
        if (pr.mirrorWipes >= 3) {
          mirrorTextMat.map = makeWallSymbolTex('👁 1 2 2 5');
          triggerScare();
        }
        mirrorTextMat.needsUpdate = true;
        saveProgress();
      } else if (id === 'tumbler' && pr.clockStep === 3 && pr.mirrorWipes >= 3) {
        const nextD = [...pr.padDigits];
        nextD[payload] = (nextD[payload] + 1) % 10;
        pr.padDigits = nextD;
        tumblerMats[payload].mat.map = makeWallSymbolTex(String(nextD[payload]));
        tumblerMats[payload].mat.needsUpdate = true;
        audioEngine.playCubeTurn();
        saveProgress();
        if (nextD.join('') === '1225') {
          audioEngine.playHorrorCue('jumpscare');
          playerRef.current = { x: 0, z: -28.5, yaw: 0 };
          stageRef.current = 'chase';
          setStage('chase');
          saveProgress();
        }
      } else if (id === 'sanctuaryDoor' && stageRef.current === 'chase') {
        audioEngine.playHorrorCue('unlock');
        audioEngine.playHorrorCue('warmth');
        stageRef.current = 'reward';
        setStage('reward');
        saveProgress();
      }
    };

    const onDown = (e) => {
      dragging = true;
      dragDist = 0;
      lastX = e.clientX;
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      dragDist += Math.abs(dx);
      lastX = e.clientX;
      playerRef.current.yaw += dx * 0.006;
    };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      if (dragDist < 9) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickables, true);
        if (hits.length > 0 && hits[0].object.userData.interactId) {
          handleInteract(hits[0].object.userData.interactId, hits[0].object.userData.payload);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onKeyDown = (e) => {
      if (e.key === 'w' || e.key === 'ArrowUp') moveRef.current.forward = 1;
      if (e.key === 's' || e.key === 'ArrowDown') moveRef.current.forward = -1;
      if (e.key === 'a' || e.key === 'ArrowLeft') moveRef.current.turn = 1;
      if (e.key === 'd' || e.key === 'ArrowRight') moveRef.current.turn = -1;
    };
    const onKeyUp = (e) => {
      if (['w', 's', 'ArrowUp', 'ArrowDown'].includes(e.key)) moveRef.current.forward = 0;
      if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(e.key)) moveRef.current.turn = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Sync initial visual state for restored sessions
    const initP = progressRef.current;
    clockFaceMat.map = makeClockCanvasTex(...clockStates[initP.clockStep]);
    initP.padDigits.forEach((d, idx) => {
      tumblerMats[idx].mat.map = makeWallSymbolTex(String(d));
    });

    const clock = new THREE.Clock();
    let raf = 0;
    let lastStep = 0;
    let nextStorm = 4.5;
    let stormBurst = 0;
    let huntTimer = 5.0;
    let huntLeft = 0;
    let beatTimer = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const pr = progressRef.current;
      const p = playerRef.current;

      // 3D Prop Animations
      painting.position.z = THREE.MathUtils.lerp(painting.position.z, pr.paintingSlid ? -0.6 : -1.8, 0.08);
      rug.scale.z = THREE.MathUtils.lerp(rug.scale.z, pr.rugPulled ? 0.5 : 1, 0.08);
      keyMesh.visible = pr.rugPulled && !pr.hasKey;
      keyMesh.rotation.z = elapsed * 2;
      mbLidPivot.rotation.x = THREE.MathUtils.lerp(mbLidPivot.rotation.x, pr.musicBoxOpen ? -1.4 : 0, 0.08);
      libDoorPivot.rotation.y = THREE.MathUtils.lerp(libDoorPivot.rotation.y, pr.musicBoxOpen ? -1.4 : 0, 0.06);
      secretDoorPivot.rotation.y = THREE.MathUtils.lerp(secretDoorPivot.rotation.y, pr.booksSolved ? -1.4 : 0, 0.06);
      atticDoorPivot.rotation.y = THREE.MathUtils.lerp(atticDoorPivot.rotation.y, stageRef.current === 'chase' ? -1.5 : 0, 0.08);

      // Animate 3D Books sliding smoothly into their current order slots
      pr.bookOrder.forEach((bookId, slotIdx) => {
        const bm = bookMeshes[bookId];
        const targetZ = -13.2 + slotIdx * 0.65;
        const targetX = pr.pickedBook === slotIdx ? -2.42 : -2.72;
        bm.position.z += (targetZ - bm.position.z) * 0.14;
        bm.position.x += (targetX - bm.position.x) * 0.14;
      });

      // Player Movement
      p.yaw += moveRef.current.turn * dt * 2.1;
      if (moveRef.current.forward !== 0 && !hidingRef.current) {
        const spd = (stageRef.current === 'chase' ? 6.2 : 3.9) * dt * moveRef.current.forward;
        const nx = p.x - Math.sin(p.yaw) * spd;
        const nz = p.z - Math.cos(p.yaw) * spd;
        const minZ = stageRef.current === 'chase' ? -54.2 : pr.booksSolved ? -26.2 : pr.musicBoxOpen ? -16.2 : -6.2;
        p.x = Math.max(-2.6, Math.min(2.6, nx));
        p.z = Math.max(minZ, Math.min(2.8, nz));
        if (elapsed - lastStep > 0.5) {
          lastStep = elapsed;
          audioEngine.playHorrorCue('creak');
        }
      }

      // 3D Chase Mechanics (purely visual in-scene!)
      if (stageRef.current === 'chase') {
        wraith.visible = true;
        wraith.position.set(Math.sin(elapsed * 2) * 0.8, 0, p.z + pr.wraithGap);
        beatTimer += dt;
        if (beatTimer > 0.52) {
          beatTimer = 0;
          audioEngine.playHorrorCue('heartbeat');
        }

        if (huntLeft <= 0) {
          huntTimer -= dt;
          if (huntTimer <= 0 && p.z > -52) {
            huntLeft = 2.6;
            huntTimer = 5.5;
            setCrimsonAlert(true);
            audioEngine.playHorrorCue('jumpscare');
          }
        } else {
          huntLeft -= dt;
          if (!hidingRef.current) {
            pr.wraithGap = Math.max(0, pr.wraithGap - dt * 4.2);
          }
          if (huntLeft <= 0) setCrimsonAlert(false);
        }

        if (!hidingRef.current && huntLeft <= 0) {
          pr.wraithGap = Math.max(0, pr.wraithGap - dt * 0.75);
        }

        // Auto-open reward as soon as player reaches Sanctuary Door!
        if (p.z <= -53.8) {
          audioEngine.playHorrorCue('unlock');
          audioEngine.playHorrorCue('warmth');
          stageRef.current = 'reward';
          setStage('reward');
          saveProgress();
        }

        if (pr.wraithGap <= 1.2) {
          triggerScare();
          pr.wraithGap = 14;
          p.z = -29;
        }
      } else {
        wraith.visible = false;
      }

      const duckY = hidingRef.current ? 0.75 : 1.58;
      camera.position.set(p.x, duckY + Math.sin(elapsed * 2.2) * 0.015, p.z);
      camera.rotation.y = p.yaw;

      flashlight.position.set(p.x, duckY - 0.04, p.z);
      flashTarget.position.set(p.x - Math.sin(p.yaw) * 6, duckY - 0.15, p.z - Math.cos(p.yaw) * 6);
      flashlight.intensity = 42 + Math.sin(elapsed * 13) * 1.5;

      if (elapsed > nextStorm) {
        stormBurst = 1.0;
        nextStorm = elapsed + 7.5 + Math.random() * 4;
        audioEngine.playHorrorCue('thunder');
      }
      stormBurst = Math.max(0, stormBurst - dt * 2.5);
      windows.forEach((w) => w.material.color.set(stormBurst > 0.2 ? '#9bc5ff' : '#28436e'));
      sconces.forEach((sl, i) => {
        if (stageRef.current === 'chase') {
          sl.color.set('#ff2b3d');
          sl.intensity = 7 + Math.sin(elapsed * 12 + i) * 2.5;
        } else {
          sl.color.set('#ff9c47');
          sl.intensity = 4.5 + Math.sin(elapsed * 9 + i) * 0.8 + stormBurst * 3;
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
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [stage]);

  if (stage === 'reward') {
    return (
      <PenguinReward3D
        onReplay={() => {
          playerRef.current = { x: 0, z: 2.0, yaw: 0 };
          progressRef.current = {
            paintingSlid: false,
            rugPulled: false,
            hasKey: false,
            musicBoxOpen: false,
            bookOrder: [2, 0, 3, 1],
            pickedBook: null,
            booksSolved: false,
            clockStep: 0,
            mirrorWipes: 0,
            padDigits: [0, 0, 0, 0],
            chaseZ: -28,
            wraithGap: 14,
          };
          stageRef.current = 'explore';
          setStage('explore');
          saveProgress();
        }}
      />
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        ref={mountRef}
        className={`gift-3d-viewport ${ghostFlash ? 'scare-shake' : ''}`}
        style={{
          height: '100%',
          borderRadius: '18px',
          boxShadow: crimsonAlert ? 'inset 0 0 60px rgba(239, 68, 68, 0.7)' : undefined,
        }}
        aria-label="3D Haunted Mansion Exploration"
      />

      {ghostFlash && (
        <div className="ghost-scare-overlay" style={{ pointerEvents: 'none' }}>
          <div className="ghost-silhouette">
            <span className="ghost-eyes"><i /><i /></span>
          </div>
        </div>
      )}

      {/* Minimal icon-only movement & hide HUD in bottom-left corner (ZERO text modals!) */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          left: '16px',
          display: 'flex',
          gap: '8px',
          zIndex: 25,
        }}
      >
        <button
          type="button"
          className="chip-btn"
          aria-label="Turn Left"
          onPointerDown={() => {
            audioEngine.ensureContext();
            moveRef.current.turn = 1;
          }}
          onPointerUp={() => (moveRef.current.turn = 0)}
          onPointerLeave={() => (moveRef.current.turn = 0)}
        >
          ↺
        </button>
        <button
          type="button"
          className="chip-btn"
          aria-label="Walk Forward"
          onPointerDown={() => {
            audioEngine.ensureContext();
            moveRef.current.forward = 1;
          }}
          onPointerUp={() => (moveRef.current.forward = 0)}
          onPointerLeave={() => (moveRef.current.forward = 0)}
        >
          ↑
        </button>
        <button
          type="button"
          className="chip-btn"
          aria-label="Step Back"
          onPointerDown={() => {
            audioEngine.ensureContext();
            moveRef.current.forward = -1;
          }}
          onPointerUp={() => (moveRef.current.forward = 0)}
          onPointerLeave={() => (moveRef.current.forward = 0)}
        >
          ↓
        </button>
        <button
          type="button"
          className="chip-btn"
          aria-label="Turn Right"
          onPointerDown={() => {
            audioEngine.ensureContext();
            moveRef.current.turn = -1;
          }}
          onPointerUp={() => (moveRef.current.turn = 0)}
          onPointerLeave={() => (moveRef.current.turn = 0)}
        >
          ↻
        </button>
        {stage === 'chase' && (
          <button
            type="button"
            className={`status-toggle-btn ${hiding ? 'on' : ''}`}
            onPointerDown={() => setHiding(true)}
            onPointerUp={() => setHiding(false)}
            onPointerLeave={() => setHiding(false)}
          >
            🫣
          </button>
        )}
      </div>
    </div>
  );
}
