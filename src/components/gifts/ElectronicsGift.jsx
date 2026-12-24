import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getWoodTexture } from '../../utils/proceduralTextures';

const COMPONENTS = [
  { id: 'overview', label: 'Full Bench', spec: 'Drag to orbit 360° · Scroll to zoom · Click any 3D module, LED, laptop, meter, or claw to interact directly', metric: 'LAB READY', cam: [0.2, 3.05, 4.35], target: [0.15, 0.35, 0.1] },
  { id: 'laptop', label: 'Laptop', spec: '16-core Workstation · Click 3D screen to switch Oscilloscope, Serial Monitor & Logic Analyzer', metric: '19.5V DC · 65W', cam: [-1.45, 1.95, 2.35], target: [-1.35, 0.55, -0.35] },
  { id: 'motherboard', label: 'Motherboard & CPU', spec: 'ATX PCB · Click to trigger CPU/RAM stress benchmark · Dual-Channel RGB RAM & M.2 NVMe SSD', metric: '1.25V Vcore · 4.8 GHz', cam: [0.3, 2.45, 2.1], target: [0.25, 0.25, -0.45] },
  { id: 'gpu', label: 'GPU', spec: 'Dual-Axial Graphics Card · Click GPU or toggle Turbo Fan Cooling & RGB Shroud', metric: '12.0V PCIe · 2400 RPM', cam: [1.55, 1.85, 2.15], target: [0.95, 0.42, -0.45] },
  { id: 'boards', label: 'Arduino & Raspberry Pi', spec: 'ATmega328P MCU + ARM SBC 40-pin GPIO · Live TX/RX & Piezo Buzzer output', metric: '5.00V / 3.30V Logic', cam: [-1.05, 1.85, 2.55], target: [-0.95, 0.22, 0.85] },
  { id: 'breadboard', label: 'Breadboard & Passives', spec: '830-Tie Breadboard · Click any 3D LED bulb or test Chaser, Binary & Pulse patterns', metric: '220 Ω · 100 µF · 20 mA', cam: [0.52, 1.75, 2.6], target: [0.48, 0.2, 0.85] },
  { id: 'sensors', label: 'Sensors & Multimeter', spec: 'HC-SR04 Ultrasonic Echo + True-RMS Multimeter · Slide target distance & cycle V/mA/Ω/Beep', metric: '40 kHz · 5.01 V', cam: [1.8, 1.95, 2.45], target: [1.68, 0.25, 0.78] },
  { id: 'robotics', label: 'Robotics Servo Arm', spec: '2-Axis Articulated Metal-Gear Arm · Base yaw, elbow pitch & actuated pincer gripper', metric: 'PWM 50 Hz · 2-DOF', cam: [2.15, 2.1, 2.05], target: [1.88, 0.75, -0.35] },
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

function drawLaptopScreen(ctx, w, h, state, t, cpuBoostUntil) {
  const { power, screenMode, leds, servoAngle, elbowAngle, clawClosed, distanceCm, gpuTurbo } = state;
  ctx.fillStyle = power ? '#08131f' : '#050910';
  ctx.fillRect(0, 0, w, h);
  if (!power) {
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('BENCH POWER OFF', 145, h / 2);
    return;
  }

  // Subtle oscilloscope grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 38);
    ctx.lineTo(x, h - 18);
    ctx.stroke();
  }
  for (let y = 42; y < h - 18; y += 28) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(w - 20, y);
    ctx.stroke();
  }

  // Top telemetry header
  ctx.fillStyle = '#0f2338';
  ctx.fillRect(16, 12, w - 32, 26);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 13px monospace';
  const modeTitle =
    screenMode === 'serial'
      ? 'SERIAL MONITOR · 115200 BAUD'
      : screenMode === 'logic'
      ? 'LOGIC ANALYZER · 4-CH GPIO + TRIG'
      : 'OSCILLOSCOPE · CH1 PWM / CH2 ECHO';
  ctx.fillText(modeTitle, 24, 30);

  const isCpuPeak = t < cpuBoostUntil;
  ctx.fillStyle = gpuTurbo || isCpuPeak ? '#fbbf24' : '#34d399';
  ctx.fillText(gpuTurbo ? 'TURBO' : isCpuPeak ? 'BENCH' : 'LIVE', w - 82, 30);

  if (screenMode === 'serial') {
    const lines = [
      `[SYS ] Vcore=${isCpuPeak ? '1.38' : '1.24'}V  Clk=${isCpuPeak ? '5.2' : '4.8'}GHz  Temp=${gpuTurbo ? '64' : '48'}C`,
      `[GPIO] LEDs=[${leds.map((v) => (v ? '1' : '0')).join(' ')}]  Mode=${state.ledPattern.toUpperCase()}`,
      `[ECHO] HC-SR04 Dist=${distanceCm}cm  TOF=${Math.round(distanceCm * 58.3)}us`,
      `[PWM ] Base=${servoAngle}deg  Elbow=${elbowAngle}deg  Claw=${clawClosed ? 'CLOSED' : 'OPEN'}`,
      `[FAN ] GPU=${gpuTurbo ? '4800' : '2400'}RPM  PCIe=12.04V`,
      `[DMM ] Range=${state.meterMode.toUpperCase()}  Bus=5.01V`,
    ];
    ctx.font = '13px monospace';
    lines.forEach((ln, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#a7f3d0' : '#bae6fd';
      ctx.fillText(ln, 24, 68 + idx * 32);
    });
    const cursorOn = Math.floor(t * 2) % 2 === 0;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`> streaming telemetry${cursorOn ? '_' : ''}`, 24, 272);
    return;
  }

  if (screenMode === 'logic') {
    const chColors = ['#ff5a6e', '#34d399', '#fbbf24', '#60a5fa'];
    const labels = ['D2 RED', 'D3 GRN', 'D4 AMB', 'D5 BLU'];
    labels.forEach((lbl, idx) => {
      const yBase = 78 + idx * 46;
      const high = Boolean(leds[idx]);
      ctx.fillStyle = chColors[idx];
      ctx.font = 'bold 12px monospace';
      ctx.fillText(lbl, 22, yBase);
      ctx.strokeStyle = chColors[idx];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 86; x <= w - 24; x += 6) {
        const pulse = high ? Math.sin(x * 0.08 - t * 6 + idx) > -0.25 : false;
        const py = pulse ? yBase - 14 : yBase + 6;
        if (x === 86) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    });
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.fillText(`TRIG 40kHz · Echo ${Math.round(distanceCm * 58.3)}us · Claw ${clawClosed ? 'HOLD' : 'FREE'}`, 24, 282);
    return;
  }

  // Default: Oscilloscope
  const duty = 0.15 + (servoAngle / 180) * 0.7;
  ctx.strokeStyle = '#34f5c5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 22; x < w - 22; x++) {
    const norm = (x - 22) / (w - 44);
    const freq = isCpuPeak || gpuTurbo ? 6.5 : 3.5;
    const phase = norm * Math.PI * 2 * freq - t * (gpuTurbo ? 7 : 4);
    const y = 115 + Math.sin(phase) * (28 + (distanceCm / 120) * 18);
    if (x === 22) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // PWM square wave channel 2
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 22; x < w - 22; x += 3) {
    const period = 72;
    const pos = ((x + t * 80) % period) / period;
    const py = pos < duty ? 186 : 224;
    if (x === 22) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.stroke();

  ctx.fillStyle = '#0f2338';
  ctx.fillRect(22, 240, w - 44, 42);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 240, w - 44, 42);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`PWM ${servoAngle}° (${Math.round(duty * 100)}%)   ECHO ${distanceCm}cm   GPU ${gpuTurbo ? '4800' : '2400'}RPM`, 34, 266);
}

