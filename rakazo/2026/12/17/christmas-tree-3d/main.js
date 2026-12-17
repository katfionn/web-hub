import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ==========================================
// 1. State & Configuration
// ==========================================
const state = {
  theme: 'warm',
  snowEnabled: true,
  autoRotate: true,
  musicPlaying: false,
  immersive: false,
  wishBoost: 0,
  cameraTargetPos: null,
  cameraTargetLook: null,
};

const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(0, 4.3, 15.8), look: new THREE.Vector3(0, 2.75, 0) },
  star: { pos: new THREE.Vector3(1.8, 8.6, 4.4), look: new THREE.Vector3(0, 7.55, 0) },
  gifts: { pos: new THREE.Vector3(3.9, 1.85, 5.2), look: new THREE.Vector3(0, 1.15, 0) },
};

const LIGHT_THEMES = {
  warm: [
    new THREE.Color('#ffd37a'),
    new THREE.Color('#ffae42'),
    new THREE.Color('#fff0c4'),
    new THREE.Color('#ff6b4a'),
  ],
  aurora: [
    new THREE.Color('#5efce8'),
    new THREE.Color('#736efe'),
    new THREE.Color('#a4f9ff'),
    new THREE.Color('#80ffaa'),
  ],
  party: [
    new THREE.Color('#ff4d6d'),
    new THREE.Color('#ffd166'),
    new THREE.Color('#06d6a0'),
    new THREE.Color('#4cc9f0'),
    new THREE.Color('#c77dff'),
  ],
  breath: [
    new THREE.Color('#ffe09e'),
    new THREE.Color('#9ad8ff'),
    new THREE.Color('#ffd6e8'),
  ],
  off: [new THREE.Color('#1a2238')],
};

// ==========================================
// 2. Scene, Camera, Renderer & Postprocessing
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#040916');
scene.fog = new THREE.FogExp2('#050c1d', 0.032);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.copy(CAMERA_PRESETS.overview.pos);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.58, // strength
  0.55, // radius
  0.84  // threshold
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(CAMERA_PRESETS.overview.look);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 3.6;
controls.maxDistance = 24;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minPolarAngle = 0.15;
controls.autoRotate = state.autoRotate;
controls.autoRotateSpeed = 0.55;

// ==========================================
// 3. Procedural Textures
// ==========================================
function createGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,230,170,0.45)', outer = 'rgba(0,0,0,0)') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, mid);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowflakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(235, 246, 255, 0.72)');
  grad.addColorStop(1, 'rgba(210, 232, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCandyStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff9f2';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#d62839';
  for (let i = -64; i < 128; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 12, 0);
    ctx.lineTo(i + 44, 64);
    ctx.lineTo(i + 32, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const glowTexture = createGlowTexture();
const snowTexture = createSnowflakeTexture();
const candyTexture = createCandyStripeTexture();

// ==========================================
// 4. Lighting
// ==========================================
const hemiLight = new THREE.HemisphereLight('#84a9ff', '#162038', 0.72);
scene.add(hemiLight);

const moonDirLight = new THREE.DirectionalLight('#b9d4ff', 1.25);
moonDirLight.position.set(-9, 16, 10);
moonDirLight.castShadow = true;
moonDirLight.shadow.mapSize.set(1024, 1024);
moonDirLight.shadow.camera.near = 2;
moonDirLight.shadow.camera.far = 40;
moonDirLight.shadow.camera.left = -9;
moonDirLight.shadow.camera.right = 9;
moonDirLight.shadow.camera.top = 12;
moonDirLight.shadow.camera.bottom = -4;
moonDirLight.shadow.bias = -0.0005;
scene.add(moonDirLight);

const rimLight = new THREE.DirectionalLight('#6788ff', 0.55);
rimLight.position.set(10, 8, -10);
scene.add(rimLight);

const treeCoreLight = new THREE.PointLight('#ffbb55', 6.5, 16, 1.4);
treeCoreLight.position.set(0, 3.8, 0);
scene.add(treeCoreLight);

const starPointLight = new THREE.PointLight('#ffe299', 5.5, 12, 1.5);
starPointLight.position.set(0, 7.65, 0);
scene.add(starPointLight);

// ==========================================
// 5. Night Sky, Stars & Moon
// ==========================================
const skyGroup = new THREE.Group();
scene.add(skyGroup);

// Stars
const starCount = 1600;
const starPositions = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);
const starTwinkleSeeds = new Float32Array(starCount);

for (let i = 0; i < starCount; i++) {
  const radius = 42 + Math.random() * 55;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(0.05 + Math.random() * 0.95);
  starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = radius * Math.cos(phi) + 2;
  starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

  const tint = Math.random();
  const c = new THREE.Color();
  if (tint < 0.3) c.set('#bfd8ff');
  else if (tint < 0.65) c.set('#ffffff');
  else c.set('#ffe5b0');

  starColors[i * 3] = c.r;
  starColors[i * 3 + 1] = c.g;
  starColors[i * 3 + 2] = c.b;
  starTwinkleSeeds[i] = Math.random() * Math.PI * 2;
}

const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
const starMat = new THREE.PointsMaterial({
  size: 0.42,
  map: glowTexture,
  vertexColors: true,
  transparent: true,
  opacity: 0.95,
  depthWrite: false,
  fog: false,
  blending: THREE.AdditiveBlending,
});
const starsMesh = new THREE.Points(starGeo, starMat);
skyGroup.add(starsMesh);

// Distant glowing moon
const moonGroup = new THREE.Group();
moonGroup.position.set(16, 14.5, -36);
const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.55, 32, 32),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.62, 1.9), toneMapped: false, fog: false })
);
moonGroup.add(moonMesh);
const moonHalo = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTexture,
    color: '#a8ccff',
    transparent: true,
    opacity: 0.5,
    fog: false,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
