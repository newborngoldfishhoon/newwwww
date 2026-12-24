import * as THREE from 'three';
import { getVelvetTexture, getWoodTexture } from '../utils/proceduralTextures';

/**
 * Builds a warm, cozy 3D Christmas living room backdrop featuring a visible
 * stone fireplace with flickering 3D flames, glowing embers, mantelpiece,
 * decorated Christmas tree with fairy lights, and warm hearth lighting.
 */
export function createCozyRoomBackdrop(scene, options = {}) {
  const { fireplaceX = -2.55, treeX = 2.95 } = options;
  const group = new THREE.Group();
  scene.add(group);

  // Warm hardwood floor & crimson velvet hearth rug
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 18),
    new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#5c3721', roughness: 0.68 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(3.3, 40),
    new THREE.MeshStandardMaterial({ map: getVelvetTexture('#7d1826'), roughness: 0.85 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.012, 0.4);
  rug.receiveShadow = true;
  group.add(rug);

  // Cozy timber-wainscoted back wall
  const wallMat = new THREE.MeshStandardMaterial({ color: '#3b241c', roughness: 0.86 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(22, 11), wallMat);
  backWall.position.set(0, 5.2, -3.9);
  backWall.receiveShadow = true;
  group.add(backWall);

  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(22, 1.5, 0.14),
    new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), color: '#4d2b19', roughness: 0.65 })
  );
  wainscot.position.set(0, 0.75, -3.85);
  group.add(wainscot);

  // Visible Stone & Timber Fireplace
  const fireplace = new THREE.Group();
  fireplace.position.set(fireplaceX, 0, -3.15);
  fireplace.rotation.y = 0.28;

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#5c4e48', roughness: 0.92 });
  const hearthBase = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.24, 1.35), stoneMat);
  hearthBase.position.y = 0.12;
  fireplace.add(hearthBase);

  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.1, 1.05), stoneMat);
  leftPillar.position.set(-0.92, 1.15, 0);
  const rightPillar = leftPillar.clone();
  rightPillar.position.x = 0.92;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.52, 1.08), stoneMat);
  lintel.position.set(0, 2.18, 0);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.8, 0.92), stoneMat);
  chimney.position.set(0, 3.7, -0.05);
  const fireBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 1.72, 0.2),
    new THREE.MeshStandardMaterial({ color: '#1b1210', roughness: 0.95 })
  );
  fireBack.position.set(0, 1.05, -0.35);
  fireplace.add(leftPillar, rightPillar, lintel, chimney, fireBack);

  // Carved oak mantelpiece
  const mantel = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.16, 1.24),
    new THREE.MeshStandardMaterial({ map: getWoodTexture('mahogany'), color: '#612d1d', roughness: 0.45 })
  );
  mantel.position.set(0, 2.48, 0.05);
  fireplace.add(mantel);

  // Pine garland & warm candles on the mantel
  const pineMat = new THREE.MeshStandardMaterial({ color: '#1c4d31', roughness: 0.85 });
  const candleMat = new THREE.MeshStandardMaterial({ color: '#f6ebd4', roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e6be66', roughness: 0.25, metalness: 0.88 });
  for (let i = -4; i <= 4; i++) {
    const sprig = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), pineMat);
    sprig.position.set(i * 0.27, 2.6, 0.48);
    fireplace.add(sprig);
  }
  [-0.95, 0.95].forEach((cx) => {
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.08, 12), goldMat);
    holder.position.set(cx, 2.6, 0.3);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 12), candleMat);
    candle.position.set(cx, 2.77, 0.3);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.09, 8),
      new THREE.MeshBasicMaterial({ color: '#ffd56b' })
    );
    flame.position.set(cx, 2.94, 0.3);
    fireplace.add(holder, candle, flame);
  });

  // Firewood logs & glowing ember bed
  const logMat = new THREE.MeshStandardMaterial({ color: '#3b2114', roughness: 0.95 });
  const logA = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.92, 10), logMat);
  logA.rotation.z = Math.PI / 2 - 0.12;
  logA.rotation.y = 0.25;
  logA.position.set(0, 0.36, 0.02);
  const logB = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.84, 10), logMat);
  logB.rotation.z = Math.PI / 2 + 0.16;
  logB.rotation.y = -0.3;
  logB.position.set(0.04, 0.46, -0.05);
  const emberBed = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 14, 10),
    new THREE.MeshBasicMaterial({ color: '#ff5d1a' })
  );
  emberBed.scale.set(1.2, 0.22, 0.65);
  emberBed.position.set(0, 0.28, 0.02);
  fireplace.add(logA, logB, emberBed);

  // Multi-tongue animated 3D flames
  const flames = [];
  const flameSpecs = [
    { x: -0.22, z: 0.04, sx: 0.16, sy: 0.46, col: '#ff7a1f', phase: 0 },
    { x: 0.0, z: 0.08, sx: 0.21, sy: 0.66, col: '#ffaa33', phase: 1.4 },
    { x: 0.22, z: 0.02, sx: 0.15, sy: 0.48, col: '#ff6e1a', phase: 2.8 },
    { x: 0.02, z: 0.12, sx: 0.12, sy: 0.38, col: '#ffe282', phase: 4.1 },
  ];
  flameSpecs.forEach((spec) => {
    const mesh = new THREE.Mesh(
      new THREE.ConeGeometry(spec.sx, spec.sy, 10),
      new THREE.MeshBasicMaterial({ color: spec.col, transparent: true, opacity: 0.92 })
    );
    mesh.position.set(spec.x, 0.48 + spec.sy * 0.42, spec.z);
    fireplace.add(mesh);
    flames.push({ mesh, baseY: mesh.position.y, phase: spec.phase });
  });

  // Warm flickering fire PointLight illuminating Santa & the room
  const fireLight = new THREE.PointLight('#ff9238', 22, 16, 1.4);
  fireLight.position.set(0, 1.05, 1.1);
  fireLight.castShadow = true;
  fireplace.add(fireLight);

  group.add(fireplace);

  // Decorated Christmas Tree on the right side
  const tree = new THREE.Group();
  tree.position.set(treeX, 0, -2.55);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.8, 10), logMat);
  trunk.position.y = 0.4;
  tree.add(trunk);

  const fairyBulbs = [];
  const bulbCols = ['#ffe082', '#ff6e7a', '#7fe3ff', '#ffd56b'];
  for (let tier = 0; tier < 4; tier++) {
    const r = 1.38 - tier * 0.26;
    const h = 1.25 - tier * 0.12;
    const y = 1.05 + tier * 0.72;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), pineMat);
    cone.position.y = y;
    cone.castShadow = true;
    tree.add(cone);

    for (let b = 0; b < 7 - tier; b++) {
      const a = (b / (7 - tier)) * Math.PI * 2 + tier * 0.5;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: bulbCols[(tier + b) % bulbCols.length] })
      );
      bulb.position.set(Math.cos(a) * r * 0.8, y - h * 0.22, Math.sin(a) * r * 0.8);
      tree.add(bulb);
      fairyBulbs.push({ bulb, phase: tier + b * 0.8 });
    }
  }
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: '#ffe588' })
  );
  star.position.y = 3.92;
  tree.add(star);

  const treeWarmLight = new THREE.PointLight('#ffd484', 8, 10);
  treeWarmLight.position.set(0, 2.2, 0.9);
  tree.add(treeWarmLight);
  group.add(tree);

  // Warm overhead chandelier fill + soft hemisphere warmth
  const warmSpot = new THREE.SpotLight('#ffdfb3', 48, 20, Math.PI / 3, 0.55);
  warmSpot.position.set(0.6, 5.4, 4.6);
  warmSpot.castShadow = true;
  group.add(warmSpot);

  const hemi = new THREE.HemisphereLight('#ffdcb3', '#3b2019', 1.15);
  group.add(hemi);

  function update(elapsed) {
    // Organic fireplace flicker
    fireLight.intensity = 20 + Math.sin(elapsed * 8.7) * 3.2 + Math.cos(elapsed * 14.3) * 1.8;
    flames.forEach(({ mesh, baseY, phase }) => {
      const flick = Math.sin(elapsed * 11 + phase) * 0.16 + Math.cos(elapsed * 17 - phase) * 0.09;
      mesh.scale.set(1 - flick * 0.35, 1 + flick * 0.8, 1 - flick * 0.35);
      mesh.position.y = baseY + flick * 0.12;
      mesh.rotation.z = Math.sin(elapsed * 7 + phase) * 0.08;
    });
    fairyBulbs.forEach(({ bulb, phase }) => {
      bulb.scale.setScalar(0.78 + Math.sin(elapsed * 3.4 + phase) * 0.3);
    });
    star.rotation.y = elapsed * 0.7;
  }

  return { group, update, fireLight };
}
