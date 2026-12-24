import * as THREE from 'three';
import { getWoodTexture } from '../utils/proceduralTextures';

function createReindeer(isLead = false) {
  const deer = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: '#6b452d', roughness: 0.82 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#b79779', roughness: 0.86 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#d7c5ab', roughness: 0.72 });
  const harnessMat = new THREE.MeshStandardMaterial({ color: '#2b1812', roughness: 0.5 });
  const bellMat = new THREE.MeshStandardMaterial({ color: '#eab95a', roughness: 0.25, metalness: 0.9 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.72, 10, 14), coatMat);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.78;
  deer.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), bellyMat);
  chest.position.set(0.35, 0.8, 0);
  deer.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.45, 10), coatMat);
  neck.position.set(0.45, 1.06, 0);
  neck.rotation.z = -0.4;
  deer.add(neck);

  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 8, 12), coatMat);
  head.rotation.z = Math.PI / 2 + 0.18;
  head.position.set(0.62, 1.26, 0);
  deer.add(head);

  const noseMat = isLead
    ? new THREE.MeshStandardMaterial({ color: '#e63333', emissive: '#ff2b2b', emissiveIntensity: 1.5 })
    : new THREE.MeshStandardMaterial({ color: '#231917', roughness: 0.4 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), noseMat);
  nose.position.set(0.79, 1.23, 0);
  deer.add(nose);

  // Antlers
  [-1, 1].forEach((side) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.42, 6), antlerMat);
    stem.position.set(0.55, 1.48, side * 0.09);
    stem.rotation.z = 0.28;
    stem.rotation.x = side * 0.25;
    deer.add(stem);
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.22, 6), antlerMat);
    prong.position.set(0.6, 1.55, side * 0.15);
    prong.rotation.z = -0.35;
    deer.add(prong);
  });

  // Collar + sleigh bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 18), harnessMat);
  collar.rotation.y = Math.PI / 2;
  collar.rotation.z = -0.35;
  collar.position.set(0.42, 0.96, 0);
  deer.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), bellMat);
  bell.position.set(0.51, 0.85, 0);
  deer.add(bell);

  // 4 animated legs
  const legGeo = new THREE.CylinderGeometry(0.045, 0.032, 0.62, 8);
  const legOffsets = [
    { x: 0.3, z: 0.13, phase: 0 },
    { x: 0.3, z: -0.13, phase: Math.PI },
    { x: -0.3, z: 0.13, phase: Math.PI * 0.7 },
    { x: -0.3, z: -0.13, phase: Math.PI * 1.7 },
  ];
  const legs = legOffsets.map(({ x, z, phase }) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.68, z);
    const mesh = new THREE.Mesh(legGeo, coatMat);
    mesh.position.y = -0.3;
    pivot.add(mesh);
    deer.add(pivot);
    return { pivot, phase };
  });

  return { group: deer, legs };
}

export function createReindeerSleigh({ includeSanta = true } = {}) {
  const root = new THREE.Group();

  const woodTex = getWoodTexture('mahogany');
  const sleighWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: '#6b191d',
    roughness: 0.38,
    metalness: 0.12,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#e5bd69',
    roughness: 0.22,
    metalness: 0.9,
  });
  const velvetMat = new THREE.MeshStandardMaterial({ color: '#9c1c2a', roughness: 0.75 });

  // Sleigh body
  const sleigh = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 1.2), sleighWoodMat);
  base.position.y = 0.62;
  sleigh.add(base);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 1.22), sleighWoodMat);
  backrest.position.set(-0.96, 1.04, 0);
  backrest.rotation.z = 0.18;
  sleigh.add(backrest);

  const frontProw = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.18, 16, 1, false, 0, Math.PI), sleighWoodMat);
  frontProw.rotation.x = Math.PI / 2;
  frontProw.position.set(0.95, 0.72, 0);
  sleigh.add(frontProw);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 1.02), velvetMat);
  cushion.position.set(-0.3, 0.92, 0);
  sleigh.add(cushion);

  // Brass runners
  [-0.56, 0.56].forEach((z) => {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.08, 0.07), goldMat);
    runner.position.set(0.1, 0.16, z);
    sleigh.add(runner);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 16, Math.PI * 1.15), goldMat);
    curl.position.set(1.38, 0.36, z);
    curl.rotation.z = -Math.PI * 0.5;
    sleigh.add(curl);
    [-0.65, 0.55].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), goldMat);
      strut.position.set(sx, 0.32, z);
      sleigh.add(strut);
    });
  });

  // Glowing brass sleigh lantern
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#ffd98a' })
  );
  lantern.position.set(1.18, 1.15, 0.45);
  sleigh.add(lantern);
  const lanternLight = new THREE.PointLight('#ffbe5c', 3.5, 10);
  lanternLight.position.copy(lantern.position);
  sleigh.add(lanternLight);

  // Miniature red gift bag in back of sleigh
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), velvetMat);
  sack.scale.set(0.9, 1.15, 0.9);
  sack.position.set(-0.68, 1.18, 0);
  sleigh.add(sack);

  if (includeSanta) {
    const santaMini = new THREE.Group();
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.72, 14), velvetMat);
    coat.position.y = 1.28;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 14, 14),
      new THREE.MeshStandardMaterial({ color: '#efc1a4', roughness: 0.6 })
    );
    head.position.y = 1.78;
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.9 })
    );
    beard.position.set(0.1, 1.68, 0);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 12), velvetMat);
    hat.position.set(-0.04, 2.02, 0);
    hat.rotation.z = 0.25;
    santaMini.add(coat, head, beard, hat);
    santaMini.position.set(-0.18, 0, 0);
    sleigh.add(santaMini);
  }

  root.add(sleigh);

  // Team of 4 reindeer (2 pairs)
  const reindeerList = [];
  const rows = [
    { x: 2.8, z: -0.45, lead: false },
    { x: 2.8, z: 0.45, lead: false },
    { x: 4.5, z: -0.42, lead: true },
    { x: 4.5, z: 0.42, lead: false },
  ];
  rows.forEach((cfg) => {
    const deer = createReindeer(cfg.lead);
    deer.group.position.set(cfg.x, 0.2, cfg.z);
    root.add(deer.group);
    reindeerList.push(deer);
  });

  // Golden reins connecting sleigh to reindeer
  const reinMat = new THREE.LineBasicMaterial({ color: '#e2bd70', transparent: true, opacity: 0.72 });
  [-0.42, 0.42].forEach((z) => {
    const pts = [
      new THREE.Vector3(0.95, 1.0, z * 0.6),
      new THREE.Vector3(2.8, 1.05, z),
      new THREE.Vector3(4.5, 1.05, z),
    ];
    const reinGeo = new THREE.BufferGeometry().setFromPoints(pts);
    root.add(new THREE.Line(reinGeo, reinMat));
  });

  function update(elapsed, speed = 1) {
    reindeerList.forEach((deer, idx) => {
      deer.legs.forEach((leg) => {
        leg.pivot.rotation.z = Math.sin(elapsed * 7 * speed + leg.phase + idx * 0.5) * 0.48 * speed;
      });
      deer.group.position.y = 0.2 + Math.sin(elapsed * 4.5 * speed + idx) * 0.08 * speed;
    });
    sleigh.position.y = Math.sin(elapsed * 2.5) * 0.05;
  }

  return { group: root, update, lanternLight };
}
