import * as THREE from 'three';
import { getVelvetTexture } from '../utils/proceduralTextures';

export function createDetailedSanta() {
  const santa = new THREE.Group();

  const velvetTex = getVelvetTexture('#8f1522');
  const suitMat = new THREE.MeshPhysicalMaterial({
    map: velvetTex,
    color: '#9b1826',
    roughness: 0.72,
    metalness: 0.03,
    sheen: 1.0,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#ff8a96'),
  });

  const furMat = new THREE.MeshStandardMaterial({
    color: '#f5efe6',
    roughness: 0.94,
    metalness: 0.02,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: '#efc1a4',
    roughness: 0.58,
    metalness: 0.02,
  });

  const cheekMat = new THREE.MeshStandardMaterial({
    color: '#e58e83',
    roughness: 0.62,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#1b1412',
    roughness: 0.42,
    metalness: 0.15,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#e3bb68',
    roughness: 0.25,
    metalness: 0.88,
  });

  // Boots & legs
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.7, 16), suitMat);
  leftLeg.position.set(-0.24, 0.42, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.24;
  santa.add(leftLeg, rightLeg);

  const bootGeo = new THREE.CylinderGeometry(0.17, 0.2, 0.34, 16);
  const leftBoot = new THREE.Mesh(bootGeo, leatherMat);
  leftBoot.position.set(-0.24, 0.17, 0.04);
  const rightBoot = leftBoot.clone();
  rightBoot.position.x = 0.24;
  santa.add(leftBoot, rightBoot);

  // Coat torso (warm, rounded silhouette)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.72, 1.32, 24), suitMat);
  torso.position.y = 1.28;
  torso.castShadow = true;
  santa.add(torso);

  // Belly curvature
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 20), suitMat);
  belly.scale.set(1.02, 0.92, 0.94);
  belly.position.set(0, 1.15, 0.08);
  santa.add(belly);

  // White fur trim along coat bottom & center vertical trim
  const bottomFur = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.095, 14, 36), furMat);
  bottomFur.rotation.x = Math.PI / 2;
  bottomFur.position.y = 0.65;
  santa.add(bottomFur);

  const centerFur = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 0.12), furMat);
  centerFur.position.set(0, 1.25, 0.63);
  santa.add(centerFur);

  // Leather belt & ornate brushed-gold buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.065, 12, 36), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 1.05, 0.04);
  santa.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 0.07), goldMat);
  buckle.position.set(0, 1.05, 0.63);
  santa.add(buckle);

  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 14, 28), furMat);
  collarFur.rotation.x = Math.PI / 2;
  collarFur.position.set(0, 1.9, 0.03);
  santa.add(collarFur);

  // Head pivot for natural nods and greetings
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.22, 0.04);
  santa.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 28, 24), skinMat);
  head.scale.set(0.98, 1.04, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Nose & rosy cheeks
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), cheekMat);
  nose.position.set(0, -0.02, 0.34);
  headGroup.add(nose);

  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), cheekMat);
  leftCheek.scale.set(1.2, 0.85, 0.6);
  leftCheek.position.set(-0.17, -0.06, 0.27);
  const rightCheek = leftCheek.clone();
  rightCheek.position.x = 0.17;
  headGroup.add(leftCheek, rightCheek);

  // Warm eyes (with eyelids for blinking)
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1b2633', roughness: 0.2 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const leftEye = new THREE.Group();
  leftEye.position.set(-0.115, 0.07, 0.3);
  const eyeBallL = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), eyeMat);
  const eyeGlintL = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), glintMat);
  eyeGlintL.position.set(0.01, 0.012, 0.028);
  leftEye.add(eyeBallL, eyeGlintL);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.115;
  headGroup.add(leftEye, rightEye);

  // Bushy eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.028, 0.09, 6, 10);
  const leftBrow = new THREE.Mesh(browGeo, furMat);
  leftBrow.rotation.z = Math.PI / 2 - 0.12;
  leftBrow.position.set(-0.12, 0.15, 0.31);
  const rightBrow = new THREE.Mesh(browGeo, furMat);
  rightBrow.rotation.z = Math.PI / 2 + 0.12;
  rightBrow.position.set(0.12, 0.15, 0.31);
  headGroup.add(leftBrow, rightBrow);

  // Spectacles (subtle warm gold wire frames for elderly-uncle warmth)
  const glassFrameMat = goldMat;
  const leftRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 8, 20), glassFrameMat);
  leftRim.position.set(-0.115, 0.065, 0.325);
  const rightRim = leftRim.clone();
  rightRim.position.x = 0.115;
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 8), glassFrameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.075, 0.33);
  headGroup.add(leftRim, rightRim, bridge);

  // Sculpted full snowy beard (jaw pivot so it moves naturally when speaking!)
  const beardGroup = new THREE.Group();
  beardGroup.position.set(0, -0.09, 0.22);
  headGroup.add(beardGroup);

  const beardPuffs = [
    { x: 0, y: -0.14, z: 0.06, r: 0.22, sx: 1.25, sy: 1.35, sz: 0.78 },
    { x: -0.14, y: -0.06, z: 0.03, r: 0.15, sx: 1.0, sy: 1.1, sz: 0.85 },
    { x: 0.14, y: -0.06, z: 0.03, r: 0.15, sx: 1.0, sy: 1.1, sz: 0.85 },
    { x: 0, y: -0.31, z: 0.02, r: 0.16, sx: 1.0, sy: 1.25, sz: 0.72 },
  ];
  beardPuffs.forEach((p) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(p.r, 18, 16), furMat);
    puff.scale.set(p.sx, p.sy, p.sz);
    puff.position.set(p.x, p.y, p.z);
    beardGroup.add(puff);
  });

  // Mustache
  const stacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.12, 8, 12), furMat);
  stacheL.rotation.z = Math.PI / 2 + 0.28;
  stacheL.position.set(-0.085, 0.025, 0.12);
  const stacheR = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.12, 8, 12), furMat);
  stacheR.rotation.z = Math.PI / 2 - 0.28;
  stacheR.position.set(0.085, 0.025, 0.12);
  beardGroup.add(stacheL, stacheR);

  // Velvet Santa Hat with fluffy brim & drooping pom-pom
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.085, 14, 30), furMat);
  hatBrim.rotation.x = Math.PI / 2 - 0.12;
  hatBrim.position.set(0, 0.24, -0.01);
  headGroup.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.56, 20), suitMat);
  hatCone.position.set(0.04, 0.48, -0.05);
  hatCone.rotation.z = -0.22;
  hatCone.rotation.x = -0.18;
  headGroup.add(hatCone);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), furMat);
  pom.position.set(0.14, 0.72, -0.14);
  headGroup.add(pom);

  // Arms (pivoted at shoulders for waving & reaching into the gift bag)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.56, 1.78, 0.04);
  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.52, 10, 16), suitMat);
  leftSleeve.position.set(-0.08, -0.28, 0.06);
  leftSleeve.rotation.z = 0.24;
  const leftCuff = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 10, 20), furMat);
  leftCuff.rotation.x = Math.PI / 2;
  leftCuff.position.set(-0.15, -0.55, 0.1);
  const leftMitten = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), skinMat);
  leftMitten.position.set(-0.17, -0.66, 0.12);
  leftArmPivot.add(leftSleeve, leftCuff, leftMitten);
  santa.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.56, 1.78, 0.04);
  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.52, 10, 16), suitMat);
  rightSleeve.position.set(0.08, -0.28, 0.08);
  rightSleeve.rotation.z = -0.24;
  const rightCuff = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 10, 20), furMat);
  rightCuff.rotation.x = Math.PI / 2;
  rightCuff.position.set(0.15, -0.55, 0.12);
  const rightMitten = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), skinMat);
  rightMitten.position.set(0.17, -0.66, 0.14);
  rightArmPivot.add(rightSleeve, rightCuff, rightMitten);
  santa.add(rightArmPivot);

  // Traditional red velvet gift bag beside Santa
  const bagGroup = new THREE.Group();
  bagGroup.position.set(-0.88, 0.02, 0.36);
  const bagBody = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 18), suitMat);
  bagBody.scale.set(0.95, 1.24, 0.88);
  bagBody.position.y = 0.56;
  bagBody.castShadow = true;
  bagGroup.add(bagBody);

  const bagNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.24, 18), suitMat);
  bagNeck.position.y = 1.18;
  bagGroup.add(bagNeck);

  const bagCord = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 10, 24), goldMat);
  bagCord.rotation.x = Math.PI / 2;
  bagCord.position.y = 1.1;
  bagGroup.add(bagCord);

  const bagRim = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 18, 1, true), suitMat);
  bagRim.rotation.x = Math.PI;
  bagRim.position.y = 1.32;
  bagGroup.add(bagRim);
  santa.add(bagGroup);

  function update(elapsed, { speaking = false, searching = 0, pulling = 0, waving = false } = {}) {
    // Gentle breathing
    const breath = Math.sin(elapsed * 1.9);
    torso.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.014);
    belly.scale.set(1.02 + breath * 0.015, 0.92, 0.94 + breath * 0.018);

    // Friendly blinking every ~3.8s
    const blinkCycle = elapsed % 3.8;
    const blink = blinkCycle > 3.64 ? 0.12 : 1;
    leftEye.scale.y = blink;
    rightEye.scale.y = blink;

    // Head & torso animation: turn toward red bag (-X) and peer inside when searching
    if (searching > 0) {
      const rummage = Math.sin(elapsed * 5.2) * 0.12 + Math.cos(elapsed * 3.1) * 0.07;
      headGroup.rotation.y = -0.45 * searching + rummage * 0.35;
      headGroup.rotation.x = 0.36 * searching + Math.sin(elapsed * 4.1) * 0.06;
      torso.rotation.y = -0.26 * searching;
      torso.rotation.x = 0.12 * searching;
      beardGroup.position.y = speaking ? -0.09 - Math.abs(Math.sin(elapsed * 12)) * 0.045 : -0.09;
    } else if (pulling > 0) {
      headGroup.rotation.y = -0.45 * (1 - pulling) + 0.12 * pulling;
      headGroup.rotation.x = 0.24 * (1 - pulling) - 0.06 * pulling;
      torso.rotation.y = -0.26 * (1 - pulling);
      torso.rotation.x = 0.12 * (1 - pulling);
      beardGroup.position.y = speaking ? -0.09 - Math.abs(Math.sin(elapsed * 12)) * 0.045 : -0.09;
    } else {
      torso.rotation.y = 0;
      torso.rotation.x = 0;
      if (speaking) {
        beardGroup.position.y = -0.09 - Math.abs(Math.sin(elapsed * 12.5)) * 0.05;
        headGroup.rotation.x = Math.sin(elapsed * 3.6) * 0.065;
        headGroup.rotation.y = Math.sin(elapsed * 1.9) * 0.1;
      } else {
        beardGroup.position.y = -0.09;
        headGroup.rotation.x = Math.sin(elapsed * 1.1) * 0.025;
        headGroup.rotation.y = Math.sin(elapsed * 0.65) * 0.05;
      }
    }

    // Natural arm rummaging inside the red bag, lifting out, or greeting wave
    if (searching > 0) {
      const dip = Math.sin(elapsed * 6.4) * 0.18 + Math.cos(elapsed * 2.9) * 0.1;
      leftArmPivot.rotation.z = (-0.52 + dip * 0.5) * searching;
      leftArmPivot.rotation.x = (-0.78 + dip) * searching;
      rightArmPivot.rotation.z = 0.36 * searching;
      rightArmPivot.rotation.x = (-0.48 + Math.sin(elapsed * 4.5) * 0.14) * searching;
      bagRim.scale.setScalar(1 + 0.18 * searching);
      bagGroup.rotation.z = Math.sin(elapsed * 5.2) * 0.05 * searching;
    } else if (pulling > 0) {
      leftArmPivot.rotation.z = -0.45 + pulling * 0.65;
      leftArmPivot.rotation.x = -0.82 + pulling * 0.25;
      rightArmPivot.rotation.z = 0.35 - pulling * 0.15;
      rightArmPivot.rotation.x = -0.58;
      bagRim.scale.setScalar(1 + 0.15 * (1 - pulling));
      bagGroup.rotation.z = 0;
    } else {
      leftArmPivot.rotation.z = Math.sin(elapsed * 1.3) * 0.04;
      leftArmPivot.rotation.x = 0;
      bagRim.scale.setScalar(1);
      bagGroup.rotation.z = 0;
      if (waving) {
        rightArmPivot.rotation.z = 2.15 + Math.sin(elapsed * 5.2) * 0.24;
        rightArmPivot.rotation.x = -0.35;
      } else {
        rightArmPivot.rotation.z = -Math.sin(elapsed * 1.2) * 0.04;
        rightArmPivot.rotation.x = speaking ? -0.36 + Math.sin(elapsed * 4.2) * 0.13 : 0;
      }
    }
  }

  return { group: santa, bagGroup, headGroup, update };
}
