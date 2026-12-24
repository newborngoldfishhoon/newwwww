import * as THREE from 'three';
import { getVelvetTexture, getWrappingPaperTexture } from '../utils/proceduralTextures';

export function createWrappedGiftBox(palette = 'crimson') {
  const root = new THREE.Group();

  const paperTex = getWrappingPaperTexture(palette);
  const boxMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.42,
    metalness: 0.08,
  });

  const ribbonTex = getVelvetTexture('#c89a3d');
  const ribbonMat = new THREE.MeshStandardMaterial({
    map: ribbonTex,
    color: '#e3bb68',
    roughness: 0.3,
    metalness: 0.55,
  });

  const interiorMat = new THREE.MeshStandardMaterial({
    color: '#2a1617',
    roughness: 0.88,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: '#f4e3c1',
    roughness: 0.65,
  });

  // Hollow open-top lower box (bottom + 4 walls + inner lining)
  const w = 1.7;
  const h = 1.05;
  const t = 0.07;

  const bottomOuter = new THREE.Mesh(new THREE.BoxGeometry(w, t, w), boxMat);
  bottomOuter.position.y = t / 2;
  bottomOuter.castShadow = true;

  const innerFloor = new THREE.Mesh(new THREE.PlaneGeometry(w - t * 2, w - t * 2), interiorMat);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.y = t + 0.004;
  root.add(bottomOuter, innerFloor);

  const wallSpecs = [
    { size: [w, h, t], pos: [0, h / 2, w / 2 - t / 2], innerSize: [w - t * 2, h - t], innerPos: [0, h / 2 + t / 2, w / 2 - t - 0.003], innerRotY: Math.PI },
    { size: [w, h, t], pos: [0, h / 2, -w / 2 + t / 2], innerSize: [w - t * 2, h - t], innerPos: [0, h / 2 + t / 2, -w / 2 + t + 0.003], innerRotY: 0 },
    { size: [t, h, w - t * 2], pos: [-w / 2 + t / 2, h / 2, 0], innerSize: [w - t * 2, h - t], innerPos: [-w / 2 + t + 0.003, h / 2 + t / 2, 0], innerRotY: Math.PI / 2 },
    { size: [t, h, w - t * 2], pos: [w / 2 - t / 2, h / 2, 0], innerSize: [w - t * 2, h - t], innerPos: [w / 2 - t - 0.003, h / 2 + t / 2, 0], innerRotY: -Math.PI / 2 },
  ];

  wallSpecs.forEach((ws) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(...ws.size), boxMat);
    wall.position.set(...ws.pos);
    wall.castShadow = true;
    const lining = new THREE.Mesh(new THREE.PlaneGeometry(...ws.innerSize), interiorMat);
    lining.position.set(...ws.innerPos);
    lining.rotation.y = ws.innerRotY;
    root.add(wall, lining);
  });

  // Clean light inner cardboard rim along the open top edge so hollowness reads unmistakably
  [
    { size: [w - t * 0.4, 0.014, t * 0.85], pos: [0, h + 0.003, w / 2 - t / 2] },
    { size: [w - t * 0.4, 0.014, t * 0.85], pos: [0, h + 0.003, -w / 2 + t / 2] },
    { size: [t * 0.85, 0.014, w - t * 1.4], pos: [-w / 2 + t / 2, h + 0.003, 0] },
    { size: [t * 0.85, 0.014, w - t * 1.4], pos: [w / 2 - t / 2, h + 0.003, 0] },
  ].forEach((r) => {
    const rimStrip = new THREE.Mesh(new THREE.BoxGeometry(...r.size), rimMat);
    rimStrip.position.set(...r.pos);
    root.add(rimStrip);
  });

  // Vertical side ribbons on the 4 exterior faces ONLY (never covering the hollow top)
  [
    { size: [0.2, h, 0.02], pos: [0, h / 2, w / 2 + 0.01] },
    { size: [0.2, h, 0.02], pos: [0, h / 2, -w / 2 - 0.01] },
    { size: [0.02, h, 0.2], pos: [-w / 2 - 0.01, h / 2, 0] },
    { size: [0.02, h, 0.2], pos: [w / 2 + 0.01, h / 2, 0] },
  ].forEach((sr) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(...sr.size), ribbonMat);
    rib.position.set(...sr.pos);
    root.add(rib);
  });

  // Lid pivot at back edge so it tilts and lifts realistically
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.08, -0.88);
  root.add(lidPivot);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0, 0.88);
  lidPivot.add(lidGroup);

  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.24, 1.82), boxMat);
  lidMesh.castShadow = true;
  lidGroup.add(lidMesh);

  const lidRibA = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.26, 0.22), ribbonMat);
  const lidRibB = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.85), ribbonMat);
  lidGroup.add(lidRibA, lidRibB);

  // Sculpted 3D ribbon bow on top of lid
  const bowGroup = new THREE.Group();
  bowGroup.position.y = 0.16;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), ribbonMat);
  bowGroup.add(knot);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 10, 22), ribbonMat);
    loop.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    loop.rotation.x = Math.PI / 3;
    loop.position.set(Math.cos(loop.rotation.y) * 0.18, 0.07, -Math.sin(loop.rotation.y) * 0.18);
    bowGroup.add(loop);
  }
  lidGroup.add(bowGroup);

  // Warm interior spill light when box opens
  const innerLight = new THREE.PointLight('#ffd485', 0, 6);
  innerLight.position.set(0, 0.9, 0);
  root.add(innerLight);

  function setOpenProgress(t) {
    // t in [0, 1]
    const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    lidPivot.rotation.x = -eased * 1.95;
    lidPivot.position.y = 1.08 + eased * 0.35;
    lidPivot.position.z = -0.88 - eased * 0.35;
    bowGroup.scale.setScalar(Math.max(0.01, 1 - eased * 0.18));
    innerLight.intensity = eased * 5.2;
  }

  return { group: root, lidPivot, innerLight, setOpenProgress };
}