moonHalo.scale.set(15, 15, 1);
moonGroup.add(moonHalo);
skyGroup.add(moonGroup);

// ==========================================
// 6. Snowy Terrain & Wooden Pedestal
// ==========================================
const groundGeo = new THREE.CircleGeometry(72, 96, 0, Math.PI * 2);
groundGeo.rotateX(-Math.PI / 2);
const gPos = groundGeo.attributes.position;
for (let i = 0; i < gPos.count; i++) {
  const x = gPos.getX(i);
  const z = gPos.getZ(i);
  const dist = Math.hypot(x, z);
  const mound = Math.exp(-(dist * dist) / 36) * 0.24;
  const ripple = Math.sin(x * 0.38) * Math.cos(z * 0.38) * 0.08 * Math.min(1, dist / 6);
  const edgeWave = Math.sin(dist * 0.45) * 0.05;
  gPos.setY(i, mound + ripple + edgeWave - 0.04);
}
groundGeo.computeVertexNormals();

const groundMat = new THREE.MeshStandardMaterial({
  color: '#dce8f7',
  roughness: 0.86,
  metalness: 0.04,
});
const groundMesh = new THREE.Mesh(groundGeo, groundMat);
groundMesh.receiveShadow = true;
scene.add(groundMesh);

// Subtle snow sparkle grains on the ground
const groundSparkleCount = 450;
const gsPos = new Float32Array(groundSparkleCount * 3);
for (let i = 0; i < groundSparkleCount; i++) {
  const r = 1.6 + Math.random() * 14;
  const a = Math.random() * Math.PI * 2;
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  const y = Math.exp(-(r * r) / 36) * 0.24 + 0.03;
  gsPos[i * 3] = x;
  gsPos[i * 3 + 1] = y;
  gsPos[i * 3 + 2] = z;
}
const gsGeo = new THREE.BufferGeometry();
gsGeo.setAttribute('position', new THREE.BufferAttribute(gsPos, 3));
const gsMat = new THREE.PointsMaterial({
  size: 0.14,
  map: glowTexture,
  color: '#e8f4ff',
  transparent: true,
  opacity: 0.65,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
scene.add(new THREE.Points(gsGeo, gsMat));

// ==========================================
// 7. Layered Christmas Tree Assembly
// ==========================================
const treeGroup = new THREE.Group();
scene.add(treeGroup);

// Trunk
const trunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 1.55, 20);
const trunkMat = new THREE.MeshStandardMaterial({
  color: '#4c2e1c',
  roughness: 0.92,
  metalness: 0.02,
});
const trunk = new THREE.Mesh(trunkGeo, trunkMat);
trunk.position.y = 0.85;
trunk.castShadow = true;
trunk.receiveShadow = true;
treeGroup.add(trunk);

// Tree Skirt (festive crimson velvet base)
const skirtGeo = new THREE.CylinderGeometry(1.15, 1.55, 0.14, 36);
const skirtMat = new THREE.MeshStandardMaterial({
  color: '#7c1724',
  roughness: 0.82,
  metalness: 0.06,
});
const skirt = new THREE.Mesh(skirtGeo, skirtMat);
skirt.position.y = 0.22;
skirt.receiveShadow = true;
treeGroup.add(skirt);

const skirtTrim = new THREE.Mesh(
  new THREE.TorusGeometry(1.52, 0.06, 12, 48),
  new THREE.MeshStandardMaterial({ color: '#f3ede0', roughness: 0.9 })
);
skirtTrim.rotation.x = Math.PI / 2;
skirtTrim.position.y = 0.17;
treeGroup.add(skirtTrim);

// Helper: surface radius at height y along the whole tree envelope
function treeRadiusAtY(y) {
  const t = THREE.MathUtils.clamp((y - 1.15) / (7.35 - 1.15), 0, 1);
  return 2.68 * Math.pow(1 - t, 0.84) + 0.1;
}

// Sculpted Layered Pine Tiers + Snow Frosting
const tierSpecs = [
  { y: 1.85, radius: 2.75, height: 1.85, lobes: 14 },
  { y: 2.65, radius: 2.42, height: 1.72, lobes: 13 },
  { y: 3.45, radius: 2.08, height: 1.58, lobes: 12 },
  { y: 4.22, radius: 1.74, height: 1.44, lobes: 11 },
  { y: 4.95, radius: 1.42, height: 1.32, lobes: 10 },
  { y: 5.62, radius: 1.10, height: 1.16, lobes: 9 },
  { y: 6.24, radius: 0.78, height: 1.00, lobes: 8 },
  { y: 6.78, radius: 0.48, height: 0.82, lobes: 7 },
];

const foliageMeshes = [];
const branchClusterMatrices = [];
const branchClusterColors = [];
const dummy = new THREE.Object3D();

function createSculptedTierGeometry(radius, height, lobes, seed) {
  const radialSegs = 64;
  const heightSegs = 14;
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const baseGreen = new THREE.Color('#13462d');
  const tipGreen = new THREE.Color('#1f613f');
  const snowColor = new THREE.Color('#e8f2ff');
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const hNorm = (y + height / 2) / height; // 0 bottom, 1 top

    if (r > 0.001) {
      const wave =
        Math.sin(angle * lobes + seed) * 0.14 +
        Math.cos(angle * (lobes * 2) - seed * 1.5) * 0.05;
      const radialFactor = 1 + wave * (1 - hNorm * 0.65);
      x *= radialFactor;
      z *= radialFactor;

      // Branch droop near outer skirt
      const droop = Math.pow(1 - hNorm, 1.8) * (0.12 + 0.08 * Math.sin(angle * lobes + seed));
      y -= droop;
    }

    pos.setXYZ(i, x, y, z);

    // Subtle vertex coloring: darker inside, frosted snow on outer upper tips
    const outerRatio = THREE.MathUtils.clamp(r / (radius * 0.92), 0, 1);
    c.copy(baseGreen).lerp(tipGreen, outerRatio);
    const snowMask = THREE.MathUtils.smoothstep(outerRatio * (1 - hNorm * 0.35), 0.72, 0.98);
    c.lerp(snowColor, snowMask * 0.52);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const foliageMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.78,
  metalness: 0.04,
});

