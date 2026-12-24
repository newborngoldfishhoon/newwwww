import * as THREE from 'three';
import { getSnowTexture, getSnowflakeSpriteTexture } from '../utils/proceduralTextures';

export function createSnowyNightWorld(scene, options = {}) {
  const {
    starCount = 900,
    snowCount = 1100,
    mountainRadius = 115,
    treeCount = 46,
  } = options;

  const group = new THREE.Group();
  scene.add(group);

  // Midnight-blue atmospheric sky dome with subtle horizon glow
  const skyGeo = new THREE.SphereGeometry(180, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#030916') },
      uMid: { value: new THREE.Color('#0a1b34') },
      uHorizon: { value: new THREE.Color('#193356') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, -0.2, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(-0.05, 0.25, h));
        col = mix(col, uTop, smoothstep(0.2, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // Glowing moon + soft atmospheric halo
  const moonGroup = new THREE.Group();
  moonGroup.position.set(22, 27, -78);
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 36, 36),
    new THREE.MeshBasicMaterial({ color: '#fff8e7' })
  );
  moonGroup.add(moonMesh);

  const innerGlowMat = new THREE.SpriteMaterial({
    map: getSnowflakeSpriteTexture(),
    color: '#ffeec4',
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerGlow = new THREE.Sprite(innerGlowMat);
  innerGlow.scale.set(16, 16, 1);
  moonGroup.add(innerGlow);

  const haloMat = new THREE.SpriteMaterial({
    map: getSnowflakeSpriteTexture(),
    color: '#7daee8',
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(36, 36, 1);
  moonGroup.add(haloSprite);
  group.add(moonGroup);

  // Moon directional light + cool ambient fill
  const moonLight = new THREE.DirectionalLight('#c4dcf9', 1.4);
  moonLight.position.set(22, 30, -52);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  group.add(moonLight);

  const hemiLight = new THREE.HemisphereLight('#6b92c8', '#152236', 0.78);
  group.add(hemiLight);

  // Twinkling starfield
  const starPos = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    const r = 135 + Math.random() * 20;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starSizes[i] = 0.6 + Math.random() * 1.9;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#eef5ff',
    size: 0.55,
    map: getSnowflakeSpriteTexture(),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // Smooth rolling snow terrain ground (zero seam artifacts)
  const snowTex = getSnowTexture();
  const groundGeo = new THREE.PlaneGeometry(260, 260, 96, 96);
  groundGeo.rotateX(-Math.PI / 2);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    const dist = Math.hypot(x, z);
    const gentle = Math.sin(x * 0.065 + 0.5) * Math.cos(z * 0.06 - 0.3) * 0.72 + Math.sin(x * 0.13 - z * 0.09) * 0.28;
    const ridge = dist > 30 ? Math.pow((dist - 30) / 34, 1.45) * (2.0 + Math.sin(x * 0.11 + z * 0.08) * 1.1) : 0;
    gPos.setY(i, -1.6 + gentle + ridge);
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    map: snowTex,
    color: '#cfdff0',
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  group.add(ground);

  // Smooth, realistic multi-ridge alpine mountain range using displaced terrain mesh & snow-line shader
  const mountainGroup = new THREE.Group();
  const rangeGeo = new THREE.PlaneGeometry(250, 95, 160, 72);
  rangeGeo.rotateX(-Math.PI / 2);
  const rPos = rangeGeo.attributes.position;
  const rColors = new Float32Array(rPos.count * 3);
  const rockCol = new THREE.Color('#132136');
  const snowCol = new THREE.Color('#d2e3f5');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const z = rPos.getZ(i);
    // Distance envelope so mountains rise steeply in back & taper at front/sides
    const zNorm = (z + 47.5) / 95; // 0 = back, 1 = front
    const envelope = Math.sin(Math.max(0, Math.min(1, zNorm)) * Math.PI);
    const sideTaper = 1 - Math.pow(Math.abs(x) / 128, 2.2);

    // Multi-octave ridged noise for organic alpine crests
    const n1 = 1 - Math.abs(Math.sin(x * 0.042 + 0.7) * Math.cos(z * 0.055 - 0.2));
    const n2 = 1 - Math.abs(Math.sin(x * 0.095 - z * 0.07) * Math.cos(x * 0.06 + z * 0.11));
    const n3 = Math.sin(x * 0.22 + z * 0.19) * 0.12;
    const ridgeHeight = Math.max(0, (n1 * 0.65 + n2 * 0.35 + n3) * 44 * envelope * Math.max(0, sideTaper));
    rPos.setY(i, ridgeHeight - 2.2);

    const snowFactor = THREE.MathUtils.smoothstep(ridgeHeight, 10, 29);
    tmpCol.copy(rockCol).lerp(snowCol, snowFactor);
    rColors[i * 3] = tmpCol.r;
    rColors[i * 3 + 1] = tmpCol.g;
    rColors[i * 3 + 2] = tmpCol.b;
  }
  rangeGeo.setAttribute('color', new THREE.BufferAttribute(rColors, 3));
  rangeGeo.computeVertexNormals();

  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });
  const mountainRange = new THREE.Mesh(rangeGeo, mountainMat);
  mountainRange.position.set(0, 0, -78);
  mountainGroup.add(mountainRange);
  group.add(mountainGroup);

  // Realistic snow-dusted pine trees
  const pineGroup = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b2619', roughness: 0.95 });
  const needleMat = new THREE.MeshStandardMaterial({ color: '#143326', roughness: 0.88 });
  const treeSnowMat = new THREE.MeshStandardMaterial({ color: '#dfebf7', roughness: 0.78 });

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 1.45 - Math.PI * 0.72;
    const dist = 16 + ((i * 19) % 34);
    const tx = Math.sin(angle) * dist * 1.35 + ((i % 3) - 1) * 2.4;
    const tz = -Math.cos(angle) * dist - 6;
    if (Math.abs(tx) < 5 && tz > -16) continue; // Keep center sightline clear

    const scale = 0.75 + ((i * 13) % 10) * 0.09;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.4, 7), trunkMat);
    trunk.position.y = 0.7;
    tree.add(trunk);

    for (let tier = 0; tier < 4; tier++) {
      const r = (1.75 - tier * 0.34) * scale;
      const h = (1.85 - tier * 0.22) * scale;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), needleMat);
      cone.position.y = 1.4 + tier * 1.05 * scale;
      cone.castShadow = true;
      tree.add(cone);

      const snowTier = new THREE.Mesh(new THREE.ConeGeometry(r * 0.86, h * 0.56, 8), treeSnowMat);
      snowTier.position.y = 1.4 + tier * 1.05 * scale + h * 0.23;
      tree.add(snowTier);
    }

    tree.position.set(tx, -1.65, tz);
    pineGroup.add(tree);
  }
  group.add(pineGroup);

  // Volumetric-feel gentle 3D snowfall
  const snowPositions = new Float32Array(snowCount * 3);
  const snowDrifts = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 65;
    snowPositions[i * 3 + 1] = Math.random() * 34 - 2;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 65 - 10;
    snowDrifts[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    color: '#ffffff',
    size: 0.26,
    map: getSnowflakeSpriteTexture(),
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  function update(elapsed, dt) {
    const posArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      posArr[idx + 1] -= dt * (1.2 + (i % 5) * 0.22);
      posArr[idx] += Math.sin(elapsed * 0.7 + snowDrifts[i]) * dt * 0.45;
      if (posArr[idx + 1] < -2.2) {
        posArr[idx + 1] = 30;
        posArr[idx] = (Math.random() - 0.5) * 65;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
    stars.rotation.y = elapsed * 0.004;
    haloSprite.material.opacity = 0.36 + Math.sin(elapsed * 0.9) * 0.06;
  }

  return { group, update, moonLight, mountainRadius };
}
