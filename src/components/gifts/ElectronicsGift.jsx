import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getWoodTexture } from '../../utils/proceduralTextures';

const COMPONENTS = [
  { id: 'laptop', label: 'Laptop', spec: '16-core Workstation · Live Serial Monitor & Logic Analyzer', metric: '19.5V DC · 65W', cam: [-1.45, 1.95, 2.35], target: [-1.35, 0.55, -0.35] },
  { id: 'motherboard', label: 'Motherboard & CPU', spec: 'ATX PCB · Gold-Pin Processor, RGB Dual-Channel RAM & M.2 NVMe SSD', metric: '1.25V Vcore · 4.8 GHz', cam: [0.3, 2.45, 2.1], target: [0.25, 0.25, -0.45] },
  { id: 'gpu', label: 'GPU', spec: 'Dual-Axial Graphics Card · Copper Heatpipes & RGB Shroud', metric: '12.0V PCIe · 2400 RPM', cam: [1.55, 1.85, 2.15], target: [0.95, 0.42, -0.45] },
  { id: 'boards', label: 'Arduino & Raspberry Pi', spec: 'ATmega328P Microcontroller + ARM Quad-Core SBC GPIO Header', metric: '5.00V / 3.30V Logic', cam: [-1.05, 1.85, 2.55], target: [-0.95, 0.22, 0.85] },
  { id: 'breadboard', label: 'Breadboard & Passives', spec: '830-Tie Breadboard, Jumper Wires, Resistors, Capacitors & LEDs', metric: '220 Ω · 100 µF · 20 mA', cam: [0.52, 1.75, 2.6], target: [0.48, 0.2, 0.85] },
  { id: 'sensors', label: 'Sensors & Multimeter', spec: 'Ultrasonic HC-SR04, Temp Sensor & True-RMS Backlit Multimeter', metric: '40 kHz · 5.01 V', cam: [1.8, 1.95, 2.45], target: [1.68, 0.25, 0.78] },
  { id: 'robotics', label: 'Robotics Servo Arm', spec: 'High-Torque Metal-Gear Servo Actuator & Articulated Gripper', metric: 'PWM 50 Hz · 180°', cam: [2.15, 2.1, 2.05], target: [1.88, 0.75, -0.35] },
];

function makeCanvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLaptopScreenTexture() {
  return makeCanvasTex(512, 320, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#09192b');
    grad.addColorStop(1, '#0d293e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Header bar
    ctx.fillStyle = '#11354f';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#4be8c0';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('LAB OS · OSCILLOSCOPE & FIRMWARE', 14, 19);

    // Code lines on left
    const codeCols = ['#6ee7b7', '#93c5fd', '#fcd34d', '#f9a8d4'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = codeCols[i % codeCols.length];
      ctx.fillRect(16 + (i % 3) * 14, 48 + i * 24, 90 + ((i * 47) % 110), 8);
    }

    // Oscilloscope grid & glowing waveform on right
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.2)';
    ctx.lineWidth = 1;
    for (let x = 270; x < w - 16; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 46);
      ctx.lineTo(x, 220);
      ctx.stroke();
    }
    ctx.strokeStyle = '#38f2c2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 270; x <= w - 16; x += 4) {
      const y = 132 + Math.sin((x - 270) * 0.075) * 44;
      if (x === 270) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Circuit schematic box bottom right
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(280, 240, 204, 58);
    ctx.fillStyle = '#fde68a';
    ctx.font = '12px monospace';
    ctx.fillText('PWM: 50Hz | VCC: 5.01V', 298, 274);
  });
}

function createKeyboardTexture() {
  return makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1b222e';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 14; c++) {
        ctx.fillStyle = '#2c3647';
        ctx.fillRect(24 + c * 33, 20 + r * 30, 27, 23);
        ctx.fillStyle = r === 4 ? '#38e8b8' : '#7dd3fc';
        ctx.fillRect(26 + c * 33, 40 + r * 30, 23, 2);
      }
    }
    ctx.fillStyle = '#252f3f';
    ctx.strokeStyle = '#3ee6bc';
    ctx.lineWidth = 2;
    ctx.fillRect(175, 180, 160, 58);
    ctx.strokeRect(175, 180, 160, 58);
  });
}

function createPcbTexture(bgColor = '#0c4f3d', traceColor = '#d4af5a') {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = traceColor;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    for (let i = 24; i < w; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 16);
      ctx.lineTo(i, h - 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, i);
      ctx.lineTo(w - 16, i);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = traceColor;
    for (let y = 36; y < h - 20; y += 48) {
      for (let x = 36; x < w - 20; x += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
}

function createBreadboardTexture() {
  return makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f5f2ea';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(16, 18, w - 32, 4);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(16, h - 22, w - 32, 4);
    ctx.fillStyle = '#1f2937';
    for (let x = 24; x < w - 20; x += 14) {
      for (let y = 38; y < h - 34; y += 16) {
        if (Math.abs(y - h / 2) > 10) ctx.fillRect(x, y, 5, 5);
      }
    }
  });
}