tierSpecs.forEach((tier, idx) => {
  const geo = createSculptedTierGeometry(tier.radius, tier.height, tier.lobes, idx * 1.37);
  const mesh = new THREE.Mesh(geo, foliageMat);
  mesh.position.y = tier.y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { baseRotY: idx * 0.4, swayPhase: idx * 0.75 };
  mesh.rotation.y = mesh.userData.baseRotY;
  treeGroup.add(mesh);
  foliageMeshes.push(mesh);

  // Add lush outward pine bough sprigs around each tier
  const sprigCount = Math.round(tier.radius * 22);
  for (let s = 0; s < sprigCount; s++) {
    const a = (s / sprigCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
    const hFrac = 0.08 + Math.random() * 0.55;
    const rHere = tier.radius * (1 - hFrac * 0.78) * (0.86 + Math.random() * 0.16);
    const yHere = tier.y - tier.height / 2 + hFrac * tier.height * 0.85;

    dummy.position.set(Math.cos(a) * rHere, yHere, Math.sin(a) * rHere);
    dummy.rotation.set(
      (Math.random() - 0.5) * 0.35 + 0.55,
      -a + Math.PI / 2,
      (Math.random() - 0.5) * 0.3
    );
    const sc = (0.14 + Math.random() * 0.11) * (0.55 + tier.radius * 0.22);
    dummy.scale.set(sc, sc * 1.65, sc);
    dummy.updateMatrix();
    branchClusterMatrices.push(dummy.matrix.clone());

    const col = new THREE.Color('#195838');
    if (Math.random() > 0.62) col.lerp(new THREE.Color('#dce9fa'), 0.45);
    branchClusterColors.push(col);
  }
});

const sprigGeo = new THREE.ConeGeometry(0.5, 1.2, 6);
const sprigMat = new THREE.MeshStandardMaterial({ roughness: 0.76, metalness: 0.05 });
const sprigInstanced = new THREE.InstancedMesh(sprigGeo, sprigMat, branchClusterMatrices.length);
sprigInstanced.castShadow = true;
sprigInstanced.receiveShadow = true;
branchClusterMatrices.forEach((m, i) => {
  sprigInstanced.setMatrixAt(i, m);
  sprigInstanced.setColorAt(i, branchClusterColors[i]);
});
sprigInstanced.instanceMatrix.needsUpdate = true;
if (sprigInstanced.instanceColor) sprigInstanced.instanceColor.needsUpdate = true;
treeGroup.add(sprigInstanced);

// ==========================================
// 8. Bethlehem Star Topper
// ==========================================
const starGroup = new THREE.Group();
starGroup.position.set(0, 7.55, 0);
treeGroup.add(starGroup);

function createStarShape(points = 5, outerR = 0.52, innerR = 0.22) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

const mainStarGeo = new THREE.ExtrudeGeometry(createStarShape(5, 0.52, 0.21), {
  depth: 0.12,
  bevelEnabled: true,
  bevelThickness: 0.05,
  bevelSize: 0.04,
  bevelSegments: 2,
});
mainStarGeo.center();

const starCoreMat = new THREE.MeshStandardMaterial({
  color: '#ffe08a',
  emissive: '#ffbe44',
  emissiveIntensity: 2.4,
  roughness: 0.18,
  metalness: 0.85,
  toneMapped: false,
});
const mainStarMesh = new THREE.Mesh(mainStarGeo, starCoreMat);
starGroup.add(mainStarMesh);

// Secondary crisp inner cross star for extra sparkle
const crossStarGeo = new THREE.ExtrudeGeometry(createStarShape(4, 0.68, 0.09), {
  depth: 0.04,
  bevelEnabled: false,
});
crossStarGeo.center();
const crossStarMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color(2.2, 1.85, 1.1),
  toneMapped: false,
  transparent: true,
  opacity: 0.78,
});
const crossStarMesh = new THREE.Mesh(crossStarGeo, crossStarMat);
crossStarMesh.rotation.z = Math.PI / 4;
starGroup.add(crossStarMesh);

const starHaloSprite = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTexture,
    color: '#ffd982',
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
starHaloSprite.scale.set(2.9, 2.9, 1);
starGroup.add(starHaloSprite);

