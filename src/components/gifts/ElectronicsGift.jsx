import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../utils/audioEngine';
import { getWoodTexture } from '../../utils/proceduralTextures';

const COMPONENTS = [
  { id: 'laptop', label: 'Laptop', spec: '16-core Workstation · Live Serial Monitor & Logic Analyzer', metric: '19.5V DC · 65W', cam: [-1.5, 2.2, 2.6], target: [-1.4, 0.7, -0.3] },
  { id: 'motherboard', label: 'Motherboard & CPU', spec: 'ATX PCB · Gold-Pin Processor, Dual-Channel RAM & M.2 NVMe SSD', metric: '1.25V Vcore · 4.8 GHz', cam: [0.3, 2.6, 2.2], target: [0.25, 0.25, -0.45] },
  { id: 'gpu', label: 'GPU', spec: 'Dual-Axial Graphics Card · Copper Heatpipes & GDDR6', metric: '12.0V PCIe · 2400 RPM', cam: [1.5, 2.1, 2.3], target: [0.95, 0.45, -0.45] },
  { id: 'boards', label: 'Arduino & Raspberry Pi', spec: 'ATmega328P Microcontroller + ARM Quad-Core SBC GPIO Header', metric: '5.00V / 3.30V Logic', cam: [-1.1, 2.0, 2.7], target: [-0.95, 0.25, 0.85] },
  { id: 'breadboard', label: 'Breadboard & Passives', spec: '830-Tie Breadboard, Jumper Wires, Resistors, Capacitors & LEDs', metric: '220 Ω · 100 µF · 20 mA', cam: [0.55, 1.9, 2.8], target: [0.45, 0.25, 0.85] },
  { id: 'sensors', label: 'Sensors & Multimeter', spec: 'Ultrasonic HC-SR04, Temp/Humidity Sensor & True-RMS Multimeter', metric: '40 kHz · 5.01 V', cam: [1.85, 2.1, 2.6], target: [1.65, 0.35, 0.75] },
  { id: 'robotics', label: 'Robotics Servo Arm', spec: 'High-Torque Metal-Gear Servo Actuator & Articulated Gripper', metric: 'PWM 50 Hz · 180°', cam: [2.1, 2.3, 2.1], target: [1.9, 0.85, -0.35] },
];