function createMultimeterScreenTex() {
  return makeCanvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#9cd9be';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f2e22';
    ctx.font = 'bold 54px monospace';
    ctx.fillText('5.01 V', 26, 98);
    ctx.font = 'bold 18px monospace';
    ctx.fillText('DC · AUTO RANGE', 28, 136);
  });
}

export default function ElectronicsGift({ state, onChange }) {
  const mountRef = useRef(null);
  const saved = useMemo(
    () => ({
      power: true,
      selected: 'laptop',
      leds: [true, true, true, true],
      servoAngle: 45,
      ...(state || {}),
    }),
    [state]
  );

  const [power, setPower] = useState(saved.power);
  const [selected, setSelected] = useState(saved.selected);
  const [leds, setLeds] = useState(saved.leds);
  const [servoAngle, setServoAngle] = useState(saved.servoAngle);

  const liveRef = useRef({ power, selected, leds, servoAngle });
  liveRef.current = { power, selected, leds, servoAngle };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ power, selected, leds, servoAngle });
  }, [power, selected, leds, servoAngle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131d2d');

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 50);
    camera.position.set(0.2, 2.85, 4.15);
    camera.lookAt(0.1, 0.35, 0.15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    // Bright dual-tone studio lighting
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.2, 3.4),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#784c2e', roughness: 0.55 })
    );
    bench.position.y = -0.1;
    scene.add(bench);

    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.03, 2.8),
      new THREE.MeshStandardMaterial({ color: '#1b354b', roughness: 0.65 })
    );
    mat.position.y = 0.015;
    scene.add(mat);

    const key = new THREE.DirectionalLight('#fff6e8', 2.2);
    key.position.set(-2.5, 6, 4.5);
    const rim = new THREE.DirectionalLight('#7fd8ff', 1.2);
    rim.position.set(4, 3.5, -3);
    scene.add(key, rim, new THREE.HemisphereLight('#bfe2ff', '#2c221b', 1.25));

    const clickable = [];
    const registerClick = (mesh, id) => {
      mesh.userData.compId = id;
      clickable.push(mesh);
    };

    const aluminumMat = new THREE.MeshStandardMaterial({ color: '#9aa7b8', roughness: 0.26, metalness: 0.85 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2b3442', roughness: 0.3, metalness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f0c665', roughness: 0.22, metalness: 0.92 });

    // 1. Sleek Aluminum Workstation Laptop with crisp UI screen & RGB keyboard
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-1.42, 0.05, -0.35);
    laptopGroup.rotation.y = 0.26;
    const lpBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.96), aluminumMat);
    const lpDeck = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.86),
      new THREE.MeshBasicMaterial({ map: createKeyboardTexture() })
    );
    lpDeck.rotation.x = -Math.PI / 2;
    lpDeck.position.y = 0.032;

    const lpScreenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.9, 0.04), aluminumMat);
    lpScreenFrame.position.set(0, 0.47, -0.47);
    lpScreenFrame.rotation.x = -0.22;
    const lpScreenTex = createLaptopScreenTexture();
    const lpDisplayMat = new THREE.MeshBasicMaterial({ map: lpScreenTex, color: '#ffffff' });
    const lpDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.78), lpDisplayMat);
    lpDisplay.position.set(0, 0.47, -0.445);
    lpDisplay.rotation.x = -0.22;
    registerClick(lpBase, 'laptop');
    registerClick(lpScreenFrame, 'laptop');
    laptopGroup.add(lpBase, lpDeck, lpScreenFrame, lpDisplay);
    scene.add(laptopGroup);

    // 2. Motherboard + Gold CPU + RGB RAM + M.2 SSD
    const moboGroup = new THREE.Group();
    moboGroup.position.set(0.25, 0.05, -0.45);
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.045, 1.08),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('#0f4c3d', '#dfb559'), roughness: 0.4, metalness: 0.25 })
    );
    const cpuSocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.36), darkMetalMat);
    cpuSocket.position.set(-0.15, 0.04, -0.1);
    const cpuChip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.26), goldMat);
    cpuChip.position.set(-0.15, 0.075, -0.1);
    const ramGlowMats = [];
    for (let i = 0; i < 2; i++) {
      const ram = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.58), darkMetalMat);
      ram.position.set(0.24 + i * 0.1, 0.12, -0.12);
      const rgbStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.048, 0.03, 0.56),
        new THREE.MeshBasicMaterial({ color: i === 0 ? '#38f2c2' : '#60a5fa' })
      );
      rgbStrip.position.set(0.24 + i * 0.1, 0.22, -0.12);
      ramGlowMats.push(rgbStrip.material);
      moboGroup.add(ram, rgbStrip);
    }
    const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.14), aluminumMat);
    ssd.position.set(-0.1, 0.055, 0.28);
    registerClick(pcb, 'motherboard');
    registerClick(cpuChip, 'motherboard');
    moboGroup.add(pcb, cpuSocket, cpuChip, ssd);
    scene.add(moboGroup);

    // 3. Dual-Fan Metallic GPU with glowing accent bar
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(0.95, 0.19, -0.45);
    const gpuBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 1.0), aluminumMat);
    const gpuAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.035, 0.85),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    gpuAccent.position.y = 0.15;
    const fans = [];
    [-0.24, 0.24].forEach((fz) => {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.045, 10), goldMat);
      fan.rotation.z = Math.PI / 2;
      fan.position.set(0.13, 0, fz);
      fans.push(fan);
      gpuGroup.add(fan);
    });
    registerClick(gpuBody, 'gpu');
    gpuGroup.add(gpuBody, gpuAccent);
    scene.add(gpuGroup);

    // 4. Arduino Uno & Raspberry Pi with silkscreen PCB & USB ports
    const boardsGroup = new THREE.Group();
    boardsGroup.position.set(-0.98, 0.05, 0.85);
    const arduino = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.04, 0.5),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('#0c698c', '#c8e9f7'), roughness: 0.35 })
    );
    arduino.position.set(-0.38, 0, 0);
    const ardUsb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.14), aluminumMat);
    ardUsb.position.set(-0.66, 0.06, 0);
    const rpi = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.04, 0.5),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('#15753d', '#c9f5db'), roughness: 0.38 })
    );
    rpi.position.set(0.42, 0, 0.04);
    const rpiUsb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.28), aluminumMat);
    rpiUsb.position.set(0.72, 0.07, 0.04);
    registerClick(arduino, 'boards');
    registerClick(rpi, 'boards');
    boardsGroup.add(arduino, ardUsb, rpi, rpiUsb);
    scene.add(boardsGroup);

    // 5. Realistic Breadboard + Colored Jumper Arcs + Glowing LEDs
    const bbGroup = new THREE.Group();
    bbGroup.position.set(0.48, 0.06, 0.85);
    const bbBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.08, 0.58),
      new THREE.MeshStandardMaterial({ map: createBreadboardTexture(), roughness: 0.45 })
    );
    registerClick(bbBody, 'breadboard');
    bbGroup.add(bbBody);

    const ledColors = ['#ff3b4e', '#2ee58d', '#ffbe3b', '#3fa9ff'];
    const ledMeshes = ledColors.map((col, idx) => {
      const matLed = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), matLed);
      bulb.position.set(-0.34 + idx * 0.22, 0.1, -0.06);
      registerClick(bulb, 'breadboard');
      bbGroup.add(bulb);

      const res = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8), new THREE.MeshStandardMaterial({ color: '#e3b574' }));
      res.rotation.z = Math.PI / 2;
      res.position.set(-0.34 + idx * 0.22, 0.065, 0.12);
      bbGroup.add(res);
      return { bulb, matLed, col };
    });

    ['#ef4444', '#eab308', '#3b82f6'].forEach((wCol, wi) => {
      const wire = new THREE.Mesh(
        new THREE.TorusGeometry(0.14 + wi * 0.05, 0.013, 8, 18, Math.PI),
        new THREE.MeshStandardMaterial({ color: wCol, roughness: 0.35 })
      );
      wire.position.set(-0.2 + wi * 0.22, 0.05, 0.03);
      bbGroup.add(wire);
    });
    scene.add(bbGroup);

    // 6. Backlit Multimeter & Ultrasonic Sensor
    const sensorGroup = new THREE.Group();
    sensorGroup.position.set(1.68, 0.06, 0.78);
    const dmm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.86), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.38 }));
    const dmmLcdMat = new THREE.MeshBasicMaterial({ map: createMultimeterScreenTex(), color: '#ffffff' });
    const dmmLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), dmmLcdMat);
    dmmLcd.rotation.x = -Math.PI / 2;
    dmmLcd.position.set(0, 0.065, -0.2);
    const dmmDial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.04, 16), darkMetalMat);
    dmmDial.position.set(0, 0.07, 0.12);
    const hcsr = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: '#2563eb' }));
    hcsr.position.set(-0.06, 0.12, -0.58);
    [-0.12, 0.12].forEach((ox) => {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.13, 14), aluminumMat);
      eye.rotation.x = Math.PI / 2;
      eye.position.set(-0.06 + ox, 0.13, -0.56);
      sensorGroup.add(eye);
    });
    registerClick(dmm, 'sensors');
    registerClick(hcsr, 'sensors');
    sensorGroup.add(dmm, dmmLcd, dmmDial, hcsr);
    scene.add(sensorGroup);

    // 7. Articulated Robotics Servo Arm
    const robotGroup = new THREE.Group();
    robotGroup.position.set(1.88, 0.06, -0.35);
    const servoBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 16), darkMetalMat);
    const armPivot = new THREE.Group();
    armPivot.position.y = 0.14;
    const armSegment = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.14), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.3, metalness: 0.5 }));
    armSegment.position.y = 0.4;
    const jointGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), goldMat);
    jointGlow.position.y = 0.82;
    const claw = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16, Math.PI * 1.4), aluminumMat);
    claw.position.y = 0.94;
    armPivot.add(armSegment, jointGlow, claw);
    registerClick(servoBase, 'robotics');
    registerClick(armSegment, 'robotics');
    robotGroup.add(servoBase, armPivot);
    scene.add(robotGroup);

    // Raycaster for direct 3D component clicking
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (ev) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickable, false);
      if (hits.length > 0 && hits[0].object.userData.compId) {
        audioEngine.playCubeTurn();
        setSelected(hits[0].object.userData.compId);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const targetCamPos = new THREE.Vector3(0.2, 2.85, 4.15);
    const targetLook = new THREE.Vector3(0.1, 0.35, 0.15);
    const currentLook = new THREE.Vector3(0.1, 0.35, 0.15);
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const { power: isOn, selected: selId, leds: ledState, servoAngle: sAngle } = liveRef.current;

      lpDisplayMat.color.set(isOn ? '#ffffff' : '#182430');
      dmmLcdMat.color.set(isOn ? '#ffffff' : '#263b33');
      gpuAccent.material.color.set(isOn ? '#38bdf8' : '#1f2937');
      ramGlowMats.forEach((m, i) => m.color.set(isOn ? (i === 0 ? '#38f2c2' : '#60a5fa') : '#1f2937'));

      ledMeshes.forEach((item, idx) => {
        const lit = isOn && ledState[idx];
        item.matLed.emissiveIntensity = lit ? 2.5 : 0.05;
        item.bulb.scale.setScalar(lit ? 1.2 : 0.95);
      });

      if (isOn) {
        fans.forEach((f) => {
          f.rotation.x += 0.28;
        });
      }

      const targetRad = isOn ? ((sAngle - 90) * Math.PI) / 180 : -0.4;
      armPivot.rotation.z += (targetRad - armPivot.rotation.z) * 0.08;

      const comp = COMPONENTS.find((c) => c.id === selId);
      if (comp) {
        targetCamPos.set(...comp.cam);
        targetLook.set(...comp.target);
      }
      camera.position.lerp(targetCamPos, 0.06);
      currentLook.lerp(targetLook, 0.06);
      camera.lookAt(currentLook);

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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentComp = COMPONENTS.find((c) => c.id === selected) || COMPONENTS[0];

  const toggleLed = (idx) => {
    audioEngine.ensureContext();
    audioEngine.playTone(440 + idx * 110, 0.14, 0.05, 'triangle');
    setLeds((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <div className="gift-split-layout">
      <div className="gift-3d-viewport" ref={mountRef} aria-label="Interactive 3D Electronics Workbench" />

      <div className="gift-control-panel">
        <div className="panel-row-between">
          <button
            type="button"
            className={`status-toggle-btn ${power ? 'on' : ''}`}
            onClick={() => {
              audioEngine.ensureContext();
              audioEngine.playTone(power ? 240 : 620, 0.2, 0.07);
              setPower((p) => !p);
            }}
          >
            Bench Power: {power ? 'ON (5V / 12V)' : 'OFF'}
          </button>
          <span className="mono-metric">{power ? currentComp.metric : '0.00 V'}</span>
        </div>

        <div className="chip-grid">
          {COMPONENTS.map((comp) => (
            <button
              key={comp.id}
              type="button"
              className={`chip-btn ${selected === comp.id ? 'active' : ''}`}
              onClick={() => {
                audioEngine.ensureContext();
                audioEngine.playCubeTurn();
                setSelected(comp.id);
              }}
            >
              {comp.label}
            </button>
          ))}
        </div>

        <div className="inspector-box">
          <strong>{currentComp.label}</strong>
          <p>{currentComp.spec}</p>
        </div>

        <div className="workbench-toggles">
          <div className="led-bank">
            <span>Breadboard LEDs</span>
            <div className="led-pills">
              {['Red', 'Green', 'Amber', 'Blue'].map((name, idx) => (
                <button
                  key={name}
                  type="button"
                  className={`led-pill color-${idx} ${power && leds[idx] ? 'lit' : ''}`}
                  onClick={() => toggleLed(idx)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <label className="range-control">
            <span>Servo Arm Angle ({servoAngle}°)</span>
            <input
              type="range"
              min="0"
              max="180"
              value={servoAngle}
              onChange={(e) => setServoAngle(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
