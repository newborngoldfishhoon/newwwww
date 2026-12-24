import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getVelvetTexture, getWoodTexture } from '../../utils/proceduralTextures';
import {
  BookshelfModal,
  CipherWheelModal,
  FrostedMirrorModal,
  GrandfatherClockModal,
  PadlockModal,
} from './mystery/MansionPuzzles';
import ChaseSequence from './mystery/ChaseSequence';
import PenguinReward3D from './mystery/PenguinReward3D';

export default function HorrorGift({ state, onChange }) {
  const mountRef = useRef(null);

  // Persistent mystery progress
  const [stage, setStage] = useState(state?.stage || 'explore'); // 'explore' | 'chase' | 'reward'
  const [paintingSlid, setPaintingSlid] = useState(Boolean(state?.paintingSlid));
  const [rugPulled, setRugPulled] = useState(Boolean(state?.rugPulled));
  const [hasWindingKey, setHasWindingKey] = useState(Boolean(state?.hasWindingKey));
  const [musicBoxOpened, setMusicBoxOpened] = useState(Boolean(state?.musicBoxOpened));
  const [libraryUnlocked, setLibraryUnlocked] = useState(Boolean(state?.libraryUnlocked));
  const [booksSolved, setBooksSolved] = useState(Boolean(state?.booksSolved));
  const [cipherSolved, setCipherSolved] = useState(Boolean(state?.cipherSolved));
  const [clockSolved, setClockSolved] = useState(Boolean(state?.clockSolved));
  const [mirrorCleared, setMirrorCleared] = useState(Boolean(state?.mirrorCleared));

  const [activeModal, setActiveModal] = useState(null); // 'books' | 'cipher' | 'clock' | 'mirror' | 'padlock'
  const [scareMsg, setScareMsg] = useState(null);
  const [caughtFlash, setCaughtFlash] = useState(false);
  const [whisper, setWhisper] = useState(
    'You are inside Blackwood Manor. Drag to look around, walk with keys or buttons, and click glowing objects in the 3D rooms to inspect them!'
  );

  const playerRef = useRef({ x: 0, z: 2.0, yaw: 0 });
  const moveStateRef = useRef({ forward: 0, turn: 0 });
  const flashBoostRef = useRef(0);

  const flagsRef = useRef({});
  flagsRef.current = {
    paintingSlid,
    rugPulled,
    hasWindingKey,
    musicBoxOpened,
    libraryUnlocked,
    booksSolved,
    cipherSolved,
    clockSolved,
    mirrorCleared,
  };

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({
      stage,
      paintingSlid,
      rugPulled,
      hasWindingKey,
      musicBoxOpened,
      libraryUnlocked,
      booksSolved,
      cipherSolved,
      clockSolved,
      mirrorCleared,
    });
  }, [
    stage,
    paintingSlid,
    rugPulled,
    hasWindingKey,
    musicBoxOpened,
    libraryUnlocked,
    booksSolved,
    cipherSolved,
    clockSolved,
    mirrorCleared,
  ]);

  const triggerGhostScare = (msg) => {
    audioEngine.ensureContext();
    audioEngine.playHorrorCue('jumpscare');
    setScareMsg(msg);
    window.setTimeout(() => setScareMsg(null), 2300);
  };

  // Interactive 3D Three.js Mansion Explorer (Rooms 1 -> 2 -> 3)
  useEffect(() => {
    if (stage !== 'explore') return undefined;
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080d17');
    scene.fog = new THREE.FogExp2('#080d17', 0.042);

    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 70);
    camera.position.set(playerRef.current.x, 1.58, playerRef.current.z);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const floorMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#5c3d28', roughness: 0.72 });
    const runnerMat = new THREE.MeshStandardMaterial({ map: getVelvetTexture('#661722'), roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.82 });
    const woodTrim = new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#452a1b', roughness: 0.62 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#ecc366', emissive: '#593d08', emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.25 });

    // Long 3-room Mansion Corridor (z from +3.5 down to -29.5)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 36), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -13);
    scene.add(floor);

    const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 32), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.015, -13);
    scene.add(runner);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 36), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 3.85, -13);
    scene.add(ceiling);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 3.9), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.6, 1.9, -13);
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 3.9), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.6, 1.9, -13);
    scene.add(leftWall, rightWall);

    // Timber beams & moonlit storm windows
    const windows = [];
    for (let z = 1; z >= -27; z -= 4.5) {
      const beamL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.85, 0.28), woodTrim);
      beamL.position.set(-3.45, 1.9, z);
      const beamR = beamL.clone();
      beamR.position.x = 3.45;
      scene.add(beamL, beamR);

      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.1), new THREE.MeshBasicMaterial({ color: '#2b4775' }));
      win.rotation.y = -Math.PI / 2;
      win.position.set(3.52, 2.0, z - 2.1);
      scene.add(win);
      windows.push(win);
    }

    const clickables = [];
    const register = (mesh, id) => {
      mesh.userData.interactId = id;
      mesh.traverse((c) => {
        c.userData.interactId = id;
      });
      clickables.push(mesh);
    };

    // --- ROOM 1: FOYER (z = +2 to -8) ---
    // 1. Crooked Painting on Left Wall (slides sideways when clicked!)
    const paintingGroup = new THREE.Group();
    paintingGroup.position.set(-3.48, 1.95, -1.8);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 1.05), goldMat);
    const portrait = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.12, 0.84), new THREE.MeshStandardMaterial({ color: '#3b2421', roughness: 0.7 }));
    paintingGroup.add(frame, portrait);
    paintingGroup.rotation.x = 0.12;
    register(paintingGroup, 'painting');
    scene.add(paintingGroup);

    // Wall clue behind painting (`11:45`)
    const wallClue = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.4),
      new THREE.MeshBasicMaterial({ color: '#ffd98a' })
    );
    wallClue.rotation.y = Math.PI / 2;
    wallClue.position.set(-3.56, 1.95, -1.8);
    scene.add(wallClue);

    // 2. Crimson Rug Corner in Foyer + Hidden Silver Winding Key
    const foyerRug = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 2.2), new THREE.MeshStandardMaterial({ color: '#8f1b2b', roughness: 0.85 }));
    foyerRug.position.set(0.9, 0.03, -2.8);
    register(foyerRug, 'rug');
    scene.add(foyerRug);

    const silverKeyMesh = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 18), new THREE.MeshStandardMaterial({ color: '#e2e8f0', emissive: '#94a3b8', emissiveIntensity: 0.8, metalness: 0.9 }));
    silverKeyMesh.rotation.x = Math.PI / 2;
    silverKeyMesh.position.set(1.1, 0.06, -2.8);
    register(silverKeyMesh, 'silverKey');
    scene.add(silverKeyMesh);

    // 3. Antique Brass Music Box on Side Table
    const table = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.9), woodTrim);
    table.position.set(2.3, 0.425, -4.6);
    scene.add(table);
    const musicBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.36), goldMat);
    musicBox.position.set(2.3, 0.99, -4.6);
    register(musicBox, 'musicBox');
    scene.add(musicBox);

    // 4. Library Divider Door at z = -7.5
    const libDoorPivot = new THREE.Group();
    libDoorPivot.position.set(-1.1, 0, -7.5);
    const libDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.1, 0.18), woodTrim);
    libDoorMesh.position.set(1.1, 1.55, 0);
    const libKnob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), goldMat);
    libKnob.position.set(1.9, 1.4, 0.12);
    libDoorPivot.add(libDoorMesh, libKnob);
    register(libDoorPivot, 'libDoor');
    scene.add(libDoorPivot);

    // --- ROOM 2: LIBRARY (z = -8 to -17.5) ---
    // 5. Mahogany Bookshelf with 4 Glowing Books
    const shelfUnit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 3.4), woodTrim);
    shelfUnit.position.set(-3.15, 1.4, -12.2);
    scene.add(shelfUnit);
    const bookColors = ['#60a5fa', '#ef4444', '#a855f7', '#fbbf24'];
    bookColors.forEach((col, bi) => {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.52, 0.18),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4 })
      );
      book.position.set(-2.78, 1.65, -13.1 + bi * 0.55);
      register(book, 'books');
      scene.add(book);
    });

    // 6. Cipher Desk
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.6), woodTrim);
    desk.position.set(2.3, 0.425, -13.2);
    const cipherProp = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 20), goldMat);
    cipherProp.position.set(2.3, 0.89, -13.2);
    register(cipherProp, 'cipher');
    scene.add(desk, cipherProp);

    // Secret Bookcase Door at z = -17.5
    const secretDoorPivot = new THREE.Group();
    secretDoorPivot.position.set(-1.1, 0, -17.5);
    const secretDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.1, 0.2), woodTrim);
    secretDoor.position.set(1.1, 1.55, 0);
    secretDoorPivot.add(secretDoor);
    register(secretDoorPivot, 'secretDoor');
    scene.add(secretDoorPivot);

    // --- ROOM 3: CLOCKWORK GALLERY (z = -18 to -28) ---
    // 7. Towering Grandfather Clock
    const gfClock = new THREE.Group();
    gfClock.position.set(-2.6, 0, -21.5);
    const clockBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.7, 0.7), woodTrim);
    clockBody.position.y = 1.35;
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: '#f7ead0' }));
    clockFace.rotation.y = Math.PI / 2;
    clockFace.position.set(0.49, 2.15, 0);
    gfClock.add(clockBody, clockFace);
    register(gfClock, 'clock');
    scene.add(gfClock);

    // 8. Frosted Corridor Mirror
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(3.45, 1.75, -23.5);
    const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 1.25), goldMat);
    const mGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.58), new THREE.MeshStandardMaterial({ color: '#8bb0d6', emissive: '#223854', emissiveIntensity: 0.4, roughness: 0.2 }));
    mGlass.rotation.y = -Math.PI / 2;
    mGlass.position.x = -0.06;
    mirrorGroup.add(mFrame, mGlass);
    register(mirrorGroup, 'mirror');
    scene.add(mirrorGroup);

    // 9. Attic Padlock Door at z = -27.5
    const atticDoor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.2, 0.22), new THREE.MeshStandardMaterial({ map: getWoodTexture('mahogany'), color: '#4f1e19', roughness: 0.5 }));
    atticDoor.position.set(0, 1.6, -27.5);
    const padlockProp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.12), goldMat);
    padlockProp.position.set(0, 1.35, -27.32);
    register(atticDoor, 'padlock');
    register(padlockProp, 'padlock');
    scene.add(atticDoor, padlockProp);

    // Flashlight + Sconces + Lightning
    const flashlight = new THREE.SpotLight('#fff3dc', 38, 22, 0.55, 0.65, 1.15);
    const flashTarget = new THREE.Object3D();
    scene.add(flashlight, flashTarget);
    flashlight.target = flashTarget;

    scene.add(new THREE.HemisphereLight('#6989c2', '#2d1e15', 0.85));
    const sconceLights = [-2, -11, -20, -26].map((sz) => {
      const l = new THREE.PointLight('#ff9c47', 4.5, 10);
      l.position.set(0, 2.9, sz);
      scene.add(l);
      return l;
    });

    // Raycast Clicks on 3D Objects + Drag-to-Look
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let dragDist = 0;
    let lastX = 0;

    const handleInteract = (id) => {
      audioEngine.ensureContext();
      const f = flagsRef.current;
      if (id === 'painting') {
        if (!f.paintingSlid) {
          setPaintingSlid(true);
          setWhisper('You slid the painting aside! Etched behind it: “THE CLOCK STOPPED AT 11:45”');
          triggerGhostScare('A pale Victorian silhouette flickers behind the cracked foyer window!');
        } else {
          setWhisper('Etched in plaster behind the frame: “THE CLOCK STOPPED AT 11:45”');
        }
      } else if (id === 'rug') {
        if (!f.rugPulled) {
          audioEngine.playHorrorCue('creak');
          setRugPulled(true);
          setWhisper('You pulled back the torn crimson rug—something silver glints underneath!');
        }
      } else if (id === 'silverKey') {
        if (f.rugPulled && !f.hasWindingKey) {
          audioEngine.playHorrorCue('clue');
          setHasWindingKey(true);
          setWhisper('Picked up the Silver Winding Key! Try using it on the Brass Music Box on the side table.');
        }
      } else if (id === 'musicBox') {
        if (!f.hasWindingKey) {
          setWhisper('The Brass Music Box needs a Silver Winding Key. Check under the crimson rug!');
        } else if (!f.musicBoxOpened) {
          audioEngine.playHorrorCue('musicbox');
          setMusicBoxOpened(true);
          setLibraryUnlocked(true);
          setWhisper('The music box plays a lullaby & unlocks the Library Door! Clue: “Winter Snow → Crimson Heart → Midnight Star → Silent Bell”');
        }
      } else if (id === 'libDoor') {
        if (!f.libraryUnlocked) {
          audioEngine.playHorrorCue('slam');
          setWhisper('The Library Door is locked! Unlock the Brass Music Box in the Foyer first.');
        } else {
          setWhisper('The Library Door swings open—step forward into the Library!');
        }
      } else if (id === 'books') {
        setActiveModal('books');
      } else if (id === 'cipher') {
        if (!f.booksSolved) {
          setWhisper('Solve the 4-book shelf order on the left wall first to unlock the Cipher Wheel!');
        } else {
          setActiveModal('cipher');
        }
      } else if (id === 'secretDoor') {
        if (!f.cipherSolved) {
          audioEngine.playHorrorCue('slam');
          setWhisper('The Secret Bookcase Passage is sealed! Decode the Brass Cipher Wheel on the desk.');
        } else {
          setWhisper('The Secret Passage is open—step forward into the Clockwork Gallery!');
        }
      } else if (id === 'clock') {
        setActiveModal('clock');
      } else if (id === 'mirror') {
        setActiveModal('mirror');
      } else if (id === 'padlock') {
        if (!f.clockSolved || !f.mirrorCleared) {
          setWhisper('Set the Grandfather Clock to 11:45 AND wipe the Frosted Mirror to get the 4-digit padlock code!');
        } else {
          setActiveModal('padlock');
        }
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
      if (dragDist < 8) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickables, true);
        if (hits.length > 0 && hits[0].object.userData.interactId) {
          handleInteract(hits[0].object.userData.interactId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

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
    let nextStorm = 5;
    let stormBurst = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const f = flagsRef.current;

      // Update 3D props based on puzzle progress
      paintingGroup.position.z = THREE.MathUtils.lerp(paintingGroup.position.z, f.paintingSlid ? -0.6 : -1.8, 0.08);
      foyerRug.scale.z = THREE.MathUtils.lerp(foyerRug.scale.z, f.rugPulled ? 0.55 : 1, 0.08);
      silverKeyMesh.visible = f.rugPulled && !f.hasWindingKey;
      silverKeyMesh.rotation.z = elapsed * 1.8;
      libDoorPivot.rotation.y = THREE.MathUtils.lerp(libDoorPivot.rotation.y, f.libraryUnlocked ? -1.4 : 0, 0.07);
      secretDoorPivot.rotation.y = THREE.MathUtils.lerp(secretDoorPivot.rotation.y, f.cipherSolved ? -1.4 : 0, 0.07);

      // Player movement bounded by unlocked doors
      const p = playerRef.current;
      p.yaw += moveStateRef.current.turn * dt * 2.1;
      if (moveStateRef.current.forward !== 0) {
        const speed = 3.8 * dt * moveStateRef.current.forward;
        const nx = p.x - Math.sin(p.yaw) * speed;
        const nz = p.z - Math.cos(p.yaw) * speed;
        const minZ = f.cipherSolved ? -26.2 : f.libraryUnlocked ? -16.2 : -6.2;
        p.x = Math.max(-2.5, Math.min(2.5, nx));
        p.z = Math.max(minZ, Math.min(2.8, nz));
        if (elapsed - lastStep > 0.58) {
          lastStep = elapsed;
          audioEngine.playHorrorCue('creak');
        }
      }

      camera.position.set(p.x, 1.58 + Math.sin(elapsed * 2) * 0.015, p.z);
      camera.rotation.y = p.yaw;

      flashlight.position.set(p.x, 1.54, p.z);
      flashTarget.position.set(p.x - Math.sin(p.yaw) * 6, 1.35, p.z - Math.cos(p.yaw) * 6);
      flashlight.intensity = 38 + flashBoostRef.current * 45 + Math.sin(elapsed * 13) * 1.5;

      if (elapsed > nextStorm) {
        stormBurst = 1.0;
        nextStorm = elapsed + 8 + Math.random() * 5;
        audioEngine.playHorrorCue('thunder');
      }
      stormBurst = Math.max(0, stormBurst - dt * 2.5);
      windows.forEach((w) => w.material.color.set(stormBurst > 0.2 ? '#9bc5ff' : '#28436e'));
      sconceLights.forEach((sl, i) => {
        sl.intensity = 4.2 + Math.sin(elapsed * 9 + i) * 0.8 + stormBurst * 3;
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
          setPaintingSlid(false);
          setRugPulled(false);
          setHasWindingKey(false);
          setMusicBoxOpened(false);
          setLibraryUnlocked(false);
          setBooksSolved(false);
          setCipherSolved(false);
          setClockSolved(false);
          setMirrorCleared(false);
          setStage('explore');
        }}
      />
    );
  }

  if (stage === 'chase') {
    return (
      <div className="mystery-shell">
        {caughtFlash && (
          <div className="ghost-scare-overlay crimson" role="alert">
            <div className="ghost-silhouette">
              <span className="ghost-eyes"><i /><i /></span>
            </div>
            <p>The Wraith caught you! Catch your breath and sprint again!</p>
          </div>
        )}
        {!caughtFlash && (
          <ChaseSequence
            onCaught={() => {
              setCaughtFlash(true);
              window.setTimeout(() => setCaughtFlash(false), 1800);
            }}
            onEscaped={() => {
              audioEngine.playHorrorCue('warmth');
              setStage('reward');
            }}
          />
        )}
      </div>
    );
  }

  const currentRoomLabel = cipherSolved
    ? 'Room 3 · Clockwork Gallery'
    : libraryUnlocked
      ? 'Room 2 · Forgotten Library'
      : 'Room 1 · Haunted Foyer';

  return (
    <div className={`gift-split-layout ${scareMsg ? 'scare-shake' : ''}`}>
      <div className="gift-3d-viewport" ref={mountRef} aria-label="Interactive 3D Haunted Mansion">
        {scareMsg && (
          <div className="ghost-scare-overlay" role="alert">
            <div className="ghost-silhouette">
              <span className="ghost-eyes"><i /><i /></span>
            </div>
            <p>{scareMsg}</p>
          </div>
        )}
      </div>

      <div className="gift-control-panel">
        <div className="panel-row-between">
          <strong className="panel-status">{currentRoomLabel}</strong>
          <button
            type="button"
            className="chip-btn"
            onClick={() => {
              playerRef.current = { x: 0, z: 2.0, yaw: 0 };
              setWhisper('Returned to the Foyer entrance. Drag to look around or tap objects in 3D.');
            }}
          >
            Reset Pos
          </button>
        </div>

        <p className="horror-whisper">{whisper}</p>

        {/* Quick 3D Room Hotspots (always visible so users can tap directly OR click in 3D!) */}
        <div className="chip-grid">
          {!libraryUnlocked && (
            <>
              <button
                type="button"
                className={`chip-btn ${paintingSlid ? 'active' : ''}`}
                onClick={() => {
                  setPaintingSlid(true);
                  setWhisper('Slid painting aside! Carved wall note: “THE CLOCK STOPPED AT 11:45”');
                  if (!paintingSlid) triggerGhostScare('A pale ghost flashes behind the cracked window!');
                }}
              >
                {paintingSlid ? '✓ Painting (11:45)' : 'Slide Painting'}
              </button>
              <button
                type="button"
                className={`chip-btn ${rugPulled ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.ensureContext();
                  audioEngine.playHorrorCue('clue');
                  setRugPulled(true);
                  setHasWindingKey(true);
                  setWhisper('Pulled back the crimson rug & grabbed the Silver Winding Key!');
                }}
              >
                {hasWindingKey ? '✓ Silver Key' : 'Pull Rug Corner'}
              </button>
              <button
                type="button"
                className={`chip-btn ${musicBoxOpened ? 'active' : ''}`}
                disabled={!hasWindingKey}
                onClick={() => {
                  audioEngine.ensureContext();
                  audioEngine.playHorrorCue('musicbox');
                  setMusicBoxOpened(true);
                  setLibraryUnlocked(true);
                  setWhisper('Music box opened Library Door! Scroll: “Winter Snow → Crimson Heart → Midnight Star → Silent Bell”');
                }}
              >
                {musicBoxOpened ? '✓ Music Box' : 'Wind Music Box'}
              </button>
            </>
          )}

          {libraryUnlocked && !cipherSolved && (
            <>
              <button type="button" className={`chip-btn ${booksSolved ? 'active' : ''}`} onClick={() => setActiveModal('books')}>
                {booksSolved ? '✓ Books Ordered' : 'Arrange 4 Books'}
              </button>
              <button
                type="button"
                className={`chip-btn ${cipherSolved ? 'active' : ''}`}
                disabled={!booksSolved}
                onClick={() => setActiveModal('cipher')}
              >
                {cipherSolved ? '✓ Cipher Solved' : 'Spin Cipher Wheel'}
              </button>
            </>
          )}

          {cipherSolved && (
            <>
              <button type="button" className={`chip-btn ${clockSolved ? 'active' : ''}`} onClick={() => setActiveModal('clock')}>
                {clockSolved ? '✓ Clock 11:45' : 'Set Clock Hands'}
              </button>
              <button type="button" className={`chip-btn ${mirrorCleared ? 'active' : ''}`} onClick={() => setActiveModal('mirror')}>
                {mirrorCleared ? '✓ Mirror (1225)' : 'Wipe Frosted Mirror'}
              </button>
              <button
                type="button"
                className="chip-btn active"
                disabled={!clockSolved || !mirrorCleared}
                onClick={() => setActiveModal('padlock')}
              >
                Unlock Attic Padlock
              </button>
            </>
          )}
        </div>

        <div className="dpad-controls" aria-label="3D exploration controls">
          <button
            type="button"
            className="chip-btn"
            onPointerDown={() => {
              audioEngine.ensureContext();
              moveStateRef.current.forward = 1;
            }}
            onPointerUp={() => {
              moveStateRef.current.forward = 0;
            }}
            onPointerLeave={() => {
              moveStateRef.current.forward = 0;
            }}
          >
            ↑ Walk Forward
          </button>
          <div className="dpad-row">
            <button
              type="button"
              className="chip-btn"
              onPointerDown={() => {
                audioEngine.ensureContext();
                moveStateRef.current.turn = 1;
              }}
              onPointerUp={() => {
                moveStateRef.current.turn = 0;
              }}
              onPointerLeave={() => {
                moveStateRef.current.turn = 0;
              }}
            >
              ↺ Turn Left
            </button>
            <button
              type="button"
              className="chip-btn"
              onPointerDown={() => {
                audioEngine.ensureContext();
                moveStateRef.current.forward = -1;
              }}
              onPointerUp={() => {
                moveStateRef.current.forward = 0;
              }}
              onPointerLeave={() => {
                moveStateRef.current.forward = 0;
              }}
            >
              ↓ Step Back
            </button>
            <button
              type="button"
              className="chip-btn"
              onPointerDown={() => {
                audioEngine.ensureContext();
                moveStateRef.current.turn = -1;
              }}
              onPointerUp={() => {
                moveStateRef.current.turn = 0;
              }}
              onPointerLeave={() => {
                moveStateRef.current.turn = 0;
              }}
            >
              Turn Right ↻
            </button>
          </div>
          <span className="mono-metric">Drag inside 3D view to look around · Click glowing objects!</span>
        </div>
      </div>

      {/* Tactile Puzzle Modals */}
      {activeModal === 'books' && (
        <BookshelfModal
          onJumpScare={() => triggerGhostScare('A ghostly face lunges from between the dusty shelves!')}
          onSolved={() => {
            setBooksSolved(true);
            setActiveModal(null);
            setWhisper('Secret drawer opened! Now spin the Brass Cipher Wheel to decode “HFKR”.');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'cipher' && (
        <CipherWheelModal
          onSolved={() => {
            setCipherSolved(true);
            setActiveModal(null);
            playerRef.current.z = -18.5;
            setWhisper('The Secret Bookcase Passage opens into the Clockwork Gallery! Walk forward or inspect the Clock & Mirror.');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'clock' && (
        <GrandfatherClockModal
          onSolved={() => {
            setClockSolved(true);
            setActiveModal(null);
            setWhisper('The Grandfather Clock chimes 11:45! Now wipe the Frosted Mirror on the right wall.');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'mirror' && (
        <FrostedMirrorModal
          onScare={() => triggerGhostScare('In the cleared mirror, a tall shadow looms behind your shoulder! Code: 1 2 2 5')}
          onSolved={() => {
            setMirrorCleared(true);
            setActiveModal(null);
            setWhisper('Code 1-2-2-5 uncovered! Click the Attic Stairwell Padlock to unlock it.');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'padlock' && (
        <PadlockModal
          onSolved={() => {
            setActiveModal(null);
            audioEngine.playHorrorCue('jumpscare');
            setStage('chase');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