// ==========================================
// 9. Spiral Golden Garland & Fairy Lights
// ==========================================
const spiralPoints = [];
const turns = 6.2;
const steps = 220;
for (let i = 0; i <= steps; i++) {
  const t = i / steps;
  const y = THREE.MathUtils.lerp(1.22, 7.05, t);
  const r = treeRadiusAtY(y) + 0.08;
  const angle = t * turns * Math.PI * 2;
  spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
}
const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);

// Golden Pearl Bead Garland
const beadCount = 260;
const beadGeo = new THREE.SphereGeometry(0.042, 10, 10);
const beadMat = new THREE.MeshStandardMaterial({
  color: '#f5cc6c',
  metalness: 0.92,
  roughness: 0.2,
});
const beadInstanced = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
for (let i = 0; i < beadCount; i++) {
  const t = i / (beadCount - 1);
  const p = spiralCurve.getPointAt(t);
  const sag = Math.sin(t * turns * Math.PI * 12) * 0.03;
  dummy.position.set(p.x, p.y - 0.04 + sag, p.z);
  const s = 1 - t * 0.35;
  dummy.scale.setScalar(s);
  dummy.rotation.set(0, 0, 0);
  dummy.updateMatrix();
  beadInstanced.setMatrixAt(i, dummy.matrix);
}
beadInstanced.instanceMatrix.needsUpdate = true;
treeGroup.add(beadInstanced);

// Fairy Light Bulbs (2 strands, 280 bulbs total)
const bulbCount = 280;
const bulbGeo = new THREE.SphereGeometry(0.056, 10, 10);
const bulbMat = new THREE.MeshBasicMaterial({
  color: '#ffffff',
  toneMapped: false,
});
const bulbInstanced = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
const bulbMeta = [];

for (let i = 0; i < bulbCount; i++) {
  const strand = i % 2;
  const t = (i / bulbCount) * 0.96 + 0.02;
  const y = THREE.MathUtils.lerp(1.18, 7.12, t);
  const r = treeRadiusAtY(y) + 0.09 + (strand === 1 ? 0.03 : 0);
  const angle = t * (strand === 0 ? 6.2 : -4.8) * Math.PI * 2 + strand * Math.PI;

  dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  dummy.scale.setScalar(1 - t * 0.25);
  dummy.rotation.set(0, 0, 0);
  dummy.updateMatrix();
  bulbInstanced.setMatrixAt(i, dummy.matrix);

  bulbMeta.push({
    t,
    phase: Math.random() * Math.PI * 2,
    speed: 1.5 + Math.random() * 2.5,
    colorIndex: i,
  });
}
bulbInstanced.instanceMatrix.needsUpdate = true;
treeGroup.add(bulbInstanced);

// ==========================================
// 10. Ornaments (Baubles & Candy Canes)
// ==========================================
const baubleCount = 96;
const baubleGeo = new THREE.SphereGeometry(0.135, 18, 18);
const baubleMat = new THREE.MeshPhysicalMaterial({
  color: '#ffffff',
  metalness: 0.78,
  roughness: 0.14,
  clearcoat: 1.0,
  clearcoatRoughness: 0.08,
});
const baubleInstanced = new THREE.InstancedMesh(baubleGeo, baubleMat, baubleCount);
baubleInstanced.castShadow = true;

const baublePalette = [
  new THREE.Color('#d62839'), // Ruby red
  new THREE.Color('#f4c45d'), // Champagne gold
  new THREE.Color('#1c7c54'), // Emerald
  new THREE.Color('#2b6cb0'), // Sapphire
  new THREE.Color('#e8eff8'), // Pearl silver
];

for (let i = 0; i < baubleCount; i++) {
  const t = 0.06 + (i / baubleCount) * 0.86;
  const y = THREE.MathUtils.lerp(1.25, 6.85, t);
  const r = treeRadiusAtY(y) + 0.02;
  const angle = i * 2.39996 + Math.random() * 0.35; // Golden angle distribution

  dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  const sc = (0.72 + Math.random() * 0.45) * (1 - t * 0.38);
  dummy.scale.setScalar(sc);
  dummy.rotation.set(0, 0, 0);
  dummy.updateMatrix();
  baubleInstanced.setMatrixAt(i, dummy.matrix);
  baubleInstanced.setColorAt(i, baublePalette[i % baublePalette.length]);
}
baubleInstanced.instanceMatrix.needsUpdate = true;
if (baubleInstanced.instanceColor) baubleInstanced.instanceColor.needsUpdate = true;
treeGroup.add(baubleInstanced);

// Candy Canes
function createCandyCaneMesh() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, 0),
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0.05, 0.19, 0),
    new THREE.Vector3(0.14, 0.18, 0),
    new THREE.Vector3(0.17, 0.1, 0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 20, 0.028, 10, false);
  const mat = new THREE.MeshStandardMaterial({
    map: candyTexture,
    roughness: 0.32,
    metalness: 0.05,
  });
  return new THREE.Mesh(geo, mat);
}

for (let i = 0; i < 14; i++) {
  const t = 0.12 + (i / 14) * 0.72;
  const y = THREE.MathUtils.lerp(1.4, 6.2, t);
  const r = treeRadiusAtY(y) + 0.07;
  const angle = i * 1.9 + 0.5;
  const cane = createCandyCaneMesh();
  cane.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  cane.rotation.y = -angle;
  cane.rotation.z = (Math.random() - 0.5) * 0.25;
  cane.scale.setScalar(1 - t * 0.25);
  treeGroup.add(cane);
}

