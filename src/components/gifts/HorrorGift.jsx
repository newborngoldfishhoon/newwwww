import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getVelvetTexture, getWoodTexture } from '../../utils/proceduralTextures';
import PenguinReward3D from './mystery/PenguinReward3D';

const CHITS = [
  'Chit 1/5: Five chits guard your escape. First—what hangs crooked hides the hour; what bleeds crimson beneath your boots hides silver; wake the golden song to break the first seal.',
  'Chit 2/5: Beware the blue mirage—it lies. Four silent voices sit on oak: match every spine to the symbol watching from above, from winter frost to midnight bell.',
  'Chit 3/5: You crossed the passage, yet time stands broken ahead. Turn the towering clock’s hands back to the exact minute carved behind the Foyer frame.',
  'Chit 4/5: Twelve chimes wake what sleeps behind the glass. Wipe the frozen mirror on the right wall—count the winter date, and watch your back.',
  'Chit 5/5: The final digits are etched in ice. Dial them on the Attic Door—and when the walls turn blood-red, RUN, HIDE (🫣) when it hunts, and never look back!',
];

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

  const ha = ((hour % 12) + min / 60) * (Math.PI / 6);
  ctx.strokeStyle = '#1e140b';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.sin(ha) * 62, 128 - Math.cos(ha) * 62);
  ctx.stroke();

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