function drawMultimeterScreen(ctx, w, h, state) {
  const { power, meterMode, leds, gpuTurbo, servoAngle } = state;
  ctx.fillStyle = power ? '#9cd9be' : '#4a6258';
  ctx.fillRect(0, 0, w, h);
  if (!power) {
    ctx.fillStyle = '#1b2e26';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('OFF', 92, 92);
    return;
  }

  const litCount = leds.filter(Boolean).length;
  const totalMa = 32 + litCount * 18.4 + (gpuTurbo ? 140 : 48) + Math.round((servoAngle / 180) * 26);

  let mainText = '5.01 V';
  let subText = 'DC · AUTO RANGE';
  if (meterMode === 'ma') {
    mainText = `${totalMa.toFixed(1)} mA`;
    subText = `LOAD · ${litCount} LEDs ACTIVE`;
  } else if (meterMode === 'ohm') {
    mainText = '220.4 Ω';
    subText = 'RESISTANCE · 1%';
  } else if (meterMode === 'beep') {
    mainText = '0.02 Ω';
    subText = '♪ CONTINUITY OK';
  } else if (gpuTurbo) {
    mainText = '4.96 V';
    subText = 'DC · HIGH LOAD';
  }

  ctx.fillStyle = '#0f2e22';
  ctx.font = 'bold 42px monospace';
  ctx.fillText(mainText, 20, 92);
  ctx.font = 'bold 16px monospace';
  ctx.fillText(subText, 22, 134);
}

const LED_PATTERNS = [
  { id: 'manual', label: 'Manual' },
  { id: 'chaser', label: 'Chaser' },
  { id: 'binary', label: 'Binary' },
  { id: 'pulse', label: 'Pulse' },
];