// ==========================================
// 11. Gifts, Lanterns & Mini Snowman
// ==========================================
const propsGroup = new THREE.Group();
scene.add(propsGroup);

function createGiftBox(w, h, d, boxColor, ribbonColor) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.48, metalness: 0.1 })
  );
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.28,
    metalness: 0.55,
  });
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, w * 0.16), ribMat);
  rib1.position.y = h / 2;
  g.add(rib1);

  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(d * 0.16, h + 0.02, d + 0.02), ribMat);
  rib2.position.y = h / 2;
  g.add(rib2);

  // Ribbon bow
  const bow1 = new THREE.Mesh(new THREE.TorusGeometry(w * 0.13, 0.022, 8, 16), ribMat);
  bow1.position.set(-w * 0.09, h + 0.04, 0);
  bow1.rotation.set(Math.PI / 3, 0, Math.PI / 6);
  g.add(bow1);

  const bow2 = bow1.clone();
  bow2.position.x = w * 0.09;
  bow2.rotation.z = -Math.PI / 6;
  g.add(bow2);

  return g;
}

const giftConfigs = [
  { pos: [1.82, 0.12, 1.62], size: [0.76, 0.56, 0.76], rot: 0.35, box: '#c82337', rib: '#f5d280' },
  { pos: [-1.72, 0.12, 1.72], size: [0.68, 0.64, 0.68], rot: -0.45, box: '#1e5b44', rib: '#ffd166' },
  { pos: [0.65, 0.12, 2.24], size: [0.92, 0.44, 0.62], rot: 0.15, box: '#234a85', rib: '#f2f4f8' },
  { pos: [-0.82, 0.12, 2.26], size: [0.52, 0.46, 0.52], rot: 0.78, box: '#d9a441', rib: '#9e1928' },
  { pos: [2.42, 0.12, -0.35], size: [0.72, 0.52, 0.72], rot: -0.25, box: '#8b1e3f', rib: '#f7e1a0' },
  { pos: [-2.35, 0.12, 0.18], size: [0.82, 0.58, 0.74], rot: 0.52, box: '#266852', rib: '#d62839' },
  { pos: [1.45, 0.12, -1.92], size: [0.66, 0.54, 0.66], rot: 0.9, box: '#385b9c', rib: '#f5d280' },
  { pos: [-1.45, 0.12, -1.82], size: [0.78, 0.48, 0.68], rot: -0.7, box: '#b5283a', rib: '#f8f5ed' },
  // Stacked smaller gift
  { pos: [1.82, 0.68, 1.62], size: [0.42, 0.32, 0.42], rot: 0.85, box: '#f1f5fb', rib: '#c82337' },
];

giftConfigs.forEach((cfg) => {
  const gift = createGiftBox(cfg.size[0], cfg.size[1], cfg.size[2], cfg.box, cfg.rib);
  gift.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
  gift.rotation.y = cfg.rot;
  propsGroup.add(gift);
});

// Warm Glowing Vintage Lanterns
function createLantern(x, z) {
  const lantern = new THREE.Group();
  lantern.position.set(x, 0.14, z);

  const frameMat = new THREE.MeshStandardMaterial({ color: '#1b2232', metalness: 0.8, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 6), frameMat);
  base.position.y = 0.04;
  lantern.add(base);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.3, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.35, 0.55), toneMapped: false })
  );
  glass.position.y = 0.23;
  lantern.add(glass);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 6), frameMat);
  cap.position.y = 0.44;
  lantern.add(cap);

  const light = new THREE.PointLight('#ff9f43', 2.2, 5.5, 1.8);
  light.position.y = 0.26;
  lantern.add(light);

  propsGroup.add(lantern);
}

createLantern(2.45, 1.62);
createLantern(-2.35, 1.78);

// Cute Mini Snowman
function createSnowman(x, z) {
  const sm = new THREE.Group();
  sm.position.set(x, 0.1, z);
  sm.rotation.y = -0.55;

  const snowMat = new THREE.MeshStandardMaterial({ color: '#f3f7ff', roughness: 0.82 });
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), snowMat);
  b1.position.y = 0.32;
  b1.castShadow = true;
  sm.add(b1);

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 20), snowMat);
  b2.position.y = 0.78;
  b2.castShadow = true;
  sm.add(b2);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 20), snowMat);
  head.position.y = 1.14;
  head.castShadow = true;
  sm.add(head);

  // Scarf
  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.045, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#c82337', roughness: 0.8 })
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.98;
  sm.add(scarf);

  // Carrot nose
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: '#ff7b29', roughness: 0.5 })
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.14, 0.23);
  sm.add(nose);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#111622', roughness: 0.4 });
  [-0.06, 0.06].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
    eye.position.set(ex, 1.19, 0.17);
    sm.add(eye);
  });

  // Top hat
  const hatMat = new THREE.MeshStandardMaterial({ color: '#1a2030', roughness: 0.65 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20), hatMat);
  brim.position.y = 1.31;
  sm.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.22, 20), hatMat);
  crown.position.y = 1.42;
  sm.add(crown);

  propsGroup.add(sm);
}

createSnowman(-2.95, 1.15);