function makeWallSymbolTex(text, bg = '#1b1412', fg = '#ffda85') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = fg;
  ctx.font = 'bold 50px Georgia, serif';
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
  const [chitsFound, setChitsFound] = useState(state?.chitsFound ?? 1);
  const [showOpeningNote, setShowOpeningNote] = useState(!state?.noteDismissed);
  const [activeChitBanner, setActiveChitBanner] = useState(null);
  const [ghostFlash, setGhostFlash] = useState(false);
  const [illusionMsg, setIllusionMsg] = useState(null);
  const [crimsonAlert, setCrimsonAlert] = useState(false);
  const [ambientChill, setAmbientChill] = useState(false);
  const [hiding, setHiding] = useState(false);
  const [nearInteractable, setNearInteractable] = useState(null);

  const playerRef = useRef({ x: 0, z: 2.0, yaw: 0 });
  const moveRef = useRef({ forward: 0, turn: 0 });
  const hidingRef = useRef(false);
  hidingRef.current = hiding;
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const nearRef = useRef(null);

  const progressRef = useRef({
    noteDismissed: Boolean(state?.noteDismissed),
    chitsFound: state?.chitsFound ?? 1,
    paintingSlid: Boolean(state?.paintingSlid),
    rugPulled: Boolean(state?.rugPulled),
    hasKey: Boolean(state?.hasKey),
    musicBoxOpen: Boolean(state?.musicBoxOpen),
    illusionBroken: Boolean(state?.illusionBroken),
    crate1Open: Boolean(state?.crate1Open),
    crate2Open: Boolean(state?.crate2Open),
    bookOrder: state?.bookOrder || [2, 0, 3, 1],
    pickedBook: null,
    booksSolved: Boolean(state?.booksSolved),
    clockStep: state?.clockStep || 0,
    mirrorWipes: state?.mirrorWipes || 0,
    padDigits: state?.padDigits || [0, 0, 0, 0],
    wraithGap: 14,
  });

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const saveProgress = () => {
    const p = progressRef.current;
    onChangeRef.current?.({
      stage: stageRef.current,
      noteDismissed: p.noteDismissed,
      chitsFound: p.chitsFound,
      paintingSlid: p.paintingSlid,
      rugPulled: p.rugPulled,
      hasKey: p.hasKey,
      musicBoxOpen: p.musicBoxOpen,
      illusionBroken: p.illusionBroken,
      crate1Open: p.crate1Open,
      crate2Open: p.crate2Open,
      bookOrder: p.bookOrder,
      booksSolved: p.booksSolved,
      clockStep: p.clockStep,
      mirrorWipes: p.mirrorWipes,
      padDigits: p.padDigits,
    });
  };

  const chitTimerRef = useRef(0);

  const unlockChit = (chitNum) => {
    const pr = progressRef.current;
    if (chitNum > pr.chitsFound) {
      pr.chitsFound = chitNum;
      pr.noteDismissed = true;
      setShowOpeningNote(false);
      setChitsFound(chitNum);
      audioEngine.playHorrorCue('clue');
      setActiveChitBanner(CHITS[chitNum - 1]);
      window.clearTimeout(chitTimerRef.current);
      chitTimerRef.current = window.setTimeout(() => setActiveChitBanner(null), 6200);
      saveProgress();
    }
  };

  const interactCallbackRef = useRef(null);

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
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#eec568',
      emissive: '#6e4e10',
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.25,
    });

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
    const interactSpots = [];
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const register = (mesh, id, payload, worldPos, hitboxSize = [1.2, 1.2, 1.2], attachHitbox = false) => {
      mesh.userData.interactId = id;
      mesh.userData.payload = payload;
      mesh.traverse((c) => {
        c.userData.interactId = id;
        c.userData.payload = payload;
      });
      // Generous invisible hitbox so mobile & mouse clicks never miss!
      const hitbox = new THREE.Mesh(new THREE.BoxGeometry(...hitboxSize), hitMat);
      hitbox.userData.interactId = id;
      hitbox.userData.payload = payload;
      if (attachHitbox) {
        mesh.add(hitbox);
      } else {
        hitbox.position.copy(worldPos);
        scene.add(hitbox);
      }
      clickables.push(mesh, hitbox);
      interactSpots.push({ id, payload, pos: worldPos });
    };

    // --- ROOM 1: FOYER ---
    const painting = new THREE.Group();
    painting.position.set(-3.48, 1.95, -1.8);
    painting.rotation.x = 0.14;
    painting.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 1.15), goldMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.2, 0.9), new THREE.MeshStandardMaterial({ color: '#4c2621' }))
    );
    register(painting, 'painting', null, new THREE.Vector3(-3.3, 1.9, -1.8), [0.8, 1.8, 1.6]);
    scene.add(painting);

    const clueTime = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: makeWallSymbolTex('11:45') }));
    clueTime.rotation.y = Math.PI / 2;
    clueTime.position.set(-3.55, 1.95, -1.8);
    scene.add(clueTime);

    const rug = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 2.5), new THREE.MeshStandardMaterial({ color: '#a81d31', roughness: 0.85 }));
    rug.position.set(1.0, 0.03, -2.8);
    register(rug, 'rug', null, new THREE.Vector3(1.0, 0.25, -2.8), [2.2, 0.9, 2.6]);
    scene.add(rug);

    const keyMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.05, 10, 20),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#a5f3fc', emissiveIntensity: 1.2, metalness: 0.9 })
    );
    keyMesh.rotation.x = Math.PI / 2;
    keyMesh.position.set(1.15, 0.14, -2.8);
    register(keyMesh, 'key', null, new THREE.Vector3(1.15, 0.35, -2.8), [1.3, 1.1, 1.3]);
    scene.add(keyMesh);

    const table = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), woodTrim);
    table.position.set(2.3, 0.425, -4.6);
    const musicBox = new THREE.Group();
    musicBox.position.set(2.3, 0.95, -4.6);
    const mbBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, 0.44), goldMat);
    const mbLidPivot = new THREE.Group();
    mbLidPivot.position.set(0, 0.13, -0.22);
    const mbLid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.46), goldMat);
    mbLid.position.set(0, 0.03, 0.22);
    mbLidPivot.add(mbLid);
    musicBox.add(mbBase, mbLidPivot);
    register(musicBox, 'musicBox', null, new THREE.Vector3(2.3, 1.0, -4.6), [1.3, 1.3, 1.3]);
    scene.add(table, musicBox);

    const libDoorPivot = new THREE.Group();
    libDoorPivot.position.set(-1.1, 0, -7.5);
    const libDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.1, 0.18), woodTrim);
    libDoor.position.set(1.1, 1.55, 0);
    libDoorPivot.add(libDoor);
    scene.add(libDoorPivot);

    // --- ROOM 2: LIBRARY + ILLUSION DECOY CHIT ---
    const illusionMirrorPortal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.9, 16),
      new THREE.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.42 })
    );
    illusionMirrorPortal.position.set(2.4, 1.2, -11.5);
    register(illusionMirrorPortal, 'illusionPortal', null, new THREE.Vector3(2.4, 1.2, -11.5), [1.4, 2.2, 1.4]);
    scene.add(illusionMirrorPortal);

    const shelfUnit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 3.6), woodTrim);
    shelfUnit.position.set(-3.15, 1.4, -12.2);
    scene.add(shelfUnit);

    const bookMeta = [
      { sym: '❄', col: '#3b82f6' },
      { sym: '♥', col: '#e11d48' },
      { sym: '★', col: '#a855f7' },
      { sym: '🔔', col: '#eab308' },
    ];
    bookMeta.forEach((bm, idx) => {
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.5),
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
        emissiveIntensity: 0.35,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.68, 0.4), mat);
      mesh.position.set(-2.72, 1.55, -13.2 + id * 0.65);
      register(mesh, 'book', id, new THREE.Vector3(-2.7, 1.55, -13.2 + id * 0.65), [0.55, 0.85, 0.48], true);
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

    // --- ROOM 3: CLOCKWORK GALLERY ---
    const gfClock = new THREE.Group();
    gfClock.position.set(-2.6, 0, -21.5);
    const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.8, 0.7), woodTrim);
    clockBody.position.y = 1.4;
    const clockFaceMat = new THREE.MeshBasicMaterial({ map: makeClockCanvasTex(6, 0) });
    const clockFaceMesh = new THREE.Mesh(new THREE.CircleGeometry(0.38, 28), clockFaceMat);
    clockFaceMesh.rotation.y = Math.PI / 2;
    clockFaceMesh.position.set(0.49, 2.15, 0);
    gfClock.add(clockBody, clockFaceMesh);
    register(gfClock, 'clock', null, new THREE.Vector3(-2.4, 1.8, -21.5), [1.3, 2.6, 1.3]);
    scene.add(gfClock);

    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(3.45, 1.75, -23.5);
    const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.85, 1.35), goldMat);
    const mirrorTextMat = new THREE.MeshBasicMaterial({ map: makeWallSymbolTex('❄ ❄ ❄') });
    const mGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.65), mirrorTextMat);
    mGlass.rotation.y = -Math.PI / 2;
    mGlass.position.x = -0.06;
    mirrorGroup.add(mFrame, mGlass);
    register(mirrorGroup, 'mirror', null, new THREE.Vector3(3.3, 1.75, -23.5), [0.8, 2.0, 1.6]);
    scene.add(mirrorGroup);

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
      const dial = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.14), m);
      dial.position.set(-0.66 + idx * 0.44, 1.48, -27.32);
      register(dial, 'tumbler', idx, new THREE.Vector3(-0.66 + idx * 0.44, 1.48, -27.32), [0.42, 0.7, 0.6]);
      scene.add(dial);
      return { dial, mat: m };
    });

    // --- TERRIFYING 3D VICTORIAN BANSHEE / WRAITH (non-graphic, cinematic horror) ---
    const wraith = new THREE.Group();
    wraith.position.set(0, 0, -24);
    const shroudMat = new THREE.MeshStandardMaterial({ color: '#05070a', roughness: 0.95 });
    const paleFaceMat = new THREE.MeshStandardMaterial({ color: '#9ca6b0', roughness: 0.72 });
    const hollowMat = new THREE.MeshBasicMaterial({ color: '#030406' });
    const pinpointEyeMat = new THREE.MeshBasicMaterial({ color: '#ff2b3d' });

    // Tattered ragged cloak + floating smoke wisps
    const cloakCore = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.35, 9, 1, true), shroudMat);
    cloakCore.position.y = 1.25;
    wraith.add(cloakCore);
    for (let w = 0; w < 5; w++) {
      const a = (w / 5) * Math.PI * 2;
      const tatter = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.4, 5), shroudMat);
      tatter.position.set(Math.cos(a) * 0.34, 0.78 + (w % 2) * 0.15, Math.sin(a) * 0.34);
      tatter.rotation.z = Math.cos(a) * 0.25;
      tatter.rotation.x = Math.sin(a) * 0.25;
      wraith.add(tatter);
    }

    // Deep hood + gaunt pale face + hollow sockets + pinpoint crimson eyes
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.75, 9), shroudMat);
    hood.position.set(0, 2.52, -0.04);
    const gauntFace = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), paleFaceMat);
    gauntFace.scale.set(0.84, 1.24, 0.76);
    gauntFace.position.set(0, 2.38, 0.08);

    const socketL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), hollowMat);
    socketL.scale.set(1.1, 0.85, 0.5);
    socketL.position.set(-0.072, 2.43, 0.21);
    const socketR = socketL.clone();
    socketR.position.x = 0.072;

    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), pinpointEyeMat);
    pupilL.position.set(-0.072, 2.43, 0.235);
    const pupilR = pupilL.clone();
    pupilR.position.x = 0.072;

    const jawVoid = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), hollowMat);
    jawVoid.scale.set(0.75, 1.55, 0.5);
    jawVoid.position.set(0, 2.24, 0.205);

    // Outstretched long gaunt arms & jagged claws reaching forward
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 1.05, 8), shroudMat);
      arm.rotation.x = Math.PI / 2 - 0.22;
      arm.rotation.z = side * -0.18;
      arm.position.set(side * 0.36, 1.98, 0.48);
      wraith.add(arm);
      for (let f = -1; f <= 1; f++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.16, 5), paleFaceMat);
        claw.rotation.x = Math.PI / 2;
        claw.position.set(side * 0.42 + f * 0.035, 1.88, 1.02);
        wraith.add(claw);
      }
    });

    const wraithAura = new THREE.PointLight('#9bb8ff', 2.2, 6);
    wraithAura.position.set(0, 2.3, 0.7);
    wraith.add(hood, gauntFace, socketL, socketR, pupilL, pupilR, jawVoid, wraithAura);
    wraith.visible = false;
    scene.add(wraith);

    // --- PERIPHERAL STALKER ILLUSION ("someone is right nearby") ---
    const stalker = new THREE.Group();
    const stalkerMat = new THREE.MeshStandardMaterial({
      color: '#06080c',
      roughness: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    const stBody = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.1, 8), stalkerMat);
    stBody.position.y = 1.05;
    const stHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), stalkerMat);
    stHead.scale.set(0.85, 1.15, 0.85);
    stHead.position.set(0, 2.16, 0);
    const stEyeMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
    const stEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), stEyeMat);
    stEyeL.position.set(-0.055, 2.19, 0.14);
    const stEyeR = stEyeL.clone();
    stEyeR.position.x = 0.055;
    stalker.add(stBody, stHead, stEyeL, stEyeR);
    stalker.visible = false;
    scene.add(stalker);

    // --- FLYING 3D BATS ("chamkadar") ---
    const batDarkMat = new THREE.MeshStandardMaterial({ color: '#0d0f14', roughness: 0.75 });
    const batWingMat = new THREE.MeshStandardMaterial({ color: '#1b1822', roughness: 0.8, side: THREE.DoubleSide });
    const batEyeMat = new THREE.MeshBasicMaterial({ color: '#ff2b3d' });
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0.06, 0.28, 0.05, 0, 0.18, -0.02, -0.1, 0, 0, -0.05], 3)
    );
    wingGeo.setIndex([0, 1, 2, 0, 2, 3]);
    wingGeo.computeVertexNormals();

    const bats = Array.from({ length: 14 }, (_, idx) => {
      const bat = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), batDarkMat);
      torso.scale.set(0.7, 0.7, 1.6);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.04, 4), batDarkMat);
      earL.position.set(-0.02, 0.035, 0.05);
      const earR = earL.clone();
      earR.position.x = 0.02;
      const bEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), batEyeMat);
      bEyeL.position.set(-0.015, 0.012, 0.068);
      const bEyeR = bEyeL.clone();
      bEyeR.position.x = 0.015;

      const wingPivotL = new THREE.Group();
      const wingL = new THREE.Mesh(wingGeo, batWingMat);
      wingL.scale.x = -1;
      wingPivotL.add(wingL);

      const wingPivotR = new THREE.Group();
      const wingR = new THREE.Mesh(wingGeo, batWingMat);
      wingPivotR.add(wingR);

      bat.add(torso, earL, earR, bEyeL, bEyeR, wingPivotL, wingPivotR);
      bat.visible = false;
      scene.add(bat);
      return {
        group: bat,
        wingPivotL,
        wingPivotR,
        vel: new THREE.Vector3(),
        phase: idx * 0.7,
        activeUntil: 0,
      };
    });

    // --- WOODEN BONE CRATES (bones + skull inside, lid bursts open & creature/bats fly out!) ---
    const crateWoodMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#3b2416', roughness: 0.78 });
    const boneMat = new THREE.MeshStandardMaterial({ color: '#e8dec8', roughness: 0.58 });
    const buildBoneCrate = (x, z, rotY, crateId) => {
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      grp.rotation.y = rotY;

      // Solid sealed wooden crate walls (bones hidden completely until opened!)
      const wallBottom = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.78), crateWoodMat);
      wallBottom.position.y = 0.03;
      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.62, 0.07), crateWoodMat);
      wallBack.position.set(0, 0.34, -0.355);
      const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.78), crateWoodMat);
      wallLeft.position.set(-0.495, 0.34, 0);
      const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.78), crateWoodMat);
      wallRight.position.set(0.495, 0.34, 0);
      const wallFront = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.62, 0.07), crateWoodMat);
      wallFront.position.set(0, 0.34, 0.355);
      const crateClasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.04), goldMat);
      crateClasp.position.set(0, 0.56, 0.39);
      const innerVoid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.62), hollowMat);
      innerVoid.position.set(0, 0.16, 0);

      // Skull + crossed bones + ribcage hidden inside until opened
      const bonesGroup = new THREE.Group();
      bonesGroup.position.set(0, 0.38, 0);
      bonesGroup.visible = false;
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), boneMat);
      skull.scale.set(0.88, 1.05, 0.98);
      skull.position.set(-0.14, 0.08, 0.05);
      skull.rotation.set(-0.25, 0.35, -0.15);
      const skJaw = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.12), boneMat);
      skJaw.position.set(-0.11, -0.02, 0.12);
      const skEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), hollowMat);
      skEyeL.position.set(-0.19, 0.1, 0.17);
      const skEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), hollowMat);
      skEyeR.position.set(-0.08, 0.11, 0.18);
      const skNose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.04, 4), hollowMat);
      skNose.position.set(-0.13, 0.06, 0.19);
      bonesGroup.add(skull, skJaw, skEyeL, skEyeR, skNose);

      // Scattered femurs & ribs inside
      [
        { pos: [0.22, 0.02, 0.04], rot: [0.2, 0.5, 1.25], len: 0.44 },
        { pos: [0.16, 0.06, -0.08], rot: [-0.3, -0.6, 1.4], len: 0.48 },
        { pos: [-0.24, 0.0, -0.12], rot: [0.1, 0.3, 1.35], len: 0.38 },
        { pos: [0.05, -0.01, 0.14], rot: [0.15, 0.9, 1.5], len: 0.42 },
      ].forEach((b) => {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, b.len, 8), boneMat);
        const knobA = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), boneMat);
        knobA.position.y = b.len * 0.5;
        const knobB = knobA.clone();
        knobB.position.y = -b.len * 0.5;
        const bone = new THREE.Group();
        bone.add(shaft, knobA, knobB);
        bone.position.set(...b.pos);
        bone.rotation.set(...b.rot);
        bonesGroup.add(bone);
      });

      const crateGlow = new THREE.PointLight('#9cf5b8', 0.4, 2.2);
      crateGlow.position.set(0, 0.55, 0.15);

      // Hinged Wooden Lid
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.65, -0.35);
      const lidPlank = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.07, 0.8), crateWoodMat);
      lidPlank.position.set(0, 0, 0.36);
      lidPivot.add(lidPlank);

      // Crawling shadow-bone entity rising out when opened
      const crawler = new THREE.Group();
      crawler.position.set(0, 0.2, 0.05);
      const crSkull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), boneMat);
      crSkull.position.y = 0.72;
      const crEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pinpointEyeMat);
      crEyeL.position.set(-0.06, 0.74, 0.16);
      const crEyeR = crEyeL.clone();
      crEyeR.position.x = 0.06;
      const crTorso = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 8), shroudMat);
      crTorso.position.y = 0.32;
      [-1, 1].forEach((side) => {
        const crArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.018, 0.62, 7), boneMat);
        crArm.rotation.x = Math.PI / 2 - 0.3;
        crArm.position.set(side * 0.24, 0.55, 0.28);
        crawler.add(crArm);
      });
      crawler.add(crSkull, crEyeL, crEyeR, crTorso);
      crawler.visible = false;

      grp.add(wallBottom, wallBack, wallLeft, wallRight, wallFront, crateClasp, innerVoid, bonesGroup, crateGlow, lidPivot, crawler);
      register(grp, crateId, null, new THREE.Vector3(x, 0.5, z), [1.45, 1.4, 1.25]);
      scene.add(grp);
      return { grp, lidPivot, bonesGroup, crateGlow, crawler, burstUntil: 0, pos: new THREE.Vector3(x, 0.5, z) };
    };

    const boneCrate1 = buildBoneCrate(-2.35, -4.9, 0.42, 'boneCrate1');
    const boneCrate2 = buildBoneCrate(2.35, -20.8, -0.45, 'boneCrate2');

    const sanctDoor = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.3, 0.24), goldMat);
    sanctDoor.position.set(0, 1.65, -56);
    scene.add(sanctDoor);

    // Lights
    const flashlight = new THREE.SpotLight('#fff3dc', 44, 24, 0.6, 0.65, 1.08);
    const flashTarget = new THREE.Object3D();
    scene.add(flashlight, flashTarget);
    flashlight.target = flashTarget;
    scene.add(new THREE.HemisphereLight('#7394cf', '#302016', 0.95));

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

    let scareLungeUntil = 0;
    let scareLungePos = new THREE.Vector3();
    let stalkerMode = null; // 'peek' | 'dart' | null
    let stalkerUntil = 0;
    let stalkerOrigin = new THREE.Vector3();
    let stalkerTarget = new THREE.Vector3();

    const triggerBats = (originVec) => {
      audioEngine.ensureContext();
      audioEngine.playHorrorCue('bats');
      const now = clock.getElapsedTime();
      const p = playerRef.current;
      const ox = originVec ? originVec.x : p.x - Math.sin(p.yaw) * 4.5;
      const oy = originVec ? originVec.y : 2.5;
      const oz = originVec ? originVec.z : p.z - Math.cos(p.yaw) * 4.5;

      bats.forEach((b, idx) => {
        b.group.visible = true;
        b.group.position.set(
          ox + (Math.random() - 0.5) * 0.45,
          oy + (Math.random() - 0.5) * 0.25,
          oz + (Math.random() - 0.5) * 0.45
        );
        // Fly out toward & past the player wildly
        const dirX = p.x - ox + (Math.random() - 0.5) * 3.8;
        const dirZ = p.z - oz + (Math.random() - 0.5) * 3.2;
        const len = Math.max(0.4, Math.hypot(dirX, dirZ));
        const spd = 4.6 + (idx % 4) * 1.1;
        b.vel.set((dirX / len) * spd, 1.1 + Math.random() * 1.6, (dirZ / len) * spd);
        b.activeUntil = now + 2.3 + (idx % 3) * 0.25;
      });
    };

    const triggerIllusionPresence = (mode = 'peek') => {
      const now = clock.getElapsedTime();
      const p = playerRef.current;
      stalkerMode = mode;
      audioEngine.playHorrorCue('whisper');
      setAmbientChill(true);
      window.setTimeout(() => setAmbientChill(false), 950);

      if (mode === 'dart') {
        const dz = p.z - Math.cos(p.yaw) * 7.5;
        const fromLeft = Math.random() > 0.5;
        stalkerOrigin.set(fromLeft ? -2.9 : 2.9, 0, dz);
        stalkerTarget.set(fromLeft ? 2.9 : -2.9, 0, dz);
        stalkerUntil = now + 1.15;
      } else {
        const side = Math.random() > 0.5 ? 2.9 : -2.9;
        const pz = p.z - Math.cos(p.yaw) * 6.2;
        stalkerOrigin.set(side, 0, pz);
        stalkerTarget.set(side * 1.35, 0, pz);
        stalkerUntil = now + 3.4;
      }
    };

    const triggerScare = (illusionText = null) => {
      audioEngine.ensureContext();
      audioEngine.playHorrorCue('jumpscare');
      const p = playerRef.current;
      // Spawn 3D Banshee right in front of the player's flashlight beam!
      scareLungePos.set(p.x - Math.sin(p.yaw) * 1.65, 0, p.z - Math.cos(p.yaw) * 1.65);
      scareLungeUntil = clock.getElapsedTime() + 0.85;
      setGhostFlash(true);
      if (illusionText) setIllusionMsg(illusionText);
      window.setTimeout(() => {
        setGhostFlash(false);
        setIllusionMsg(null);
      }, 1350);
    };

    const openBoneCrate = (crateNum) => {
      const pr = progressRef.current;
      const now = clock.getElapsedTime();
      const crateObj = crateNum === 1 ? boneCrate1 : boneCrate2;
      const wasOpen = crateNum === 1 ? pr.crate1Open : pr.crate2Open;
      if (crateNum === 1) pr.crate1Open = true;
      else pr.crate2Open = true;

      audioEngine.ensureContext();
      audioEngine.playHorrorCue('crate');
      crateObj.burstUntil = now + 1.4;
      if (!wasOpen) {
        window.setTimeout(() => {
          triggerScare();
        }, 220);
        saveProgress();
      }
    };

    const handleInteract = (id, payload) => {
      audioEngine.ensureContext();
      const pr = progressRef.current;

      if (id === 'painting' && !pr.paintingSlid) {
        pr.paintingSlid = true;
        triggerScare();
        saveProgress();
      } else if (id === 'boneCrate1') {
        openBoneCrate(1);
      } else if (id === 'boneCrate2') {
        openBoneCrate(2);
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
        unlockChit(2);
      } else if (id === 'illusionPortal' && !pr.illusionBroken) {
        pr.illusionBroken = true;
        playerRef.current.yaw += 0.65;
        triggerIllusionPresence('dart');
        triggerScare();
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
          next[idxOrZero(slotIdx)] = tmp;
          pr.bookOrder = next;
          pr.pickedBook = null;
          audioEngine.playWoodMove(false);
          if (next.every((v, i) => v === i)) {
            pr.booksSolved = true;
            audioEngine.playHorrorCue('unlock');
            unlockChit(3);
          }
          saveProgress();
        }
      } else if (id === 'clock' && pr.booksSolved && pr.clockStep < 3) {
        pr.clockStep += 1;
        const [hh, mm] = clockStates[pr.clockStep];
        clockFaceMat.map = makeClockCanvasTex(hh, mm);
        clockFaceMat.needsUpdate = true;
        audioEngine.playCubeTurn();
        if (pr.clockStep === 3) {
          audioEngine.playChime(12);
          unlockChit(4);
        }
        saveProgress();
      } else if (id === 'mirror' && pr.booksSolved && pr.mirrorWipes < 3) {
        pr.mirrorWipes += 1;
        audioEngine.playCubeTurn();
        if (pr.mirrorWipes === 1) mirrorTextMat.map = makeWallSymbolTex('❄ 1 2 ❄');
        if (pr.mirrorWipes === 2) mirrorTextMat.map = makeWallSymbolTex('1 2 2 ❄');
        if (pr.mirrorWipes >= 3) {
          mirrorTextMat.map = makeWallSymbolTex('👁 1 2 2 5');
          triggerScare();
          unlockChit(5);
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
      }
    };

    function idxOrZero(v) {
      return typeof v === 'number' ? v : 0;
    }

    const isEligible = (id, pr) => {
      if (id === 'painting') return !pr.paintingSlid;
      if (id === 'rug') return !pr.rugPulled;
      if (id === 'key') return pr.rugPulled && !pr.hasKey;
      if (id === 'musicBox') return pr.hasKey && !pr.musicBoxOpen;
      if (id === 'boneCrate1') return !pr.crate1Open;
      if (id === 'boneCrate2') return pr.booksSolved && !pr.crate2Open;
      if (id === 'illusionPortal') return pr.musicBoxOpen && !pr.illusionBroken && !pr.booksSolved;
      if (id === 'book') return pr.musicBoxOpen && !pr.booksSolved;
      if (id === 'clock') return pr.booksSolved && pr.clockStep < 3;
      if (id === 'mirror') return pr.booksSolved && pr.mirrorWipes < 3;
      if (id === 'tumbler') return pr.clockStep === 3 && pr.mirrorWipes >= 3;
      return false;
    };

    interactCallbackRef.current = () => {
      if (nearRef.current) {
        handleInteract(nearRef.current.id, nearRef.current.payload);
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
      if (dragDist < 18) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickables, true);
        const pr = progressRef.current;
        const hit = hits.find((h) => h.object.userData.interactId && isEligible(h.object.userData.interactId, pr));
        if (hit) {
          handleInteract(hit.object.userData.interactId, hit.object.userData.payload);
        }
      }
    };
    const onCancel = () => {
      dragging = false;
    };

    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointercancel', onCancel);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onKeyDown = (e) => {
      if (e.key === 'w' || e.key === 'ArrowUp') moveRef.current.forward = 1;
      if (e.key === 's' || e.key === 'ArrowDown') moveRef.current.forward = -1;
      if (e.key === 'a' || e.key === 'ArrowLeft') moveRef.current.turn = 1;
      if (e.key === 'd' || e.key === 'ArrowRight') moveRef.current.turn = -1;
      if (e.key === 'e' || e.key === 'Enter') interactCallbackRef.current?.();
    };
    const onKeyUp = (e) => {
      if (['w', 's', 'ArrowUp', 'ArrowDown'].includes(e.key)) moveRef.current.forward = 0;
      if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(e.key)) moveRef.current.turn = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Sync initial visual state
    const initP = progressRef.current;
    clockFaceMat.map = makeClockCanvasTex(...clockStates[initP.clockStep]);
    initP.padDigits.forEach((d, idx) => {
      tumblerMats[idx].mat.map = makeWallSymbolTex(String(d));
    });

    const clock = new THREE.Clock();
    let raf = 0;
    let lastStep = 0;
    let nextStorm = 4.5;
    let nextIllusion = 5.5;
    let nextAmbientBats = 7.0;
    let stormBurst = 0;
    let huntTimer = 4.5;
    let huntLeft = 0;
    let beatTimer = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const pr = progressRef.current;
      const p = playerRef.current;

      painting.position.z = THREE.MathUtils.lerp(painting.position.z, pr.paintingSlid ? -0.6 : -1.8, 0.08);
      rug.scale.z = THREE.MathUtils.lerp(rug.scale.z, pr.rugPulled ? 0.5 : 1, 0.08);
      keyMesh.visible = pr.rugPulled && !pr.hasKey;
      keyMesh.rotation.z = elapsed * 2;
      mbLidPivot.rotation.x = THREE.MathUtils.lerp(mbLidPivot.rotation.x, pr.musicBoxOpen ? -1.4 : 0, 0.08);
      illusionMirrorPortal.visible = pr.musicBoxOpen && !pr.illusionBroken && !pr.booksSolved;
      illusionMirrorPortal.rotation.y = elapsed * 1.4;
      libDoorPivot.rotation.y = THREE.MathUtils.lerp(libDoorPivot.rotation.y, pr.musicBoxOpen ? -1.4 : 0, 0.06);
      secretDoorPivot.rotation.y = THREE.MathUtils.lerp(secretDoorPivot.rotation.y, pr.booksSolved ? -1.4 : 0, 0.06);
      atticDoorPivot.rotation.y = THREE.MathUtils.lerp(atticDoorPivot.rotation.y, stageRef.current === 'chase' ? -1.5 : 0, 0.08);

      // Animate Bone Crates (bones hidden until user opens it, lid swings open & creature lunges out)
      [
        { obj: boneCrate1, isOpen: pr.crate1Open },
        { obj: boneCrate2, isOpen: pr.crate2Open },
      ].forEach(({ obj, isOpen }) => {
        obj.bonesGroup.visible = isOpen;
        obj.lidPivot.rotation.x = THREE.MathUtils.lerp(obj.lidPivot.rotation.x, isOpen ? -1.82 : 0, 0.14);
        obj.crateGlow.intensity = isOpen ? 1.5 + Math.sin(elapsed * 7) * 0.4 : 0;
        if (elapsed < obj.burstUntil) {
          const prog = 1 - (obj.burstUntil - elapsed) / 1.4;
          obj.crawler.visible = true;
          obj.crawler.position.y = 0.2 + Math.sin(prog * Math.PI) * 1.35;
          obj.crawler.position.z = 0.05 + prog * 0.7;
          obj.crawler.rotation.y = Math.sin(elapsed * 22) * 0.25;
        } else {
          obj.crawler.visible = false;
        }
      });

      // Animate 14 Flying Bats (unpredictable surprise swoops anytime!)
      bats.forEach((b) => {
        if (elapsed < b.activeUntil) {
          b.group.visible = true;
          b.group.position.x += b.vel.x * dt;
          b.group.position.y += (b.vel.y + Math.sin(elapsed * 12 + b.phase) * 0.8) * dt;
          b.group.position.z += b.vel.z * dt;
          b.group.lookAt(b.group.position.clone().add(b.vel));
          const flap = Math.sin(elapsed * 28 + b.phase) * 0.92;
          b.wingPivotL.rotation.z = flap;
          b.wingPivotR.rotation.z = -flap;
        } else {
          b.group.visible = false;
        }
      });

      // Animate "Someone is nearby" peripheral stalker illusion
      if (stageRef.current === 'explore' && elapsed > nextIllusion) {
        nextIllusion = elapsed + 7.5 + Math.random() * 5.5;
        triggerIllusionPresence(Math.random() > 0.45 ? 'dart' : 'peek');
      }
      if (elapsed > nextAmbientBats) {
        nextAmbientBats = elapsed + 8.5 + Math.random() * 7;
        const sideOffset = (Math.random() - 0.5) * 3.8;
        triggerBats(
          new THREE.Vector3(
            p.x + sideOffset,
            2.1 + Math.random() * 0.9,
            p.z - Math.cos(p.yaw) * (4.5 + Math.random() * 3)
          )
        );
      }

      if (elapsed < stalkerUntil && stalkerMode) {
        stalker.visible = true;
        if (stalkerMode === 'dart') {
          const tDart = 1 - (stalkerUntil - elapsed) / 1.15;
          stalker.position.lerpVectors(stalkerOrigin, stalkerTarget, tDart);
          stalker.position.y = Math.sin(tDart * Math.PI * 3) * 0.08;
          stalker.lookAt(stalkerTarget);
        } else {
          stalker.position.copy(stalkerOrigin);
          stalker.lookAt(p.x, 0, p.z);
          // Vanish abruptly when player spots or approaches it!
          if (Math.hypot(p.x - stalker.position.x, p.z - stalker.position.z) < 4.5) {
            stalkerUntil = 0;
          }
        }
      } else {
        stalker.visible = false;
      }

      pr.bookOrder.forEach((bookId, slotIdx) => {
        const bm = bookMeshes[bookId];
        const targetZ = -13.2 + slotIdx * 0.65;
        const targetX = pr.pickedBook === slotIdx ? -2.38 : -2.72;
        bm.position.z += (targetZ - bm.position.z) * 0.14;
        bm.position.x += (targetX - bm.position.x) * 0.14;
      });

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

      // Check closest interactive object in front of player for easy one-tap `✋` button
      let bestSpot = null;
      let bestDist = 4.5;
      if (stageRef.current === 'explore') {
        interactSpots.forEach((sp) => {
          if (!isEligible(sp.id, pr)) return;
          const d = Math.hypot(sp.pos.x - p.x, sp.pos.z - p.z);
          if (d < bestDist) {
            bestDist = d;
            bestSpot = sp;
          }
        });
      }
      if ((nearRef.current?.id || null) !== (bestSpot?.id || null) || (nearRef.current?.payload ?? null) !== (bestSpot?.payload ?? null)) {
        nearRef.current = bestSpot;
        setNearInteractable(bestSpot);
      }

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
          if (!hidingRef.current) pr.wraithGap = Math.max(0, pr.wraithGap - dt * 4.2);
          if (huntLeft <= 0) setCrimsonAlert(false);
        }
        if (!hidingRef.current && huntLeft <= 0) pr.wraithGap = Math.max(0, pr.wraithGap - dt * 0.75);
        if (p.z <= -53.8) {
          audioEngine.playHorrorCue('unlock');
          audioEngine.playHorrorCue('warmth');
          stageRef.current = 'reward';
          setStage('reward');
          saveProgress();
        }
        if (pr.wraithGap <= 1.2) {
          triggerScare('The Wraith caught up! Run again!');
          pr.wraithGap = 14;
          p.z = -29;
        }
      } else if (elapsed < scareLungeUntil) {
        // 3D Banshee violently twitches in front of the flashlight during jump scares!
        wraith.visible = true;
        wraith.position.set(
          scareLungePos.x + (Math.random() - 0.5) * 0.14,
          Math.sin(elapsed * 28) * 0.08,
          scareLungePos.z + (Math.random() - 0.5) * 0.14
        );
        wraith.rotation.y = p.yaw;
        wraith.rotation.z = (Math.random() - 0.5) * 0.18;
      } else {
        wraith.visible = false;
        wraith.rotation.z = 0;
      }

      const duckY = hidingRef.current ? 0.75 : 1.58;
      camera.position.set(p.x, duckY + Math.sin(elapsed * 2.2) * 0.015, p.z);
      camera.rotation.y = p.yaw;

      flashlight.position.set(p.x, duckY - 0.04, p.z);
      flashTarget.position.set(p.x - Math.sin(p.yaw) * 6, duckY - 0.15, p.z - Math.cos(p.yaw) * 6);
      flashlight.intensity = 44 + Math.sin(elapsed * 13) * 1.5;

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
      renderer.domElement.removeEventListener('pointercancel', onCancel);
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
            noteDismissed: false,
            chitsFound: 1,
            paintingSlid: false,
            rugPulled: false,
            hasKey: false,
            musicBoxOpen: false,
            illusionBroken: false,
            crate1Open: false,
            crate2Open: false,
            bookOrder: [2, 0, 3, 1],
            pickedBook: null,
            booksSolved: false,
            clockStep: 0,
            mirrorWipes: 0,
            padDigits: [0, 0, 0, 0],
            wraithGap: 14,
          };
          setChitsFound(1);
          setShowOpeningNote(true);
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
          boxShadow: crimsonAlert
            ? 'inset 0 0 60px rgba(239, 68, 68, 0.7)'
            : ambientChill
            ? 'inset 0 0 75px rgba(148, 197, 255, 0.45)'
            : undefined,
        }}
        aria-label="Haunted House 3D Adventure"
      />

      {/* Top-Left Compact Chit Counter (`📜 1/5` — click to view current chit) */}
      <button
        type="button"
        className="chip-btn active"
        style={{ position: 'absolute', top: '14px', left: '14px', zIndex: 26 }}
        onClick={() => setActiveChitBanner((cur) => (cur ? null : CHITS[chitsFound - 1]))}
      >
        📜 {chitsFound}/5
      </button>

      {/* Brief Floating Chit Note Banner (when entering or finding a new chit) */}
      {(showOpeningNote || activeChitBanner) && (
        <div
          style={{
            position: 'absolute',
            top: '56px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(420px, 88%)',
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(246, 234, 206, 0.96)',
            color: '#2d1c10',
            border: '1px solid #b88b3a',
            boxShadow: '0 14px 35px rgba(0,0,0,0.65)',
            fontFamily: 'var(--font-serif)',
            fontSize: '15px',
            textAlign: 'center',
            zIndex: 28,
            cursor: 'pointer',
          }}
          onClick={() => {
            progressRef.current.noteDismissed = true;
            setShowOpeningNote(false);
            setActiveChitBanner(null);
            saveProgress();
          }}
        >
          {activeChitBanner || CHITS[0]}
        </div>
      )}

      {ghostFlash && (
        <div className="ghost-scare-overlay horror-flicker" style={{ pointerEvents: 'none' }}>
          <svg
            className="horror-apparition-svg"
            viewBox="0 0 260 320"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="veilGrad" cx="50%" cy="38%" r="55%">
                <stop offset="0%" stopColor="#262c38" stopOpacity="0.95" />
                <stop offset="60%" stopColor="#0b0e14" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#020306" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="faceGrad" cx="50%" cy="42%" r="50%">
                <stop offset="0%" stopColor="#cbd5e1" />
                <stop offset="58%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#090c12" />
              </radialGradient>
            </defs>
            <path
              d="M130 14 C75 22 44 88 38 175 L18 298 L54 265 L76 310 L108 270 L130 315 L154 268 L184 310 L206 266 L242 298 L222 175 C216 88 185 22 130 14 Z"
              fill="url(#veilGrad)"
            />
            <path
              d="M130 56 C98 56 84 94 88 134 C91 164 110 192 130 194 C150 192 169 164 172 134 C176 94 162 56 130 56 Z"
              fill="url(#faceGrad)"
            />
            <ellipse cx="108" cy="116" rx="16" ry="12" fill="#030407" transform="rotate(-8 108 116)" />
            <ellipse cx="152" cy="116" rx="16" ry="12" fill="#030407" transform="rotate(8 152 116)" />
            <circle cx="109" cy="116" r="2.6" fill="#ff3b4e" />
            <circle cx="109" cy="116" r="1.2" fill="#ffffff" />
            <circle cx="151" cy="116" r="2.6" fill="#ff3b4e" />
            <circle cx="151" cy="116" r="1.2" fill="#ffffff" />
            <path d="M95 138 Q108 148 112 168 M165 138 Q152 148 148 168" stroke="#1e293b" strokeWidth="4" fill="none" opacity="0.7" />
            <ellipse cx="130" cy="162" rx="12" ry="22" fill="#020306" />
            <path d="M46 196 L18 148 L26 144 L48 176 L34 134 L42 132 L58 172 L52 128 L60 128 L68 188 Z" fill="#07090e" />
            <path d="M214 196 L242 148 L234 144 L212 176 L226 134 L218 132 L202 172 L208 128 L200 128 L192 188 Z" fill="#07090e" />
          </svg>
          {illusionMsg && <p>{illusionMsg}</p>}
        </div>
      )}

      {/* Effortless Bottom-Left 3D Exploration + Smart Grab (`✋`) Controls */}
      <div className="horror-controls-bar">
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
        {nearInteractable && (
          <button
            type="button"
            className="chip-btn active"
            aria-label="Interact with nearby object"
            onClick={() => interactCallbackRef.current?.()}
          >
            ✋
          </button>
        )}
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
