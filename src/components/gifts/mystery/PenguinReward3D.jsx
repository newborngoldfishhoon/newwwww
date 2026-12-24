import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../../utils/audioEngine';

function createReferencePenguin({ isBack = false } = {}) {
  const penguin = new THREE.Group();

  // Exact soft periwinkle-cornflower blue plush from reference photo (#6795f5)
  const bluePlushMat = new THREE.MeshPhysicalMaterial({
    color: '#6795f5',
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.95,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color('#bfd6ff'),
  });

  const whitePlushMat = new THREE.MeshPhysicalMaterial({
    color: '#fdfbf7',
    roughness: 0.94,
    sheen: 0.6,
    sheenColor: new THREE.Color('#ffffff'),
  });

  const orangePlushMat = new THREE.MeshStandardMaterial({
    color: '#f3a134',
    roughness: 0.7,
  });

  const eyeLineMat = new THREE.MeshBasicMaterial({ color: '#2b2421' });

  // Plump rounded egg-shaped plush body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.58, 30, 24), bluePlushMat);
  body.scale.set(0.98, 1.14, 0.92);
  body.position.y = 0.64;
  penguin.add(body);

  // Soft white oval belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 20), whitePlushMat);
  belly.scale.set(0.86, 1.04, 0.52);
  belly.position.set(0, 0.58, 0.34);
  penguin.add(belly);

  // Rounded head seamlessly meeting body
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 28, 24), bluePlushMat);
  head.scale.set(1.04, 0.98, 0.96);
  head.position.set(0, 1.32, 0.03);
  penguin.add(head);

  // 3 tiny cute fluffy feather tufts on crown (just like reference photo)
  [-0.07, 0, 0.075].forEach((tx, idx) => {
    const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.075, 6, 10), bluePlushMat);
    tuft.position.set(tx, 1.74 + (idx === 1 ? 0.02 : 0), 0.02);
    tuft.rotation.z = (idx - 1) * -0.28;
    penguin.add(tuft);
  });

  // Heart-shaped white face patch (two overlapping cheek ovals + center bridge)
  [-0.13, 0.13].forEach((fx) => {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 18), whitePlushMat);
    lobe.scale.set(0.95, 1.12, 0.52);
    lobe.position.set(fx, 1.29, 0.29);
    penguin.add(lobe);
  });

  // Peaceful closed curved eyes (◡ ◡) matching the reference illustration
  [-0.15, 0.15].forEach((ex) => {
    const eyeArc = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 8, 16, Math.PI), eyeLineMat);
    eyeArc.rotation.z = Math.PI; // U-curve smiling closed eye
    eyeArc.position.set(ex, 1.33, 0.43);
    penguin.add(eyeArc);
  });

  // Small cute rounded golden-orange plush beak
  const upperBeak = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), orangePlushMat);
  upperBeak.scale.set(1.15, 0.72, 1.1);
  upperBeak.position.set(0, 1.25, 0.47);
  penguin.add(upperBeak);

  // Two cute flat rounded golden-orange plush feet
  [-0.2, 0.2].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), orangePlushMat);
    foot.scale.set(1.05, 0.42, 1.45);
    foot.position.set(fx, 0.06, 0.24);
    penguin.add(foot);
  });

  // Soft hugging flipper arms
  const flipperGeo = new THREE.CapsuleGeometry(0.11, 0.38, 10, 16);
  const armPivot = new THREE.Group();
  armPivot.position.set(isBack ? -0.45 : 0.45, 0.96, 0.12);
  const arm = new THREE.Mesh(flipperGeo, bluePlushMat);
  arm.scale.set(1.0, 1.0, 0.65);
  arm.position.set(isBack ? -0.14 : 0.14, -0.02, 0.18);
  arm.rotation.z = isBack ? 1.18 : -1.18;
  arm.rotation.y = isBack ? 0.45 : -0.45;
  armPivot.add(arm);
  penguin.add(armPivot);

  return { group: penguin, armPivot };
}