export default function ElectronicsGift({ state, onChange }) {
  const mountRef = useRef(null);
  const saved = useMemo(
    () => ({
      power: true,
      selected: 'laptop',
      leds: [true, false, true, false],
      servoAngle: 35,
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
    scene.background = new THREE.Color('#0c121b');

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 50);
    camera.position.set(0.2, 3.0, 4.3);
    camera.lookAt(0.1, 0.35, 0.15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    // Workbench mat & oak table
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.2, 3.2),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), roughness: 0.65 })
    );
    bench.position.y = -0.1;
    scene.add(bench);

    const esdMat = new THREE.MeshStandardMaterial({ color: '#142636', roughness: 0.8 });
    const mat = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.03, 2.65), esdMat);
    mat.position.y = 0.015;
    scene.add(mat);

    const key = new THREE.DirectionalLight('#fff2dc', 1.8);
    key.position.set(-2, 5, 4);
    scene.add(key, new THREE.HemisphereLight('#8dc2ff', '#1a2029', 0.9));

    const clickable = [];
    const registerClick = (mesh, id) => {
      mesh.userData.compId = id;
      clickable.push(mesh);
    };

    const metalMat = new THREE.MeshStandardMaterial({ color: '#39424f', roughness: 0.32, metalness: 0.82 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#e5bc63', roughness: 0.24, metalness: 0.9 });

    // 1. Laptop
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-1.45, 0.05, -0.35);
    laptopGroup.rotation.y = 0.25;
    const lpBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.92), metalMat);
    const lpScreenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.86, 0.04), metalMat);
    lpScreenFrame.position.set(0, 0.45, -0.45);
    lpScreenFrame.rotation.x = -0.22;
    const lpDisplayMat = new THREE.MeshBasicMaterial({ color: '#27dba6' });
    const lpDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.74), lpDisplayMat);
    lpDisplay.position.set(0, 0.45, -0.425);
    lpDisplay.rotation.x = -0.22;
    registerClick(lpBase, 'laptop');
    registerClick(lpScreenFrame, 'laptop');
    laptopGroup.add(lpBase, lpScreenFrame, lpDisplay);
    scene.add(laptopGroup);

    // 2. Motherboard + CPU + RAM + SSD
    const moboGroup = new THREE.Group();
    moboGroup.position.set(0.25, 0.05, -0.45);
    const pcbMat = new THREE.MeshStandardMaterial({ color: '#113a31', roughness: 0.48, metalness: 0.2 });
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 1.05), pcbMat);
    const cpuSocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), metalMat);
    cpuSocket.position.set(-0.15, 0.04, -0.1);
    const cpuChip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.24), goldMat);
    cpuChip.position.set(-0.15, 0.07, -0.1);
    // 2 RAM sticks
    for (let i = 0; i < 2; i++) {
      const ram = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.56), new THREE.MeshStandardMaterial({ color: '#263448', metalness: 0.6 }));
      ram.position.set(0.22 + i * 0.09, 0.11, -0.12);
      moboGroup.add(ram);
    }
    // M.2 SSD
    const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.12), new THREE.MeshStandardMaterial({ color: '#1f2329', metalness: 0.5 }));
    ssd.position.set(-0.12, 0.05, 0.26);
    registerClick(pcb, 'motherboard');
    registerClick(cpuChip, 'motherboard');
    moboGroup.add(pcb, cpuSocket, cpuChip, ssd);
    scene.add(moboGroup);

    // 3. Dual-Fan GPU
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(0.9, 0.16, -0.45);
    const gpuBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.96), metalMat);
    const fanMat = new THREE.MeshStandardMaterial({ color: '#15181e', roughness: 0.4 });
    const fans = [];
    [-0.22, 0.22].forEach((fz) => {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), fanMat);
      fan.rotation.z = Math.PI / 2;
      fan.position.set(0.12, 0, fz);
      fans.push(fan);
      gpuGroup.add(fan);
    });
    registerClick(gpuBody, 'gpu');
    gpuGroup.add(gpuBody);
    scene.add(gpuGroup);

    // 4. Arduino Uno & Raspberry Pi
    const boardsGroup = new THREE.Group();
    boardsGroup.position.set(-1.0, 0.05, 0.85);
    const arduino = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.48), new THREE.MeshStandardMaterial({ color: '#0c6887', roughness: 0.4 }));
    arduino.position.set(-0.38, 0, 0);
    const rpi = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.48), new THREE.MeshStandardMaterial({ color: '#166e3a', roughness: 0.45 }));
    rpi.position.set(0.42, 0, 0.04);
    registerClick(arduino, 'boards');
    registerClick(rpi, 'boards');
    boardsGroup.add(arduino, rpi);
    scene.add(boardsGroup);

    // 5. Breadboard + Jumper wires + Resistors + Capacitors + 4 Interactive LEDs
    const bbGroup = new THREE.Group();
    bbGroup.position.set(0.48, 0.06, 0.85);
    const bbBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.56), new THREE.MeshStandardMaterial({ color: '#eae6dc', roughness: 0.6 }));
    registerClick(bbBody, 'breadboard');
    bbGroup.add(bbBody);

    const ledColors = ['#ff3b4e', '#2ee58d', '#ffbe3b', '#3fa9ff'];
    const ledMeshes = ledColors.map((col, idx) => {
      const matLed = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), matLed);
      bulb.position.set(-0.34 + idx * 0.22, 0.09, -0.06);
      registerClick(bulb, 'breadboard');
      bbGroup.add(bulb);

      // Resistor next to LED
      const res = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), new THREE.MeshStandardMaterial({ color: '#cfa56e' }));
      res.rotation.z = Math.PI / 2;
      res.position.set(-0.34 + idx * 0.22, 0.055, 0.1);
      bbGroup.add(res);
      return { bulb, matLed, col };
    });

    // Electrolytic capacitor & jumper arc
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 12), new THREE.MeshStandardMaterial({ color: '#1b3158', metalness: 0.4 }));
    cap.position.set(0.44, 0.1, 0.06);
    const wire = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#e64c3c' }));
    wire.position.set(-0.1, 0.04, 0.02);
    bbGroup.add(cap, wire);
    scene.add(bbGroup);

    // 6. Ultrasonic Sensor & Digital Multimeter
    const sensorGroup = new THREE.Group();
    sensorGroup.position.set(1.68, 0.06, 0.78);
    const dmm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.85), new THREE.MeshStandardMaterial({ color: '#e29e21', roughness: 0.45 }));
    const dmmLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.25), new THREE.MeshBasicMaterial({ color: '#9ed4be' }));
    dmmLcd.rotation.x = -Math.PI / 2;
    dmmLcd.position.set(0, 0.065, -0.18);
    const hcsr = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), new THREE.MeshStandardMaterial({ color: '#1c539e' }));
    hcsr.position.set(-0.08, 0.12, -0.58);
    registerClick(dmm, 'sensors');
    registerClick(hcsr, 'sensors');
    sensorGroup.add(dmm, dmmLcd, hcsr);
    scene.add(sensorGroup);

    // 7. Robotics Servo Arm
    const robotGroup = new THREE.Group();
    robotGroup.position.set(1.88, 0.06, -0.35);
    const servoBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 16), metalMat);
    const armPivot = new THREE.Group();
    armPivot.position.y = 0.14;
    const armSegment = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.14), new THREE.MeshStandardMaterial({ color: '#c44034', roughness: 0.35, metalness: 0.5 }));
    armSegment.position.y = 0.38;
    const claw = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 16, Math.PI * 1.4), goldMat);
    claw.position.y = 0.82;
    armPivot.add(armSegment, claw);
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

    const targetCamPos = new THREE.Vector3(0.2, 3.0, 4.3);
    const targetLook = new THREE.Vector3(0.1, 0.35, 0.15);
    const currentLook = new THREE.Vector3(0.1, 0.35, 0.15);
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const { power: isOn, selected: selId, leds: ledState, servoAngle: sAngle } = liveRef.current;

      lpDisplayMat.color.set(isOn ? '#27dba6' : '#091518');
      dmmLcd.material.color.set(isOn ? '#9ed4be' : '#25322e');

      ledMeshes.forEach((item, idx) => {
        const lit = isOn && ledState[idx];
        item.matLed.emissiveIntensity = lit ? 2.2 : 0.05;
        item.bulb.scale.setScalar(lit ? 1.15 : 0.95);
      });

      if (isOn) {
        fans.forEach((f) => {
          f.rotation.x += 0.25;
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