// ==========================================
// 12. Snowfall, Magic Helix & Wish Burst
// ==========================================
const snowCount = 1400;
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount);
const snowSeeds = new Float32Array(snowCount);

for (let i = 0; i < snowCount; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 34;
  snowPositions[i * 3 + 1] = Math.random() * 18;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
  snowSpeeds[i] = 0.75 + Math.random() * 1.25;
  snowSeeds[i] = Math.random() * Math.PI * 2;
}

const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snowMat = new THREE.PointsMaterial({
  size: 0.22,
  map: snowTexture,
  transparent: true,
  opacity: 0.84,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const snowPoints = new THREE.Points(snowGeo, snowMat);
scene.add(snowPoints);

// Rising golden magic dust around the tree
const dustCount = 160;
const dustPositions = new Float32Array(dustCount * 3);
const dustAngles = new Float32Array(dustCount);
const dustHeights = new Float32Array(dustCount);

for (let i = 0; i < dustCount; i++) {
  dustAngles[i] = Math.random() * Math.PI * 2;
  dustHeights[i] = 0.6 + Math.random() * 7.2;
}

const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMat = new THREE.PointsMaterial({
  size: 0.16,
  map: glowTexture,
  color: '#ffe099',
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const dustPoints = new THREE.Points(dustGeo, dustMat);
scene.add(dustPoints);

// Interactive Wish Burst Particles
const burstCount = 140;
const burstPos = new Float32Array(burstCount * 3);
const burstVel = [];
let burstActive = 0;

for (let i = 0; i < burstCount; i++) {
  burstVel.push(new THREE.Vector3());
}
const burstGeo = new THREE.BufferGeometry();
burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
const burstMat = new THREE.PointsMaterial({
  size: 0.26,
  map: glowTexture,
  color: '#ffe69a',
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const burstPoints = new THREE.Points(burstGeo, burstMat);
scene.add(burstPoints);

function triggerWishMagic(originY = 3.8) {
  state.wishBoost = 1.0;
  burstActive = 1.0;
  const pos = burstGeo.attributes.position;
  for (let i = 0; i < burstCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.3 + Math.random() * 1.4;
    const y = originY + (Math.random() - 0.5) * 1.6;
    pos.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    burstVel[i].set(
      Math.cos(a) * (0.8 + Math.random() * 1.8),
      2.2 + Math.random() * 3.4,
      Math.sin(a) * (0.8 + Math.random() * 1.8)
    );
  }
  pos.needsUpdate = true;
}

// ==========================================
// 13. Web Audio Music Box Synthesizer
// ==========================================
class MusicBoxPlayer {
  constructor() {
    this.ctx = null;
    this.timer = null;
    this.noteIdx = 0;
    this.playing = false;
    // Note frequencies (We Wish You a Merry Christmas + Jingle Bells)
    const F = {
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
    };
    this.melody = [
      // We Wish You a Merry Christmas
      [F.D4, 0.38], [F.G4, 0.38], [F.G4, 0.2], [F.A4, 0.2], [F.G4, 0.2], [F.F4, 0.2], [F.E4, 0.38], [F.E4, 0.38],
      [F.E4, 0.38], [F.A4, 0.38], [F.A4, 0.2], [F.B4, 0.2], [F.A4, 0.2], [F.G4, 0.2], [F.F4, 0.38], [F.D4, 0.38],
      [F.D4, 0.38], [F.B4, 0.38], [F.B4, 0.2], [F.C5, 0.2], [F.B4, 0.2], [F.A4, 0.2], [F.G4, 0.38], [F.E4, 0.38],
      [F.D4, 0.2], [F.D4, 0.2], [F.E4, 0.38], [F.A4, 0.38], [F.F4, 0.38], [F.G4, 0.72],
      // Jingle Bells chorus
      [F.E5, 0.28], [F.E5, 0.28], [F.E5, 0.54],
      [F.E5, 0.28], [F.E5, 0.28], [F.E5, 0.54],
      [F.E5, 0.28], [F.G5, 0.28], [F.C5, 0.38], [F.D5, 0.22], [F.E5, 0.72],
      [F.F5, 0.28], [F.F5, 0.28], [F.F5, 0.36], [F.F5, 0.22],
      [F.F5, 0.28], [F.E5, 0.28], [F.E5, 0.28], [F.E5, 0.18],
      [F.E5, 0.28], [F.D5, 0.28], [F.D5, 0.28], [F.E5, 0.28], [F.D5, 0.45], [F.G5, 0.55],
    ];
  }

  playTone(freq) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.14, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);

    osc1.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.4);
    osc2.stop(now + 1.4);
  }

  step() {
    if (!this.playing) return;
    const [freq, dur] = this.melody[this.noteIdx];
    this.playTone(freq);
    this.noteIdx = (this.noteIdx + 1) % this.melody.length;
    this.timer = setTimeout(() => this.step(), dur * 1000);
  }

  toggle() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.playing = !this.playing;
    if (this.playing) {
      this.step();
    } else if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    return this.playing;
  }
}

const musicBox = new MusicBoxPlayer();

// ==========================================
// 14. UI Bindings & Shareable Greeting Card
// ==========================================
const btnMusic = document.getElementById('btn-music');
const musicLabel = document.getElementById('music-label');
const btnCard = document.getElementById('btn-card');
const btnToggleUi = document.getElementById('btn-toggle-ui');
const uiEyeLabel = document.getElementById('ui-eye-label');
const btnSnow = document.getElementById('btn-snow');
const btnRotate = document.getElementById('btn-rotate');
const btnWish = document.getElementById('btn-wish');

const cardModal = document.getElementById('card-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const inputGreeting = document.getElementById('input-greeting');
const inputSender = document.getElementById('input-sender');
const btnApplyCard = document.getElementById('btn-apply-card');
const btnCopyLink = document.getElementById('btn-copy-link');
const copyFeedback = document.getElementById('copy-feedback');
const greetingPreview = document.getElementById('greeting-preview');
const gcfBox = document.getElementById('greeting-card-float');
const gcfBody = document.getElementById('gcf-body');
const gcfSender = document.getElementById('gcf-sender');
const btnHideGcf = document.getElementById('btn-hide-gcf');

function setTheme(themeKey) {
  if (!LIGHT_THEMES[themeKey]) return;
  state.theme = themeKey;
  document.querySelectorAll('#theme-chips .chip').forEach((el) => {
    el.classList.toggle('active', el.dataset.theme === themeKey);
  });
}

document.querySelectorAll('#theme-chips .chip').forEach((chip) => {
  chip.addEventListener('click', () => setTheme(chip.dataset.theme));
});

document.querySelectorAll('[data-camera]').forEach((chip) => {
  chip.addEventListener('click', () => {
    const preset = CAMERA_PRESETS[chip.dataset.camera];
    if (!preset) return;
    state.cameraTargetPos = preset.pos.clone();
    state.cameraTargetLook = preset.look.clone();
  });
});

btnSnow.addEventListener('click', () => {
  state.snowEnabled = !state.snowEnabled;
  snowPoints.visible = state.snowEnabled;
  btnSnow.classList.toggle('active', state.snowEnabled);
});

btnRotate.addEventListener('click', () => {
  state.autoRotate = !state.autoRotate;
  controls.autoRotate = state.autoRotate;
  btnRotate.classList.toggle('active', state.autoRotate);
});

btnWish.addEventListener('click', () => {
  triggerWishMagic(3.4);
});

btnMusic.addEventListener('click', () => {
  const playing = musicBox.toggle();
  state.musicPlaying = playing;
  btnMusic.classList.toggle('active', playing);
  musicLabel.textContent = playing ? '播放中' : '八音盒';
});

btnToggleUi.addEventListener('click', () => {
  state.immersive = !state.immersive;
  document.body.classList.toggle('immersive', state.immersive);
  btnToggleUi.classList.toggle('active', state.immersive);
  uiEyeLabel.textContent = state.immersive ? '显示面板' : '沉浸模式';
});

// Click tree with raycaster to spark wish magic
const raycaster = new THREE.Raycaster();
const pointerDownPos = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos.set(e.clientX, e.clientY);
  // Cancel smooth camera lerp if user starts dragging
  state.cameraTargetPos = null;
  state.cameraTargetLook = null;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return;
  const ndc = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(foliageMeshes, false);
  if (hits.length > 0) {
    triggerWishMagic(hits[0].point.y);
  }
});

// Greeting card modal logic
function applyGreeting(msg, sender) {
  const cleanMsg = (msg || '').trim();
  const cleanSender = (sender || '').trim();
  if (cleanMsg) {
    greetingPreview.textContent = cleanMsg;
    gcfBody.textContent = cleanMsg;
    gcfSender.textContent = cleanSender ? `—— ${cleanSender}` : '—— 圣诞快乐';
    gcfBox.hidden = false;
  }
}

btnCard.addEventListener('click', () => {
  copyFeedback.textContent = '';
  cardModal.classList.add('open');
  cardModal.setAttribute('aria-hidden', 'false');
});

function closeModal() {
  cardModal.classList.remove('open');
  cardModal.setAttribute('aria-hidden', 'true');
}

btnCloseModal.addEventListener('click', closeModal);
cardModal.addEventListener('click', (e) => {
  if (e.target === cardModal) closeModal();
});

btnApplyCard.addEventListener('click', () => {
  const msg = inputGreeting.value.trim() || '愿这棵圣诞树的每一束微光，都为你带来新年的惊喜与温暖。';
  const sender = inputSender.value.trim();
  applyGreeting(msg, sender);
  triggerWishMagic(4.2);
  closeModal();
});

btnCopyLink.addEventListener('click', async () => {
  const msg = inputGreeting.value.trim() || '愿这棵圣诞树的每一束微光，都为你带来新年的惊喜与温暖。';
  const sender = inputSender.value.trim();
  applyGreeting(msg, sender);

  const url = new URL(window.location.href);
  url.searchParams.set('msg', msg);
  if (sender) url.searchParams.set('from', sender);
  else url.searchParams.delete('from');
  url.searchParams.set('theme', state.theme);

  try {
    await navigator.clipboard.writeText(url.toString());
    copyFeedback.textContent = '已复制专属贺卡链接，快发给朋友吧！';
  } catch {
    window.history.replaceState(null, '', url.toString());
    copyFeedback.textContent = '链接已更新到地址栏，可直接复制分享！';
  }
});

btnHideGcf.addEventListener('click', () => {
  gcfBox.hidden = true;
});

// Load URL parameters if opened from a shared card link
(function hydrateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const msg = params.get('msg');
  const from = params.get('from');
  const theme = params.get('theme');
  if (theme && LIGHT_THEMES[theme]) setTheme(theme);
  if (msg) {
    inputGreeting.value = msg;
    if (from) inputSender.value = from;
    applyGreeting(msg, from);
  }
})();