export default function PenguinReward3D({ onReplay }) {
  const mountRef = useRef(null);
  const [unwrapped, setUnwrapped] = useState(false);
  const [toffeeClaimed, setToffeeClaimed] = useState(false);
  const [hugging, setHugging] = useState(false);

  const unwrappedRef = useRef(unwrapped);
  unwrappedRef.current = unwrapped;
  const huggingRef = useRef(hugging);
  huggingRef.current = hugging;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1c1424');
    scene.fog = new THREE.FogExp2('#1c1424', 0.04);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 40);
    camera.position.set(0, 1.68, 4.75);
    camera.lookAt(0, 1.05, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    const key = new THREE.DirectionalLight('#fff5e6', 2.0);
    key.position.set(2.5, 5, 4);
    const rim = new THREE.PointLight('#ffb8d0', 11, 14);
    rim.position.set(-2.5, 2.8, -1.5);
    const warmFront = new THREE.PointLight('#ffe0a8', 9, 12);
    warmFront.position.set(0.4, 1.5, 2.6);
    scene.add(key, rim, warmFront, new THREE.HemisphereLight('#fff0f6', '#2b1e2e', 1.35));

    // Velvet gift cushion pedestal
    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.82, 0.28, 36),
      new THREE.MeshStandardMaterial({ color: '#6b182c', roughness: 0.78 })
    );
    cushion.position.y = 0.14;
    scene.add(cushion);

    // --- Cute Golden Wrapped Toffee (left side) ---
    const toffeeGroup = new THREE.Group();
    toffeeGroup.position.set(-1.2, 0.42, 0.56);
    toffeeGroup.rotation.y = 0.35;
    const caramelMat = new THREE.MeshStandardMaterial({ color: '#e5993b', roughness: 0.26, metalness: 0.15 });
    const wrapperGold = new THREE.MeshStandardMaterial({ color: '#f7cf68', roughness: 0.25, metalness: 0.75 });
    const ribbonRed = new THREE.MeshStandardMaterial({ color: '#db3749', roughness: 0.42 });

    const toffeeCenter = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.2, 8, 16), caramelMat);
    toffeeCenter.rotation.z = Math.PI / 2;
    const twistL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 10), wrapperGold);
    twistL.rotation.z = -Math.PI / 2;
    twistL.position.x = -0.22;
    const twistR = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 10), wrapperGold);
    twistR.rotation.z = Math.PI / 2;
    twistR.position.x = 0.22;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 8, 20), ribbonRed);
    band.rotation.y = Math.PI / 2;
    toffeeGroup.add(toffeeCenter, twistL, twistR, band);
    scene.add(toffeeGroup);

    // --- Pair of Periwinkle-Blue Hugging Penguin Soft Toys (matching reference photo!) ---
    const hugPair = new THREE.Group();
    hugPair.position.set(0.24, 0.28, 0);

    const frontPenguin = createReferencePenguin({ isBack: false });
    frontPenguin.group.position.set(-0.28, 0, 0.24);
    frontPenguin.group.rotation.y = 0.36;
    frontPenguin.group.rotation.z = -0.09; // Tilting affectionately into the hug

    const backPenguin = createReferencePenguin({ isBack: true });
    backPenguin.group.position.set(0.24, 0.22, -0.18);
    backPenguin.group.rotation.y = -0.32;
    backPenguin.group.rotation.z = 0.08;
    backPenguin.group.scale.setScalar(1.03);

    hugPair.add(frontPenguin.group, backPenguin.group);
    scene.add(hugPair);

    // Floating warm golden sparkles
    const pCount = 140;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 6;
      pPos[i * 3 + 1] = Math.random() * 3.8;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const sparkles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: '#ffdf9e', size: 0.06, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    scene.add(sparkles);

    let dragging = false;
    let lastX = 0;
    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e) => {
      if (!dragging) return;
      hugPair.rotation.y += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const clock = new THREE.Clock();
    let raf = 0;
    let hugProgress = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const targetHug = huggingRef.current ? 1 : 0;
      hugProgress += (targetHug - hugProgress) * 0.09;

      hugPair.position.y = 0.28 + Math.sin(elapsed * 2.0) * 0.025;
      hugPair.position.z = hugProgress * 0.6;
      hugPair.scale.setScalar(unwrappedRef.current ? 0.94 + hugProgress * 0.14 : 0.01);

      // Extra cozy snuggle rock during hug
      frontPenguin.group.rotation.z = -0.09 - hugProgress * 0.06 + Math.sin(elapsed * 2.4) * 0.025;
      backPenguin.group.rotation.z = 0.08 + hugProgress * 0.06 - Math.sin(elapsed * 2.4) * 0.025;
      frontPenguin.armPivot.rotation.y = hugProgress * 0.28;
      backPenguin.armPivot.rotation.y = -hugProgress * 0.28;

      toffeeGroup.rotation.y = elapsed * 0.8;
      toffeeGroup.position.y = 0.42 + Math.sin(elapsed * 2.6) * 0.04;
      toffeeGroup.visible = unwrappedRef.current;

      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < pCount; i++) {
        arr[i * 3 + 1] += dt * 0.24;
        if (arr[i * 3 + 1] > 3.8) arr[i * 3 + 1] = 0.1;
      }
      pGeo.attributes.position.needsUpdate = true;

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

  const revealGifts = () => {
    audioEngine.ensureContext();
    audioEngine.playGiftOpen();
    audioEngine.playHorrorCue('warmth');
    setUnwrapped(true);
  };

  const giveHug = () => {
    audioEngine.ensureContext();
    audioEngine.playHorrorCue('warmth');
    setHugging(true);
    window.setTimeout(() => setHugging(false), 2600);
  };

  return (
    <div className="gift-split-layout">
      <div className="gift-3d-viewport" ref={mountRef} aria-label="Hugging Penguin Soft Toy and Toffee Gift" />
      <div className="gift-control-panel">
        <div className="panel-row-between">
          <strong className="panel-status">
            {unwrapped ? 'Mystery Solved · Special Gift for You' : 'Attic Sanctuary Unlocked'}
          </strong>
          <button type="button" className="chip-btn" onClick={onReplay}>
            Replay Mystery
          </button>
        </div>

        <p className="horror-whisper">
          {!unwrapped
            ? 'The shadows vanish in warm golden candlelight. A sweet little reward is waiting just for you inside…'
            : hugging
              ? 'The soft periwinkle penguins snuggle tightly in the warmest Christmas hug! ❤️'
              : 'You conquered Blackwood Manor! Here is a sweet golden caramel toffee and your adorable hugging penguin soft toy—gifted with all my warmth.'}
        </p>

        {!unwrapped ? (
          <button type="button" className="gold-primary-btn" onClick={revealGifts}>
            <span>Open Your Reward Gift</span>
            <span aria-hidden="true">✦</span>
          </button>
        ) : (
          <div className="chip-grid">
            <button type="button" className="chip-btn active" onClick={giveHug}>
              {hugging ? 'Sending a Cozy Hug… ❤️' : 'Accept Cozy Hug'}
            </button>
            <button
              type="button"
              className={`chip-btn ${toffeeClaimed ? 'active' : ''}`}
              onClick={() => {
                audioEngine.ensureContext();
                audioEngine.playTone(784, 0.35, 0.08, 'triangle');
                setToffeeClaimed(true);
              }}
            >
              {toffeeClaimed ? 'Sweet Toffee Unwrapped! 🍬' : 'Unwrap Golden Toffee'}
            </button>
          </div>
        )}
        <span className="mono-metric">Drag the hugging penguins to admire them from every angle</span>
      </div>
    </div>
  );
}
