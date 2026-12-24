import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../../utils/audioEngine';

function createReferencePenguin({ isBack = false } = {}) {
  const penguin = new THREE.Group();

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

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.58, 30, 24), bluePlushMat);
  body.scale.set(0.98, 1.14, 0.92);
  body.position.y = 0.64;
  penguin.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 20), whitePlushMat);
  belly.scale.set(0.86, 1.04, 0.52);
  belly.position.set(0, 0.58, 0.34);
  penguin.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 28, 24), bluePlushMat);
  head.scale.set(1.04, 0.98, 0.96);
  head.position.set(0, 1.32, 0.03);
  penguin.add(head);

  [-0.07, 0, 0.075].forEach((tx, idx) => {
    const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.075, 6, 10), bluePlushMat);
    tuft.position.set(tx, 1.74 + (idx === 1 ? 0.02 : 0), 0.02);
    tuft.rotation.z = (idx - 1) * -0.28;
    penguin.add(tuft);
  });

  [-0.13, 0.13].forEach((fx) => {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 18), whitePlushMat);
    lobe.scale.set(0.95, 1.12, 0.52);
    lobe.position.set(fx, 1.29, 0.29);
    penguin.add(lobe);
  });

  [-0.15, 0.15].forEach((ex) => {
    const eyeArc = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 8, 16, Math.PI), eyeLineMat);
    eyeArc.rotation.z = Math.PI;
    eyeArc.position.set(ex, 1.33, 0.43);
    penguin.add(eyeArc);
  });

  const upperBeak = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), orangePlushMat);
  upperBeak.scale.set(1.15, 0.72, 1.1);
  upperBeak.position.set(0, 1.25, 0.47);
  penguin.add(upperBeak);

  [-0.2, 0.2].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), orangePlushMat);
    foot.scale.set(1.05, 0.42, 1.45);
    foot.position.set(fx, 0.06, 0.24);
    penguin.add(foot);
  });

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
    scene.fog = new THREE.FogExp2('#1c1424', 0.038);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 40);
    camera.position.set(0, 1.68, 4.7);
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

    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.9, 0.28, 36),
      new THREE.MeshStandardMaterial({ color: '#6b182c', roughness: 0.78 })
    );
    cushion.position.y = 0.14;
    scene.add(cushion);

    // Cute Wrapped Gift Box (disappears in golden burst when clicked/unwrapped)
    const giftWrap = new THREE.Group();
    const boxBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.0, 1.4),
      new THREE.MeshStandardMaterial({ color: '#9c1d2e', roughness: 0.45 })
    );
    boxBody.position.y = 0.78;
    const ribA = new THREE.Mesh(
      new THREE.BoxGeometry(1.44, 1.02, 0.2),
      new THREE.MeshStandardMaterial({ color: '#f3cb68', metalness: 0.65, roughness: 0.28 })
    );
    ribA.position.y = 0.78;
    const ribB = ribA.clone();
    ribB.rotation.y = Math.PI / 2;
    giftWrap.add(boxBody, ribA, ribB);
    scene.add(giftWrap);

    // Cute Golden Wrapped Toffee
    const toffeeGroup = new THREE.Group();
    toffeeGroup.position.set(-1.18, 0.45, 0.56);
    toffeeGroup.rotation.y = 0.35;
    const caramelMat = new THREE.MeshStandardMaterial({ color: '#e5993b', roughness: 0.26, metalness: 0.15 });
    const wrapperGold = new THREE.MeshStandardMaterial({ color: '#f7cf68', roughness: 0.25, metalness: 0.75 });
    const ribbonRed = new THREE.MeshStandardMaterial({ color: '#db3749', roughness: 0.42 });

    const toffeeCenter = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 8, 16), caramelMat);
    toffeeCenter.rotation.z = Math.PI / 2;
    const twistL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 10), wrapperGold);
    twistL.rotation.z = -Math.PI / 2;
    twistL.position.x = -0.24;
    const twistR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 10), wrapperGold);
    twistR.rotation.z = Math.PI / 2;
    twistR.position.x = 0.24;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 8, 20), ribbonRed);
    band.rotation.y = Math.PI / 2;
    toffeeGroup.add(toffeeCenter, twistL, twistR, band);
    scene.add(toffeeGroup);

    // Reference Periwinkle-Blue Hugging Penguin Pair
    const hugPair = new THREE.Group();
    hugPair.position.set(0.24, 0.28, 0);

    const frontPenguin = createReferencePenguin({ isBack: false });
    frontPenguin.group.position.set(-0.28, 0, 0.24);
    frontPenguin.group.rotation.y = 0.36;
    frontPenguin.group.rotation.z = -0.09;

    const backPenguin = createReferencePenguin({ isBack: true });
    backPenguin.group.position.set(0.24, 0.22, -0.18);
    backPenguin.group.rotation.y = -0.32;
    backPenguin.group.rotation.z = 0.08;
    backPenguin.group.scale.setScalar(1.03);

    hugPair.add(frontPenguin.group, backPenguin.group);
    scene.add(hugPair);

    // Sparkles
    const pCount = 150;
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
    let dragDist = 0;
    let lastX = 0;
    const onDown = (e) => {
      dragging = true;
      dragDist = 0;
      lastX = e.clientX;
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      dragDist += Math.abs(dx);
      hugPair.rotation.y += dx * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (dragDist < 8) {
        audioEngine.ensureContext();
        if (!unwrappedRef.current) {
          audioEngine.playGiftOpen();
          audioEngine.playHorrorCue('warmth');
          setUnwrapped(true);
        } else {
          audioEngine.playHorrorCue('warmth');
          setHugging(true);
          window.setTimeout(() => setHugging(false), 2400);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const clock = new THREE.Clock();
    let raf = 0;
    let revealScale = 0.01;
    let hugProgress = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      giftWrap.visible = !unwrappedRef.current;
      giftWrap.rotation.y = Math.sin(elapsed * 0.8) * 0.15;

      if (unwrappedRef.current) {
        revealScale = Math.min(1, revealScale + dt * 2.2);
      }

      const targetHug = huggingRef.current ? 1 : 0;
      hugProgress += (targetHug - hugProgress) * 0.09;

      hugPair.position.y = 0.28 + Math.sin(elapsed * 2.0) * 0.025;
      hugPair.position.z = hugProgress * 0.65;
      hugPair.scale.setScalar(unwrappedRef.current ? revealScale * (0.96 + hugProgress * 0.14) : 0.001);

      frontPenguin.group.rotation.z = -0.09 - hugProgress * 0.06 + Math.sin(elapsed * 2.4) * 0.025;
      backPenguin.group.rotation.z = 0.08 + hugProgress * 0.06 - Math.sin(elapsed * 2.4) * 0.025;
      frontPenguin.armPivot.rotation.y = hugProgress * 0.28;
      backPenguin.armPivot.rotation.y = -hugProgress * 0.28;

      toffeeGroup.rotation.y = elapsed * 0.8;
      toffeeGroup.position.y = 0.45 + Math.sin(elapsed * 2.6) * 0.04;
      toffeeGroup.scale.setScalar(unwrappedRef.current ? revealScale : 0.001);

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

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        ref={mountRef}
        className="gift-3d-viewport"
        style={{ height: '100%', borderRadius: '18px' }}
        aria-label="Tap 3D gift to unwrap your hugging penguins and toffee"
      />
      <div style={{ position: 'absolute', top: '14px', right: '14px', display: 'flex', gap: '8px' }}>
        {!unwrapped ? (
          <button
            type="button"
            className="gold-primary-btn"
            onClick={() => {
              audioEngine.ensureContext();
              audioEngine.playGiftOpen();
              audioEngine.playHorrorCue('warmth');
              setUnwrapped(true);
            }}
          >
            <span>🎁</span>
          </button>
        ) : (
          <button
            type="button"
            className="chip-btn active"
            onClick={() => {
              audioEngine.ensureContext();
              audioEngine.playHorrorCue('warmth');
              setHugging(true);
              window.setTimeout(() => setHugging(false), 2400);
            }}
          >
            🤗
          </button>
        )}
        <button type="button" className="chip-btn" onClick={onReplay} title="Replay">
          ↻
        </button>
      </div>
    </div>
  );
}
