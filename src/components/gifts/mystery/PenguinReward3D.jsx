import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../../utils/audioEngine';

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
    scene.background = new THREE.Color('#191221');
    scene.fog = new THREE.FogExp2('#191221', 0.045);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 40);
    camera.position.set(0, 1.65, 4.4);
    camera.lookAt(0, 1.05, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // Warm cozy lighting & soft pink-gold rim
    const key = new THREE.DirectionalLight('#fff2dc', 2.0);
    key.position.set(2.5, 5, 4);
    const rim = new THREE.PointLight('#ffadc6', 10, 12);
    rim.position.set(-2.5, 2.8, -1.5);
    const warmFloor = new THREE.PointLight('#ffd584', 8, 10);
    warmFloor.position.set(0, 1.2, 2.2);
    scene.add(key, rim, warmFloor, new THREE.HemisphereLight('#ffe6f0', '#2b1b28', 1.2));

    // Velvet gift cushion pedestal
    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.65, 0.3, 32),
      new THREE.MeshStandardMaterial({ color: '#6b182c', roughness: 0.78 })
    );
    cushion.position.y = 0.15;
    scene.add(cushion);

    // --- Cute Golden Wrapped Toffee (left side) ---
    const toffeeGroup = new THREE.Group();
    toffeeGroup.position.set(-1.12, 0.44, 0.42);
    toffeeGroup.rotation.y = 0.38;
    const caramelMat = new THREE.MeshStandardMaterial({ color: '#e2963b', roughness: 0.28, metalness: 0.15 });
    const wrapperGold = new THREE.MeshStandardMaterial({ color: '#f5cb66', roughness: 0.25, metalness: 0.75 });
    const ribbonRed = new THREE.MeshStandardMaterial({ color: '#d9384a', roughness: 0.45 });

    const toffeeCenter = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 8, 16), caramelMat);
    toffeeCenter.rotation.z = Math.PI / 2;
    const twistL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 10), wrapperGold);
    twistL.rotation.z = -Math.PI / 2;
    twistL.position.x = -0.24;
    const twistR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 10), wrapperGold);
    twistR.rotation.z = Math.PI / 2;
    twistR.position.x = 0.24;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 8, 20), ribbonRed);
    band.rotation.y = Math.PI / 2;
    toffeeGroup.add(toffeeCenter, twistL, twistR, band);
    scene.add(toffeeGroup);

    // --- Adorable 3D Hugging Penguin Soft Toy (plush velvet/fleece material) ---
    const penguin = new THREE.Group();
    penguin.position.set(0.22, 0.3, 0);

    const coatMat = new THREE.MeshStandardMaterial({ color: '#2b3446', roughness: 0.92 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: '#fcf8f2', roughness: 0.95 });
    const beakMat = new THREE.MeshStandardMaterial({ color: '#f59f3d', roughness: 0.65 });
    const blushMat = new THREE.MeshStandardMaterial({ color: '#f7a1b0', roughness: 0.8 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#c42b3c', roughness: 0.88 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.15 });
    const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

    // Plump plush torso
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 24), coatMat);
    body.scale.set(0.98, 1.12, 0.92);
    body.position.y = 0.68;
    penguin.add(body);

    // Soft cream heart-curved belly patch
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.51, 24, 20), bellyMat);
    belly.scale.set(0.92, 1.05, 0.62);
    belly.position.set(0, 0.64, 0.28);
    penguin.add(belly);

    // Cute rounded head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 26, 22), coatMat);
    head.scale.set(1.06, 0.96, 0.98);
    head.position.set(0, 1.42, 0.04);
    penguin.add(head);

    // White cheek patches
    [-0.17, 0.17].forEach((cx) => {
      const facePatch = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), bellyMat);
      facePatch.scale.set(1, 1.08, 0.55);
      facePatch.position.set(cx, 1.38, 0.31);
      penguin.add(facePatch);
    });

    // Big sparkling kawaii plush eyes
    [-0.17, 0.17].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), eyeMat);
      eye.position.set(ex, 1.46, 0.43);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), shineMat);
      glint.position.set(ex + 0.02, 1.485, 0.485);
      penguin.add(eye, glint);
    });

    // Rosy plush cheeks
    [-0.27, 0.27].forEach((bx) => {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), blushMat);
      blush.scale.set(1.3, 0.8, 0.45);
      blush.position.set(bx, 1.34, 0.41);
      penguin.add(blush);
    });

    // Rounded cute plush beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 16), beakMat);
    beak.rotation.x = Math.PI / 2 + 0.1;
    beak.position.set(0, 1.36, 0.51);
    penguin.add(beak);

    // Cozy knitted red scarf around neck
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.085, 12, 28), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.11, 0.06);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.06), scarfMat);
    scarfTail.position.set(0.24, 0.94, 0.38);
    scarfTail.rotation.z = -0.22;
    penguin.add(scarf, scarfTail);

    // Open-arms Hugging Flippers (pivoted at shoulders so they open wide & hug!)
    const flipperGeo = new THREE.CapsuleGeometry(0.13, 0.34, 10, 14);
    const leftFlipperPivot = new THREE.Group();
    leftFlipperPivot.position.set(-0.52, 0.96, 0.1);
    const leftFlipper = new THREE.Mesh(flipperGeo, coatMat);
    leftFlipper.position.set(-0.18, -0.05, 0.12);
    leftFlipper.rotation.z = 0.85;
    leftFlipper.rotation.y = 0.55;
    leftFlipperPivot.add(leftFlipper);

    const rightFlipperPivot = new THREE.Group();
    rightFlipperPivot.position.set(0.52, 0.96, 0.1);
    const rightFlipper = new THREE.Mesh(flipperGeo, coatMat);
    rightFlipper.position.set(0.18, -0.05, 0.12);
    rightFlipper.rotation.z = -0.85;
    rightFlipper.rotation.y = -0.55;
    rightFlipperPivot.add(rightFlipper);
    penguin.add(leftFlipperPivot, rightFlipperPivot);

    // Little orange plush feet
    [-0.24, 0.24].forEach((fx) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), beakMat);
      foot.scale.set(1.0, 0.52, 1.45);
      foot.position.set(fx, 0.07, 0.3);
      penguin.add(foot);
    });

    scene.add(penguin);

    // Floating warm golden sparkles & hearts
    const pCount = 120;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 6;
      pPos[i * 3 + 1] = Math.random() * 3.5;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const sparkles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: '#ffd994', size: 0.06, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })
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
      penguin.rotation.y += (e.clientX - lastX) * 0.012;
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

      // Gentle breathing bob & hugging pose animation
      const targetHug = huggingRef.current ? 1 : 0;
      hugProgress += (targetHug - hugProgress) * 0.08;

      penguin.position.y = 0.3 + Math.sin(elapsed * 2.1) * 0.025;
      penguin.position.z = hugProgress * 0.75;
      penguin.scale.setScalar(unwrappedRef.current ? 1 + hugProgress * 0.14 : 0.01);

      // Adorable open-arms hugging pose (waves softly, then wraps forward during hug)
      leftFlipperPivot.rotation.y = -0.35 + hugProgress * 0.85 + Math.sin(elapsed * 2.8) * 0.08;
      rightFlipperPivot.rotation.y = 0.35 - hugProgress * 0.85 - Math.sin(elapsed * 2.8) * 0.08;

      toffeeGroup.rotation.y = elapsed * 0.8;
      toffeeGroup.position.y = 0.44 + Math.sin(elapsed * 2.6) * 0.04;
      toffeeGroup.visible = unwrappedRef.current;

      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < pCount; i++) {
        arr[i * 3 + 1] += dt * 0.25;
        if (arr[i * 3 + 1] > 3.5) arr[i * 3 + 1] = 0.1;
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
      <div className="gift-3d-viewport" ref={mountRef} aria-label="Special Reward Gift Reveal" />
      <div className="gift-control-panel">
        <div className="panel-row-between">
          <strong className="panel-status">
            {unwrapped ? 'Mystery Solved · Your Special Reward' : 'Attic Sanctuary Unlocked'}
          </strong>
          <button type="button" className="chip-btn" onClick={onReplay}>
            Replay Mystery
          </button>
        </div>

        <p className="horror-whisper">
          {!unwrapped
            ? 'The shadows vanish in warm golden light. Someone left a sweet little surprise waiting just for you inside the sanctuary…'
            : hugging
              ? 'The penguin plushie wraps its soft flippers around you in the warmest hug! ♥'
              : 'You conquered Blackwood Manor! Here is a sweet golden caramel toffee and an adorable hugging penguin soft toy—gifted with warmth.'}
        </p>

        {!unwrapped ? (
          <button type="button" className="gold-primary-btn" onClick={revealGifts}>
            <span>Open Your Reward Gift</span>
            <span aria-hidden="true">✦</span>
          </button>
        ) : (
          <div className="chip-grid">
            <button type="button" className="chip-btn active" onClick={giveHug}>
              {hugging ? 'Hugging You Tightly… ♥' : 'Accept Penguin Hug'}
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
        <span className="mono-metric">Drag the penguin plushie to view it from every side</span>
      </div>
    </div>
  );
}