const SCREEN_MODES = [
  { id: 'oscilloscope', label: 'Oscilloscope' },
  { id: 'serial', label: 'Serial' },
  { id: 'logic', label: 'Logic' },
];

const METER_MODES = [
  { id: 'volts', label: 'V DC' },
  { id: 'ma', label: 'mA' },
  { id: 'ohm', label: 'Ω' },
  { id: 'beep', label: 'Beep ♪' },
];

export default function ElectronicsGift({ state, onChange }) {
  const mountRef = useRef(null);
  const saved = useMemo(
    () => ({
      power: true,
      selected: 'overview',
      leds: [true, true, true, true],
      ledPattern: 'manual',
      servoAngle: 45,
      elbowAngle: 32,
      clawClosed: false,
      distanceCm: 28,
      gpuTurbo: false,
      screenMode: 'oscilloscope',
      meterMode: 'volts',
      ...(state || {}),
    }),
    [state]
  );

  const [power, setPower] = useState(saved.power);
  const [selected, setSelected] = useState(saved.selected);
  const [leds, setLeds] = useState(saved.leds);
  const [ledPattern, setLedPattern] = useState(saved.ledPattern);
  const [servoAngle, setServoAngle] = useState(saved.servoAngle);
  const [elbowAngle, setElbowAngle] = useState(saved.elbowAngle);
  const [clawClosed, setClawClosed] = useState(saved.clawClosed);
  const [distanceCm, setDistanceCm] = useState(saved.distanceCm);
  const [gpuTurbo, setGpuTurbo] = useState(saved.gpuTurbo);
  const [screenMode, setScreenMode] = useState(saved.screenMode);
  const [meterMode, setMeterMode] = useState(saved.meterMode);

  const orbitRef = useRef({ yaw: 0, pitch: 0, zoom: 1 });
  const cpuBoostUntilRef = useRef(0);
  const buzzerPulseUntilRef = useRef(0);
  const liveRef = useRef({
    power,
    selected,
    leds,
    ledPattern,
    servoAngle,
    elbowAngle,
    clawClosed,
    distanceCm,
    gpuTurbo,
    screenMode,
    meterMode,
  });
  liveRef.current = {
    power,
    selected,
    leds,
    ledPattern,
    servoAngle,
    elbowAngle,
    clawClosed,
    distanceCm,
    gpuTurbo,
    screenMode,
    meterMode,
  };

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({
      power,
      selected,
      leds,
      ledPattern,
      servoAngle,
      elbowAngle,
      clawClosed,
      distanceCm,
      gpuTurbo,
      screenMode,
      meterMode,
    });
  }, [
    power,
    selected,
    leds,
    ledPattern,
    servoAngle,
    elbowAngle,
    clawClosed,
    distanceCm,
    gpuTurbo,
    screenMode,
    meterMode,
  ]);

  // Animated breadboard LED patterns (Chaser, Binary, Pulse)
  useEffect(() => {
    if (!power || ledPattern === 'manual') return undefined;
    let step = 0;
    const intervalMs = ledPattern === 'binary' ? 380 : ledPattern === 'chaser' ? 220 : 280;
    const timer = window.setInterval(() => {
      step = (step + 1) % 16;
      if (ledPattern === 'chaser') {
        const idx = step % 4;
        setLeds([0, 1, 2, 3].map((i) => i === idx));
      } else if (ledPattern === 'binary') {
        setLeds([(step & 8) > 0, (step & 4) > 0, (step & 2) > 0, (step & 1) > 0]);
      } else if (ledPattern === 'pulse') {
        const on = step % 2 === 0;
        setLeds([on, on, on, on]);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [power, ledPattern]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131d2d');

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 50);
    camera.position.set(0.2, 3.05, 4.35);
    camera.lookAt(0.15, 0.35, 0.1);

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
    const registerClick = (mesh, id, action = null) => {
      mesh.userData.compId = id;
      mesh.userData.action = action;
      clickable.push(mesh);
    };

    const aluminumMat = new THREE.MeshStandardMaterial({ color: '#9aa7b8', roughness: 0.26, metalness: 0.85 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2b3442', roughness: 0.3, metalness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f0c665', roughness: 0.22, metalness: 0.92 });

    // 1. Sleek Aluminum Workstation Laptop with live animated UI screen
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

    const lpCanvas = document.createElement('canvas');
    lpCanvas.width = 512;
    lpCanvas.height = 300;
    const lpCtx = lpCanvas.getContext('2d');
    const lpScreenTex = new THREE.CanvasTexture(lpCanvas);
    lpScreenTex.colorSpace = THREE.SRGBColorSpace;
    drawLaptopScreen(lpCtx, 512, 300, liveRef.current, 0, 0);

    const lpDisplayMat = new THREE.MeshBasicMaterial({ map: lpScreenTex, color: '#ffffff' });
    const lpDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.78), lpDisplayMat);
    lpDisplay.position.set(0, 0.47, -0.445);
    lpDisplay.rotation.x = -0.22;
    registerClick(lpBase, 'laptop');
    registerClick(lpScreenFrame, 'laptop', { type: 'cycleScreen' });
    registerClick(lpDisplay, 'laptop', { type: 'cycleScreen' });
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
    const cpuChip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.26), goldMat.clone());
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
      registerClick(ram, 'motherboard', { type: 'cpuBench' });
      moboGroup.add(ram, rgbStrip);
    }
    const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.14), aluminumMat);
    ssd.position.set(-0.1, 0.055, 0.28);
    registerClick(pcb, 'motherboard');
    registerClick(cpuChip, 'motherboard', { type: 'cpuBench' });
    registerClick(ssd, 'motherboard', { type: 'cpuBench' });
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
      registerClick(fan, 'gpu', { type: 'toggleTurbo' });
      gpuGroup.add(fan);
    });
    registerClick(gpuBody, 'gpu', { type: 'toggleTurbo' });
    gpuGroup.add(gpuBody, gpuAccent);
    scene.add(gpuGroup);

    // 4. Arduino Uno & Raspberry Pi with silkscreen PCB, Piezo Buzzer & live TX/RX LEDs
    const boardsGroup = new THREE.Group();
    boardsGroup.position.set(-0.98, 0.05, 0.85);
    const arduino = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.04, 0.5),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('#0c698c', '#c8e9f7'), roughness: 0.35 })
    );
    arduino.position.set(-0.38, 0, 0);
    const ardUsb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.14), aluminumMat);
    ardUsb.position.set(-0.66, 0.06, 0);
    const ardChip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.08), darkMetalMat);
    ardChip.position.set(-0.32, 0.03, 0.06);
    const txLedMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    const txLed = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), txLedMat);
    txLed.position.set(-0.5, 0.03, -0.06);

    const rpi = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.04, 0.5),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('#15753d', '#c9f5db'), roughness: 0.38 })
    );
    rpi.position.set(0.42, 0, 0.04);
    const rpiUsb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.28), aluminumMat);
    rpiUsb.position.set(0.72, 0.07, 0.04);
    const gpioHeader = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.07), goldMat);
    gpioHeader.position.set(0.4, 0.04, -0.16);
    const buzzer = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 16), darkMetalMat);
    buzzer.position.set(-0.18, 0.05, -0.15);

    registerClick(arduino, 'boards', { type: 'buzzerBeep' });
    registerClick(rpi, 'boards');
    registerClick(buzzer, 'boards', { type: 'buzzerBeep' });
    boardsGroup.add(arduino, ardUsb, ardChip, txLed, rpi, rpiUsb, gpioHeader, buzzer);
    scene.add(boardsGroup);

    // 5. Realistic Breadboard + Colored Jumper Arcs + Directly Clickable Glowing LEDs + Pushbutton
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
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), matLed);
      bulb.position.set(-0.34 + idx * 0.22, 0.1, -0.06);
      registerClick(bulb, 'breadboard', { type: 'toggleLed', idx });
      bbGroup.add(bulb);

      const res = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8), new THREE.MeshStandardMaterial({ color: '#e3b574' }));
      res.rotation.z = Math.PI / 2;
      res.position.set(-0.34 + idx * 0.22, 0.065, 0.12);
      bbGroup.add(res);
      return { bulb, matLed, col };
    });

    const bbLight = new THREE.PointLight('#60a5fa', 0.9, 1.6);
    bbLight.position.set(0, 0.32, 0);
    bbGroup.add(bbLight);

    const tactileCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 }));
    tactileCap.position.set(0.47, 0.065, 0.12);
    registerClick(tactileCap, 'breadboard', { type: 'cyclePattern' });
    bbGroup.add(tactileCap);

    ['#ef4444', '#eab308', '#3b82f6'].forEach((wCol, wi) => {
      const wire = new THREE.Mesh(
        new THREE.TorusGeometry(0.14 + wi * 0.05, 0.013, 8, 18, Math.PI),
        new THREE.MeshStandardMaterial({ color: wCol, roughness: 0.35 })
      );
      wire.position.set(-0.2 + wi * 0.22, 0.05, 0.03);
      bbGroup.add(wire);
    });
    scene.add(bbGroup);

    // 6. Live Backlit Multimeter & HC-SR04 Ultrasonic Sensor with Sliding Target Block
    const sensorGroup = new THREE.Group();
    sensorGroup.position.set(1.68, 0.06, 0.78);
    const dmm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.86), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.38 }));

    const dmmCanvas = document.createElement('canvas');
    dmmCanvas.width = 256;
    dmmCanvas.height = 160;
    const dmmCtx = dmmCanvas.getContext('2d');
    const dmmTex = new THREE.CanvasTexture(dmmCanvas);
    dmmTex.colorSpace = THREE.SRGBColorSpace;
    drawMultimeterScreen(dmmCtx, 256, 160, liveRef.current);

    const dmmLcdMat = new THREE.MeshBasicMaterial({ map: dmmTex, color: '#ffffff' });
    const dmmLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), dmmLcdMat);
    dmmLcd.rotation.x = -Math.PI / 2;
    dmmLcd.position.set(0, 0.065, -0.2);

    const dmmDial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.04, 16), darkMetalMat);
    dmmDial.position.set(0, 0.07, 0.12);
    const dmmDialPtr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.2), goldMat);
    dmmDialPtr.position.y = 0.015;
    dmmDial.add(dmmDialPtr);

    const hcsr = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: '#2563eb' }));
    hcsr.position.set(-0.06, 0.12, -0.58);
    [-0.12, 0.12].forEach((ox) => {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.13, 14), aluminumMat);
      eye.rotation.x = Math.PI / 2;
      eye.position.set(-0.06 + ox, 0.13, -0.56);
      sensorGroup.add(eye);
    });

    const targetBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.08),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.3, metalness: 0.2 })
    );
    targetBlock.position.set(-0.06, 0.13, -0.82);

    const echoRingMat = new THREE.MeshBasicMaterial({ color: '#38f2c2', transparent: true, opacity: 0.65, side: THREE.DoubleSide });
    const echoRing = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.08, 20), echoRingMat);
    echoRing.position.set(-0.06, 0.13, -0.66);

    registerClick(dmm, 'sensors', { type: 'cycleMeter' });
    registerClick(dmmDial, 'sensors', { type: 'cycleMeter' });
    registerClick(dmmLcd, 'sensors', { type: 'cycleMeter' });
    registerClick(hcsr, 'sensors');
    registerClick(targetBlock, 'sensors', { type: 'nudgeDistance' });
    sensorGroup.add(dmm, dmmLcd, dmmDial, hcsr, targetBlock, echoRing);
    scene.add(sensorGroup);

    // 7. 2-Axis Articulated Robotics Servo Arm with Opening/Closing Pincers
    const robotGroup = new THREE.Group();
    robotGroup.position.set(1.88, 0.06, -0.35);
    const servoBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 16), darkMetalMat);
    const baseTurret = new THREE.Group();
    baseTurret.position.y = 0.09;

    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.y = 0.06;
    const armSegment1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.62, 0.13),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.3, metalness: 0.5 })
    );
    armSegment1.position.y = 0.31;

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), goldMat);
    elbowJoint.position.y = 0.64;

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = 0.64;
    const armSegment2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.52, 0.1),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3, metalness: 0.5 })
    );
    armSegment2.position.y = 0.26;

    const wristHub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), goldMat);
    wristHub.position.y = 0.55;

    const clawLeft = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.05), aluminumMat);
    clawLeft.position.set(-0.08, 0.67, 0);
    const clawRight = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.05), aluminumMat);
    clawRight.position.set(0.08, 0.67, 0);

    elbowPivot.add(armSegment2, wristHub, clawLeft, clawRight);
    shoulderPivot.add(armSegment1, elbowJoint, elbowPivot);
    baseTurret.add(shoulderPivot);

    registerClick(servoBase, 'robotics', { type: 'toggleClaw' });
    registerClick(armSegment1, 'robotics', { type: 'toggleClaw' });
    registerClick(armSegment2, 'robotics', { type: 'toggleClaw' });
    registerClick(clawLeft, 'robotics', { type: 'toggleClaw' });
    registerClick(clawRight, 'robotics', { type: 'toggleClaw' });

    robotGroup.add(servoBase, baseTurret);
    scene.add(robotGroup);

    // 3D Orbit drag + Wheel zoom + Click raycaster (distinguishing drag vs click)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let dragDist = 0;

    const handleDirectAction = (action) => {
      if (!action) return;
      if (action.type === 'toggleLed') {
        audioEngine.ensureContext();
        audioEngine.playTone(440 + action.idx * 110, 0.14, 0.05, 'triangle');
        setLedPattern('manual');
        setLeds((prev) => prev.map((v, i) => (i === action.idx ? !v : v)));
      } else if (action.type === 'cyclePattern') {
        audioEngine.ensureContext();
        audioEngine.playTone(720, 0.1, 0.05, 'square');
        setLedPattern((prev) => {
          const i = LED_PATTERNS.findIndex((p) => p.id === prev);
          return LED_PATTERNS[(i + 1) % LED_PATTERNS.length].id;
        });
      } else if (action.type === 'cycleScreen') {
        audioEngine.ensureContext();
        audioEngine.playTone(680, 0.1, 0.04, 'sine');
        setScreenMode((prev) => {
          const i = SCREEN_MODES.findIndex((m) => m.id === prev);
          return SCREEN_MODES[(i + 1) % SCREEN_MODES.length].id;
        });
      } else if (action.type === 'cycleMeter') {
        audioEngine.ensureContext();
        setMeterMode((prev) => {
          const i = METER_MODES.findIndex((m) => m.id === prev);
          const next = METER_MODES[(i + 1) % METER_MODES.length].id;
          audioEngine.playTone(next === 'beep' ? 2040 : 520, next === 'beep' ? 0.22 : 0.08, 0.05, 'sine');
          return next;
        });
      } else if (action.type === 'toggleTurbo') {
        audioEngine.ensureContext();
        setGpuTurbo((v) => {
          const next = !v;
          audioEngine.playTone(next ? 780 : 320, 0.18, 0.05, 'sawtooth');
          return next;
        });
      } else if (action.type === 'toggleClaw') {
        audioEngine.ensureContext();
        audioEngine.playCubeTurn();
        setClawClosed((v) => !v);
      } else if (action.type === 'cpuBench') {
        audioEngine.ensureContext();
        audioEngine.playTone(880, 0.12, 0.04, 'triangle');
        audioEngine.playTone(1120, 0.12, 0.04, 'triangle', 0.09);
        cpuBoostUntilRef.current = performance.now() / 1000 + 3.2;
      } else if (action.type === 'buzzerBeep') {
        audioEngine.ensureContext();
        audioEngine.playTone(880, 0.12, 0.06, 'square');
        audioEngine.playTone(1174, 0.14, 0.06, 'square', 0.12);
        buzzerPulseUntilRef.current = performance.now() / 1000 + 0.6;
      } else if (action.type === 'nudgeDistance') {
        audioEngine.ensureContext();
        audioEngine.playTone(620, 0.08, 0.04, 'sine');
        setDistanceCm((d) => (d >= 100 ? 15 : d + 20));
      }
    };

    const onPointerDown = (ev) => {
      dragging = true;
      startX = ev.clientX;
      startY = ev.clientY;
      dragDist = 0;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (ev) => {
      if (dragging) {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        dragDist += Math.hypot(dx, dy);
        startX = ev.clientX;
        startY = ev.clientY;
        orbitRef.current.yaw -= dx * 0.008;
        orbitRef.current.pitch = THREE.MathUtils.clamp(orbitRef.current.pitch + dy * 0.006, -0.55, 0.55);
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickable, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (ev) => {
      if (!dragging) return;
      dragging = false;
      renderer.domElement.style.cursor = 'grab';
      if (dragDist >= 8) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickable, false);
      if (hits.length > 0 && hits[0].object.userData.compId) {
        const { compId, action } = hits[0].object.userData;
        if (!action) {
          audioEngine.ensureContext();
          audioEngine.playCubeTurn();
        }
        handleDirectAction(action);
        setSelected((prev) => {
          if (prev !== compId) {
            orbitRef.current = { yaw: 0, pitch: 0, zoom: 1 };
          }
          return compId;
        });
      }
    };

    const onWheel = (ev) => {
      ev.preventDefault();
      orbitRef.current.zoom = THREE.MathUtils.clamp(orbitRef.current.zoom + ev.deltaY * 0.001, 0.55, 1.75);
    };

    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const targetCamPos = new THREE.Vector3(0.2, 3.05, 4.35);
    const targetLook = new THREE.Vector3(0.15, 0.35, 0.1);
    const currentLook = new THREE.Vector3(0.15, 0.35, 0.1);
    const baseVec = new THREE.Vector3();
    const lookVec = new THREE.Vector3();
    const offsetVec = new THREE.Vector3();
    let lastDrawAt = 0;
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = performance.now() / 1000;
      const cur = liveRef.current;
      const {
        power: isOn,
        selected: selId,
        leds: ledState,
        servoAngle: sAngle,
        elbowAngle: eAngle,
        clawClosed: cClosed,
        distanceCm: dist,
        gpuTurbo: turbo,
        meterMode: mMode,
      } = cur;

      lpDisplayMat.color.set(isOn ? '#ffffff' : '#182430');
      dmmLcdMat.color.set(isOn ? '#ffffff' : '#263b33');

      if (t - lastDrawAt > 0.075) {
        lastDrawAt = t;
        drawLaptopScreen(lpCtx, 512, 300, cur, t, cpuBoostUntilRef.current);
        lpScreenTex.needsUpdate = true;
        drawMultimeterScreen(dmmCtx, 256, 160, cur);
        dmmTex.needsUpdate = true;
      }

      const cpuPeak = isOn && t < cpuBoostUntilRef.current;
      cpuChip.material.emissive?.set(cpuPeak ? '#f59e0b' : '#000000');
      cpuChip.material.emissiveIntensity = cpuPeak ? 0.55 + Math.sin(t * 14) * 0.25 : 0;

      const rgbSpeed = turbo || cpuPeak ? 3.5 : 1.0;
      gpuAccent.material.color.set(
        !isOn ? '#1f2937' : turbo ? `hsl(${Math.round((t * 120) % 360)}, 92%, 62%)` : '#38bdf8'
      );
      ramGlowMats.forEach((m, i) => {
        if (!isOn) {
          m.color.set('#1f2937');
        } else {
          m.color.setHSL(((t * 0.12 * rgbSpeed + i * 0.18) % 1), 0.85, 0.6);
        }
      });

      // Breadboard LEDs + point light color blend
      let litR = 0;
      let litG = 0;
      let litB = 0;
      let litN = 0;
      ledMeshes.forEach((item, idx) => {
        const lit = isOn && ledState[idx];
        item.matLed.emissiveIntensity = lit ? 2.6 : 0.05;
        item.bulb.scale.setScalar(lit ? 1.24 : 0.94);
        if (lit) {
          const c = new THREE.Color(item.col);
          litR += c.r;
          litG += c.g;
          litB += c.b;
          litN++;
        }
      });
      if (litN > 0) {
        bbLight.color.setRGB(litR / litN, litG / litN, litB / litN);
        bbLight.intensity = 1.05;
      } else {
        bbLight.intensity = 0;
      }

      // Arduino TX blink & piezo pulse
      const txActive = isOn && (Math.sin(t * 16) > 0.35 || t < buzzerPulseUntilRef.current);
      txLedMat.color.set(txActive ? '#fde047' : '#334155');

      // GPU fans
      if (isOn) {
        const speed = turbo ? 0.68 : 0.26;
        fans.forEach((f) => {
          f.rotation.x += speed;
        });
      }

      // Multimeter dial angle by mode
      const meterIdx = Math.max(0, METER_MODES.findIndex((m) => m.id === mMode));
      const targetDial = (meterIdx - 1.5) * 0.48;
      dmmDial.rotation.y += (targetDial - dmmDial.rotation.y) * 0.14;

      // Ultrasonic target block slide & echo ring wave
      const normDist = THREE.MathUtils.clamp((dist - 5) / 115, 0, 1);
      const targetZ = -0.74 - normDist * 0.65;
      targetBlock.position.z += (targetZ - targetBlock.position.z) * 0.14;
      echoRing.visible = isOn;
      if (isOn) {
        const wave = (t * 2.2) % 1;
        echoRing.position.z = THREE.MathUtils.lerp(-0.62, targetBlock.position.z + 0.05, wave);
        echoRing.scale.setScalar(0.75 + wave * 0.9);
        echoRingMat.opacity = (1 - wave) * 0.72;
      }

      // 2-Axis Robotics Servo Arm & Pincer Gripper
      const targetBaseYaw = isOn ? ((sAngle - 90) * Math.PI) / 180 : -0.35;
      const targetElbow = isOn ? (eAngle * Math.PI) / 180 : 0.25;
      baseTurret.rotation.y += (targetBaseYaw - baseTurret.rotation.y) * 0.1;
      shoulderPivot.rotation.z += (-0.28 - shoulderPivot.rotation.z) * 0.1;
      elbowPivot.rotation.z += (-targetElbow - elbowPivot.rotation.z) * 0.1;

      const targetClawX = isOn && cClosed ? 0.036 : 0.095;
      clawLeft.position.x += (-targetClawX - clawLeft.position.x) * 0.16;
      clawRight.position.x += (targetClawX - clawRight.position.x) * 0.16;

      // Spherical Orbit Camera around selected component
      const comp = COMPONENTS.find((c) => c.id === selId) || COMPONENTS[0];
      lookVec.set(...comp.target);
      baseVec.set(...comp.cam);
      offsetVec.copy(baseVec).sub(lookVec);

      const radius = offsetVec.length() * orbitRef.current.zoom;
      const theta0 = Math.atan2(offsetVec.x, offsetVec.z);
      const phi0 = Math.acos(THREE.MathUtils.clamp(offsetVec.y / offsetVec.length(), -0.95, 0.95));
      const theta = theta0 + orbitRef.current.yaw;
      const phi = THREE.MathUtils.clamp(phi0 + orbitRef.current.pitch, 0.22, Math.PI / 2 - 0.05);

      targetCamPos.set(
        lookVec.x + radius * Math.sin(phi) * Math.sin(theta),
        lookVec.y + radius * Math.cos(phi),
        lookVec.z + radius * Math.sin(phi) * Math.cos(theta)
      );
      targetLook.copy(lookVec);

      camera.position.lerp(targetCamPos, 0.08);
      currentLook.lerp(targetLook, 0.08);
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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentComp = COMPONENTS.find((c) => c.id === selected) || COMPONENTS[0];

  const selectStation = (id) => {
    audioEngine.ensureContext();
    audioEngine.playCubeTurn();
    orbitRef.current = { yaw: 0, pitch: 0, zoom: 1 };
    setSelected(id);
  };

  const toggleLed = (idx) => {
    audioEngine.ensureContext();
    audioEngine.playTone(440 + idx * 110, 0.14, 0.05, 'triangle');
    setLedPattern('manual');
    setLeds((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const triggerBuzzer = () => {
    audioEngine.ensureContext();
    [784, 988, 1175].forEach((freq, i) => {
      audioEngine.playTone(freq, 0.11, 0.05, 'square', i * 0.09);
    });
    buzzerPulseUntilRef.current = performance.now() / 1000 + 0.6;
  };

  const litCount = leds.filter(Boolean).length;
  const liveMa = 32 + litCount * 18.4 + (gpuTurbo ? 140 : 48) + Math.round((servoAngle / 180) * 26);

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
          <span className="mono-metric">{power ? `5.01V · ${liveMa}mA` : '0.00 V'}</span>
        </div>

        <div className="chip-grid">
          {COMPONENTS.map((comp) => (
            <button
              key={comp.id}
              type="button"
              className={`chip-btn ${selected === comp.id ? 'active' : ''}`}
              onClick={() => selectStation(comp.id)}
            >
              {comp.label}
            </button>
          ))}
        </div>

        <div className="inspector-box">
          <div className="panel-row-between">
            <strong>{currentComp.label}</strong>
            <button type="button" className="chip-btn" onClick={() => { orbitRef.current = { yaw: 0, pitch: 0, zoom: 1 }; }}>
              Reset Orbit ↻
            </button>
          </div>
          <p>{currentComp.spec}</p>
        </div>

        <div className="workbench-toggles">
          <div className="led-bank">
            <div className="panel-row-between">
              <span>Breadboard LEDs</span>
              <div className="led-pills">
                {LED_PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    className={`chip-btn ${ledPattern === pat.id ? 'active' : ''}`}
                    onClick={() => {
                      audioEngine.ensureContext();
                      audioEngine.playCubeTurn();
                      setLedPattern(pat.id);
                    }}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>
            </div>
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

          <div className="panel-row-between">
            <span>Laptop Display</span>
            <div className="led-pills">
              {SCREEN_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip-btn ${screenMode === m.id ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.ensureContext();
                    audioEngine.playTone(680, 0.08, 0.04);
                    setScreenMode(m.id);
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-row-between">
            <span>Multimeter</span>
            <div className="led-pills">
              {METER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip-btn ${meterMode === m.id ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.ensureContext();
                    audioEngine.playTone(m.id === 'beep' ? 2040 : 520, m.id === 'beep' ? 0.22 : 0.08, 0.05);
                    setMeterMode(m.id);
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-row-between">
            <button
              type="button"
              className={`chip-btn ${gpuTurbo ? 'active' : ''}`}
              onClick={() => {
                audioEngine.ensureContext();
                audioEngine.playTone(gpuTurbo ? 320 : 780, 0.16, 0.05, 'sawtooth');
                setGpuTurbo((v) => !v);
              }}
            >
              GPU Cooling: {gpuTurbo ? 'TURBO (4800 RPM)' : 'Auto (2400 RPM)'}
            </button>
            <button type="button" className="chip-btn" onClick={triggerBuzzer}>
              Piezo Test ♪
            </button>
          </div>

          <label className="range-control">
            <span>Ultrasonic Target Distance ({distanceCm} cm · {Math.round(distanceCm * 58.3)} µs)</span>
            <input
              type="range"
              min="5"
              max="120"
              value={distanceCm}
              onChange={(e) => setDistanceCm(Number(e.target.value))}
            />
          </label>

          <label className="range-control">
            <span>Servo Base Rotation ({servoAngle}°)</span>
            <input
              type="range"
              min="0"
              max="180"
              value={servoAngle}
              onChange={(e) => setServoAngle(Number(e.target.value))}
            />
          </label>

          <div className="panel-row-between">
            <label className="range-control" style={{ flex: 1, marginRight: 10 }}>
              <span>Elbow Pitch ({elbowAngle}°)</span>
              <input
                type="range"
                min="0"
                max="110"
                value={elbowAngle}
                onChange={(e) => setElbowAngle(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              className={`chip-btn ${clawClosed ? 'active' : ''}`}
              onClick={() => {
                audioEngine.ensureContext();
                audioEngine.playCubeTurn();
                setClawClosed((v) => !v);
              }}
            >
              Gripper: {clawClosed ? 'Clamped' : 'Open'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
