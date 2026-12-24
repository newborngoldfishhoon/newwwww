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
    color: '#221414',
    roughness: 0.8,
    side: THREE.BackSide,
  });

  // Lower open-top box shell
  const boxBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 1.7), boxMat);
  boxBody.position.y = 0.525;
  boxBody.castShadow = true;
  root.add(boxBody);

  const innerVoid = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.0, 1.62), interiorMat);
  innerVoid.position.y = 0.55;
  root.add(innerVoid);

  // Side ribbons on lower box
  const sideRibbonA = new THREE.Mesh(new THREE.BoxGeometry(1.73, 1.06, 0.2), ribbonMat);
  sideRibbonA.position.y = 0.525;
  const sideRibbonB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.06, 1.73), ribbonMat);
  sideRibbonB.position.y = 0.525;
  root.add(sideRibbonA, sideRibbonB);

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