// ==========================================
// 15. Animation Loop
// ==========================================
const clock = new THREE.Clock();
const tempColor = new THREE.Color();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  // Gentle wind sway on foliage tiers
  for (let i = 0; i < foliageMeshes.length; i++) {
    const m = foliageMeshes[i];
    m.rotation.z = Math.sin(t * 0.85 + m.userData.swayPhase) * 0.012;
  }

  // Decay wish boost
  state.wishBoost = Math.max(0, state.wishBoost - dt * 0.55);

  // Star rotation & glow pulse
  starGroup.rotation.y = t * 0.65;
  const starPulse = 1 + Math.sin(t * 2.6) * 0.08 + state.wishBoost * 0.25;
  starHaloSprite.scale.set(2.9 * starPulse, 2.9 * starPulse, 1);
  starCoreMat.emissiveIntensity = (state.theme === 'off' ? 0.65 : 2.35) + state.wishBoost * 1.8;
  starPointLight.intensity = (state.theme === 'off' ? 1.5 : 5.5) + state.wishBoost * 4.0;

  // Update fairy lights per bulb
  const palette = LIGHT_THEMES[state.theme];
  for (let i = 0; i < bulbCount; i++) {
    const meta = bulbMeta[i];
    const base = palette[meta.colorIndex % palette.length];
    let intensity = 1.0;

    if (state.theme === 'off') {
      intensity = 0.25;
    } else if (state.theme === 'warm') {
      intensity = 1.35 + Math.sin(t * meta.speed + meta.phase) * 0.75;
    } else if (state.theme === 'aurora') {
      const wave = Math.sin(t * 2.2 - meta.t * 10 + meta.phase * 0.2);
      intensity = 1.2 + wave * 0.9;
    } else if (state.theme === 'party') {
      const chase = Math.sin(t * 5.0 - meta.t * 18);
      intensity = chase > 0 ? 2.35 : 0.75;
    } else if (state.theme === 'breath') {
      intensity = 0.95 + (Math.sin(t * 1.3 + meta.t * 3.14) * 0.5 + 0.5) * 1.35;
    }

    intensity += state.wishBoost * 1.6;
    tempColor.copy(base).multiplyScalar(Math.max(0.15, intensity));
    bulbInstanced.setColorAt(i, tempColor);
  }
  if (bulbInstanced.instanceColor) bulbInstanced.instanceColor.needsUpdate = true;

  treeCoreLight.intensity = (state.theme === 'off' ? 1.2 : 6.2) + Math.sin(t * 2.0) * 0.5 + state.wishBoost * 4.5;
  if (state.theme === 'aurora') {
    treeCoreLight.color.set('#5de8d5');
  } else {
    treeCoreLight.color.set('#ffbb55');
  }

  // Snowfall update
  if (state.snowEnabled) {
    const pos = snowGeo.attributes.position;
    for (let i = 0; i < snowCount; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      y -= snowSpeeds[i] * dt;
      x += Math.sin(t * 0.7 + snowSeeds[i]) * 0.32 * dt;
      z += Math.cos(t * 0.55 + snowSeeds[i]) * 0.25 * dt;

      if (y < 0.05) {
        y = 16.5 + Math.random() * 2;
        x = (Math.random() - 0.5) * 34;
        z = (Math.random() - 0.5) * 34;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }

  // Rising golden helix dust
  const dPos = dustGeo.attributes.position;
  for (let i = 0; i < dustCount; i++) {
    dustHeights[i] += dt * (0.48 + state.wishBoost * 0.9);
    dustAngles[i] += dt * 0.65;
    if (dustHeights[i] > 8.1) {
      dustHeights[i] = 0.7;
    }
    const y = dustHeights[i];
    const r = treeRadiusAtY(y) + 0.45 + Math.sin(t * 1.5 + i) * 0.14;
    dPos.setXYZ(i, Math.cos(dustAngles[i]) * r, y, Math.sin(dustAngles[i]) * r);
  }
  dPos.needsUpdate = true;

  // Wish burst particles
  if (burstActive > 0) {
    burstActive = Math.max(0, burstActive - dt * 0.52);
    burstMat.opacity = burstActive;
    const bPos = burstGeo.attributes.position;
    for (let i = 0; i < burstCount; i++) {
      const x = bPos.getX(i) + burstVel[i].x * dt;
      const y = bPos.getY(i) + burstVel[i].y * dt;
      const z = bPos.getZ(i) + burstVel[i].z * dt;
      burstVel[i].multiplyScalar(0.985);
      bPos.setXYZ(i, x, y, z);
    }
    bPos.needsUpdate = true;
  }

  // Smooth camera preset transition
  if (state.cameraTargetPos && state.cameraTargetLook) {
    camera.position.lerp(state.cameraTargetPos, 0.06);
    controls.target.lerp(state.cameraTargetLook, 0.06);
    if (camera.position.distanceTo(state.cameraTargetPos) < 0.05) {
      state.cameraTargetPos = null;
      state.cameraTargetLook = null;
    }
  }

  controls.update();
  composer.render();
}

// Resize handling
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// Hide loader once scene is ready
const loaderEl = document.getElementById('loader');
setTheme('warm');
loaderEl.classList.add('hidden');
animate();
