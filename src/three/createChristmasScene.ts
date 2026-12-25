import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PaperTheme, WishNote } from '../types/wish';

export interface ChristmasSceneController {
  setWishes: (wishes: WishNote[]) => void;
  setActiveWishIndex: (index: number) => void;
  setScrollState: (progress: number, inTour: boolean, pastTour: boolean) => void;
  setManualOffset: (deltaRadians: number) => void;
  dispose: () => void;
}

interface ChristmasSceneOptions {
  container: HTMLElement;
  initialWishes: WishNote[];
  onSelectWish: (index: number) => void;
}

const NOTE_PALETTES: Record<
  PaperTheme,
  { bg: string; bgAlt: string; line: string; text: string; accent: string }
> = {
  cream: {
    bg: '#fdf9f3',
    bgAlt: '#f1e4d6',
    line: '#d1c2b2',
    text: '#162432',
    accent: '#b82c4b',
  },
  kraft: {
    bg: '#e2be89',
    bgAlt: '#cfa36c',
    line: '#ad804b',
    text: '#2c1d0e',
    accent: '#8c1833',
  },
  crimson: {
    bg: '#b82c4b',
    bgAlt: '#7d1931',
    line: '#d96c85',
    text: '#fff5f7',
    accent: '#f2c96d',
  },
  pine: {
    bg: '#1d7b9b',
    bgAlt: '#0e3d52',
    line: '#5eb0cb',
    text: '#f4fafe',
    accent: '#f2c96d',
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRadialGlowTexture(
  innerColor: string,
  midColor: string,
  outerColor: string,
  size = 128,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 1, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.4, midColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBarkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#472a16';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = (i * 19) % 256;
    const w = 2 + (i % 5);
    const shade = i % 2 === 0 ? 'rgba(30, 16, 7, 0.45)' : 'rgba(105, 68, 38, 0.25)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, 0, w, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVelvetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 130);
  grad.addColorStop(0, '#b82c4b');
  grad.addColorStop(0.65, '#891c36');
  grad.addColorStop(1, '#5e1123');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(29, 141, 177, 0.22)';
  ctx.lineWidth = 2;
  for (let a = 0; a < 16; a++) {
    const angle = (a / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(angle) * 128, 128 + Math.sin(angle) * 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowGroundTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, '#dce7f2');
  grad.addColorStop(0.5, '#b8cbe0');
  grad.addColorStop(0.85, '#3b566e');
  grad.addColorStop(1, '#0c1f2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random() * 1.8 + 0.5;
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.35 + 0.15})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNoteTexture(wish: WishNote, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 460;
  const ctx = c.getContext('2d')!;
  const pal = NOTE_PALETTES[wish.theme] ?? NOTE_PALETTES.cream;

  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, pal.bg);
  grad.addColorStop(1, pal.bgAlt);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // subtle lined paper
  ctx.strokeStyle = pal.line;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  for (let y = 108; y < 420; y += 46) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(356, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // gold tape strip at top
  ctx.fillStyle = 'rgba(245, 208, 122, 0.75)';
  ctx.fillRect(132, 8, 120, 30);

  // pin hole / tack
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(192, 40, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(188, 35, 4, 0, Math.PI * 2);
  ctx.fill();

  // subtle inner border
  ctx.strokeStyle = pal.line;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
  ctx.globalAlpha = 1;

  // author name
  ctx.fillStyle = pal.text;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  const safeAuthor = wish.author.slice(0, 18);
  ctx.fillText(safeAuthor, 192, 114);

  // message wrap
  ctx.font = '25px Georgia, serif';
  const words = wish.message.split(/\s+/);
  let line = '';
  let yPos = 176;
  const maxWidth = 310;
  for (let n = 0; n < words.length && yPos < 395; n++) {
    const testLine = `${line}${words[n]} `;
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), 192, yPos);
      line = `${words[n]} `;
      yPos += 44;
    } else {
      line = testLine;
    }
  }
  if (yPos < 405 && line.trim()) {
    ctx.fillText(line.trim(), 192, yPos);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPineLayer(
  radius: number,
  height: number,
  yPos: number,
  baseColorHex: number,
  seedOffset: number,
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(radius, height, 40, 7, false);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const baseColor = new THREE.Color(baseColorHex);
  const tipColor = new THREE.Color(0x276342);
  const snowColor = new THREE.Color(0xeef5fc);
  const tempColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const angle = Math.atan2(vz, vx);
    const dist = Math.sqrt(vx * vx + vz * vz);

    if (dist > 0.05) {
      const wave =
        Math.sin(angle * 9 + seedOffset) * 0.12 +
        Math.cos(angle * 15 - seedOffset) * 0.06;
      const factor = 1 + wave;
      pos.setX(i, vx * factor);
      pos.setZ(i, vz * factor);
      pos.setY(i, vy - Math.abs(wave) * 0.3);
    }

    tempColor.copy(baseColor).lerp(tipColor, Math.min(1, dist / radius));
    if (
      vy < -height * 0.18 &&
      dist > radius * 0.68 &&
      Math.sin(angle * 7 + seedOffset) > 0.38
    ) {
      tempColor.lerp(snowColor, 0.5);
    }
    colors.push(tempColor.r, tempColor.g, tempColor.b);
  }

  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  mesh.position.y = yPos;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createStarGroup(glowTex: THREE.CanvasTexture): THREE.Group {
  const starGroup = new THREE.Group();
  const shape = new THREE.Shape();
  const spikes = 5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 0.44 : 0.19;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 3,
  });
  extrudeGeo.center();

  const starMesh = new THREE.Mesh(
    extrudeGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffe082,
      emissive: 0xffb703,
      emissiveIntensity: 0.72,
      metalness: 0.9,
      roughness: 0.16,
    }),
  );
  starGroup.add(starMesh);

  // Decorative brass collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.24, 16),
    new THREE.MeshStandardMaterial({
      color: 0xdca43c,
      metalness: 0.88,
      roughness: 0.24,
    }),
  );
  collar.position.y = -0.32;
  starGroup.add(collar);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe094,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(2.4, 2.4, 1);
  starGroup.add(halo);

  starGroup.position.set(0, 5.44, 0);
  return starGroup;
}

function createGiftBox(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  boxColor: number,
  ribbonColor: number,
  rotY: number,
): THREE.Group {
  const gift = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.58,
    metalness: 0.06,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.24,
    metalness: 0.78,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  gift.add(body);

  const lidH = Math.max(0.07, h * 0.22);
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, lidH, d + 0.04),
    boxMat,
  );
  lid.position.y = h - lidH / 2 + 0.015;
  lid.castShadow = true;
  gift.add(lid);

  const rib1 = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.055, h + 0.03, Math.max(0.06, d * 0.16)),
    ribMat,
  );
  rib1.position.y = h / 2 + 0.01;
  gift.add(rib1);

  const rib2 = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.06, w * 0.16), h + 0.03, d + 0.055),
    ribMat,
  );
  rib2.position.y = h / 2 + 0.01;
  gift.add(rib2);

  // Two looped bow ears on top
  const loopGeo = new THREE.TorusGeometry(Math.min(w, d) * 0.14, 0.025, 10, 20);
  const loopL = new THREE.Mesh(loopGeo, ribMat);
  loopL.position.set(-0.07, h + 0.05, 0);
  loopL.rotation.set(0.35, 0, Math.PI / 5);
  gift.add(loopL);

  const loopR = new THREE.Mesh(loopGeo, ribMat);
  loopR.position.set(0.07, h + 0.05, 0);
  loopR.rotation.set(0.35, 0, -Math.PI / 5);
  gift.add(loopR);

  // Ground flush on skirt surface (-0.27)
  gift.position.set(x, -0.27, z);
  gift.rotation.y = rotY;
  return gift;
}

// Module-scoped scratch objects to prevent per-frame GC allocation
const _vec3Scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();
const _pos = new THREE.Vector3();

export function createChristmasScene(
  options: ChristmasSceneOptions,
): ChristmasSceneController {
  const { container, onSelectWish } = options;
  const isSoftwareGl = detectSoftwareWebGL();
  const prefersReducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const isInitialWide = width >= 900;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isInitialWide ? 2 : 1.5),
  );
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.setAttribute('aria-label', 'Sapin de Noël 3D interactif');
  container.appendChild(renderer.domElement);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x091b2b, 0.036);

  // Procedural studio environment for crisp metallic ornament & gold star reflections
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
  camera.position.set(
    0,
    isInitialWide ? 3.55 : 3.85,
    isInitialWide ? 12.6 : 14.6,
  );

  // Balanced warm / cool lighting rig
  const hemiLight = new THREE.HemisphereLight(0xaad4ff, 0x241810, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffdfb0, 1.35);
  keyLight.position.set(6, 9, 6);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -3;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x9bc8ff, 0.8);
  rimLight.position.set(-7, 7, -6);
  scene.add(rimLight);

  const starGlowLight = new THREE.PointLight(0xffdf85, 2.4, 11, 2);
  starGlowLight.position.set(0, 5.55, 0.25);
  scene.add(starGlowLight);

  const warmTreeFill = new THREE.PointLight(0xffbf66, 1.8, 12, 2);
  warmTreeFill.position.set(2.4, 2.6, 3.8);
  scene.add(warmTreeFill);

  // Ground clearing & horizon perimeter trees
  const groundTex = createSnowGroundTexture();
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(28, 64),
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  ground.receiveShadow = true;
  scene.add(ground);

  // Contact shadow grounding plane under tree
  const contactShadowTex = createRadialGlowTexture(
    'rgba(2, 8, 14, 0.65)',
    'rgba(2, 8, 14, 0.25)',
    'rgba(2, 8, 14, 0)',
    128,
  );
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 6.2),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -0.33;
  scene.add(contactShadow);

  // Distant winter pines silhouette around the clearing (natural outdoor perimeter)
  const bgPineGeo = new THREE.ConeGeometry(1.1, 4.2, 8);
  const bgPineMat = new THREE.MeshStandardMaterial({
    color: 0x0b241d,
    roughness: 0.95,
    metalness: 0,
  });
  const bgPines = new THREE.InstancedMesh(bgPineGeo, bgPineMat, 18);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.14;
    const dist = 12.5 + (i % 3) * 3.2;
    const scale = 0.8 + ((i * 37) % 10) * 0.08;
    _pos.set(Math.cos(a) * dist, -0.35 + 2.1 * scale, Math.sin(a) * dist);
    _quat.identity();
    _vec3Scale.set(scale, scale, scale);
    _mat4.compose(_pos, _quat, _vec3Scale);
    bgPines.setMatrixAt(i, _mat4);
  }
  bgPines.computeBoundingSphere();
  scene.add(bgPines);

  // Hero Tree Group
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  // Velvet skirt with brushed gold rim
  const velvetTex = createVelvetTexture();
  const skirtMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.38, 0.09, 56),
    new THREE.MeshStandardMaterial({
      map: velvetTex,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  skirtMesh.position.y = -0.305;
  skirtMesh.receiveShadow = true;
  treeGroup.add(skirtMesh);

  const skirtTrim = new THREE.Mesh(
    new THREE.TorusGeometry(2.26, 0.055, 16, 64),
    new THREE.MeshStandardMaterial({
      color: 0x2ca3c9,
      roughness: 0.28,
      metalness: 0.84,
    }),
  );
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = -0.26;
  treeGroup.add(skirtTrim);

  // Bark-textured trunk
  const barkTex = createBarkTexture();
  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 1.35, 18),
    new THREE.MeshStandardMaterial({
      map: barkTex,
      roughness: 0.96,
      metalness: 0.02,
    }),
  );
  trunkMesh.position.y = 0.3;
  trunkMesh.castShadow = true;
  treeGroup.add(trunkMesh);

  // 12 sculpted pine foliage tiers
  const tierCount = 12;
  for (let t = 0; t < tierCount; t++) {
    const ratio = t / (tierCount - 1);
    const radius = 2.12 * (1 - ratio * 0.82) + 0.16;
    const height = 1.28 - ratio * 0.48;
    const yPos = 0.82 + ratio * 3.92;
    const layer = createPineLayer(
      radius,
      height,
      yPos,
      t % 2 === 0 ? 0x0e3623 : 0x13422a,
      t * 1.37,
    );
    layer.rotation.y = t * 0.58;
    treeGroup.add(layer);
  }

  // Glowing golden star topper
  const glowTex = createRadialGlowTexture(
    'rgba(255, 245, 200, 1)',
    'rgba(255, 206, 110, 0.45)',
    'rgba(255, 180, 70, 0)',
    128,
  );
  const starTopper = createStarGroup(glowTex);
  treeGroup.add(starTopper);

  // Ornaments (InstancedMesh for crisp metallic reflections + low draw calls)
  const ornamentCount = 48;
  const ornamentGeo = new THREE.SphereGeometry(0.112, 24, 24);
  const ornamentMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.88,
    roughness: 0.16,
  });
  const ornaments = new THREE.InstancedMesh(ornamentGeo, ornamentMat, ornamentCount);
  const ornamentPalette = [0xb82c4b, 0x1d8db1, 0xf4e9dc, 0x153552, 0xe8b959];
  const ornamentCapGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.045, 10);
  const ornamentCapMat = new THREE.MeshStandardMaterial({
    color: 0xe7bd66,
    metalness: 0.92,
    roughness: 0.25,
  });
  const ornamentCaps = new THREE.InstancedMesh(
    ornamentCapGeo,
    ornamentCapMat,
    ornamentCount,
  );

  for (let i = 0; i < ornamentCount; i++) {
    const ratio = 0.08 + (i / ornamentCount) * 0.82;
    const y = 0.55 + ratio * 4.35;
    const maxR = (2.12 * (1 - ratio * 0.82) + 0.12) * 0.86;
    const angle = i * 2.39996;
    const scale = 0.88 + ((i * 17) % 10) * 0.025;

    _pos.set(Math.cos(angle) * maxR, y, Math.sin(angle) * maxR);
    _quat.identity();
    _vec3Scale.set(scale, scale, scale);
    _mat4.compose(_pos, _quat, _vec3Scale);
    ornaments.setMatrixAt(i, _mat4);
    _color.setHex(ornamentPalette[i % ornamentPalette.length]);
    ornaments.setColorAt(i, _color);

    _pos.y += 0.11 * scale;
    _mat4.compose(_pos, _quat, _vec3Scale);
    ornamentCaps.setMatrixAt(i, _mat4);
  }
  ornaments.castShadow = !isSoftwareGl;
  ornaments.computeBoundingSphere();
  ornamentCaps.computeBoundingSphere();
  treeGroup.add(ornaments, ornamentCaps);

  // Twinkling fairy lights (InstancedMesh)
  const bulbCount = 104;
  const bulbGeo = new THREE.SphereGeometry(0.044, 10, 10);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const fairyBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  const bulbPositions: THREE.Vector3[] = [];
  const bulbPhases: number[] = [];
  const bulbBaseScales: number[] = [];

  for (let i = 0; i < bulbCount; i++) {
    const t = i / bulbCount;
    const y = 0.45 + t * 4.62;
    const r = (2.14 * (1 - t * 0.84) + 0.14) * 0.93;
    const angle = t * Math.PI * 13;
    const p = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    bulbPositions.push(p);
    bulbPhases.push(i * 0.47);
    bulbBaseScales.push(0.8 + (i % 3) * 0.22);

    _quat.identity();
    _vec3Scale.setScalar(bulbBaseScales[i]);
    _mat4.compose(p, _quat, _vec3Scale);
    fairyBulbs.setMatrixAt(i, _mat4);
    _color.setHex(i % 4 === 0 ? 0xffae73 : i % 2 === 0 ? 0xffe4a0 : 0xfff3cf);
    fairyBulbs.setColorAt(i, _color);
  }
  fairyBulbs.frustumCulled = false;
  treeGroup.add(fairyBulbs);

  // Detailed Gift Boxes nestled flush around the velvet skirt
  treeGroup.add(
    createGiftBox(1.26, 0.94, 0.58, 0.44, 0.52, 0xb82c4b, 0xf4e9dc, 0.42),
    createGiftBox(-1.35, 0.72, 0.66, 0.36, 0.48, 0x1d8db1, 0xf4e9dc, -0.35),
    createGiftBox(0.32, 1.54, 0.46, 0.38, 0.46, 0x0e2438, 0xd94667, 0.8),
    createGiftBox(-0.62, -1.36, 0.54, 0.48, 0.54, 0xf4e9dc, 0x1d8db1, 0.2),
    createGiftBox(1.08, -1.12, 0.48, 0.34, 0.48, 0x16405e, 0xe8b959, -0.5),
    createGiftBox(-1.25, -0.52, 0.42, 0.46, 0.42, 0x99203d, 0x2ca3c9, 0.18),
  );

  // 3D Hanging Wish Notes Group
  const notesGroup = new THREE.Group();
  treeGroup.add(notesGroup);

  const noteBoxGeo = new THREE.BoxGeometry(0.36, 0.43, 0.016);
  const stringGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.2, 6);
  const stringMat = new THREE.MeshStandardMaterial({
    color: 0xf5d07a,
    metalness: 0.75,
    roughness: 0.28,
  });
  const noteEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xded3be,
    roughness: 0.85,
  });

  let noteMeshes: THREE.Mesh[] = [];
  let noteTextures: THREE.CanvasTexture[] = [];
  let noteMaterials: THREE.Material[] = [];

  function clearNotes() {
    while (notesGroup.children.length > 0) {
      notesGroup.remove(notesGroup.children[0]);
    }
    noteTextures.forEach((tex) => tex.dispose());
    noteMaterials.forEach((mat) => mat.dispose());
    noteMeshes = [];
    noteTextures = [];
    noteMaterials = [];
  }

  function rebuildNotes(list: WishNote[]) {
    clearNotes();
    const count = Math.max(1, list.length);
    list.forEach((wish, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      const heightRatio = 0.2 + ((idx % 4) / 4) * 0.56;
      const y = 0.96 + heightRatio * 3.42;
      const radius = (2.12 * (1 - heightRatio * 0.8) + 0.16) * 0.99;

      const holder = new THREE.Group();
      holder.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
      holder.rotation.y = angle;

      const cord = new THREE.Mesh(stringGeo, stringMat);
      cord.position.set(0, 0.23, 0.02);
      holder.add(cord);

      const frontTex = createNoteTexture(wish, maxAnisotropy);
      const faceMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.74,
        metalness: 0.02,
      });
      noteTextures.push(frontTex);
      noteMaterials.push(faceMat);

      const noteMesh = new THREE.Mesh(noteBoxGeo, [
        noteEdgeMat,
        noteEdgeMat,
        noteEdgeMat,
        noteEdgeMat,
        faceMat,
        faceMat,
      ]);
      noteMesh.position.set(0, -0.02, 0.06);
      noteMesh.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.08;
      noteMesh.rotation.x = -0.14;
      noteMesh.castShadow = !isSoftwareGl;
      noteMesh.userData = { wishIndex: idx };

      holder.add(noteMesh);
      notesGroup.add(holder);
      noteMeshes.push(noteMesh);
    });
  }

  rebuildNotes(options.initialWishes);

  // Falling snow particles
  const snowTex = createRadialGlowTexture(
    'rgba(255, 255, 255, 0.95)',
    'rgba(225, 240, 255, 0.6)',
    'rgba(255, 255, 255, 0)',
    64,
  );
  const snowCount = 720;
  const snowGeo = new THREE.BufferGeometry();
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 28;
    snowPositions[i * 3 + 1] = Math.random() * 14 - 0.5;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 22;
    snowSpeeds[i] = 0.55 + Math.random() * 1.1;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.2,
    map: snowTex,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const snowParticles = new THREE.Points(snowGeo, snowMat);
  scene.add(snowParticles);

  // State controlled by React overlays & scroll
  let activeWishIndex = 0;
  let scrollProgress = 0;
  let inTourZone = false;
  let pastTourZone = false;
  let manualRotationOffset = 0;
  let currentTreeRotation = 0;

  let targetCamZ = isInitialWide ? 12.6 : 14.6;
  let targetCamY = isInitialWide ? 3.55 : 3.85;
  let currentLookX = 0;
  let currentLookY = isInitialWide ? 4.6 : 4.9;

  // Pointer drag-to-spin & click-to-select notes
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let isDragging = false;
  let dragMoved = false;
  let lastPointerX = 0;

  const onPointerDown = (e: PointerEvent) => {
    isDragging = true;
    dragMoved = false;
    lastPointerX = e.clientX;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    if (Math.abs(dx) > 3) dragMoved = true;
    manualRotationOffset += dx * 0.008;
    lastPointerX = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (isDragging && !dragMoved) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(noteMeshes, false);
      if (hits.length > 0 && typeof hits[0].object.userData.wishIndex === 'number') {
        onSelectWish(hits[0].object.userData.wishIndex);
      }
    }
    isDragging = false;
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  // WebGL context loss safety
  let contextLost = false;
  let frameId = 0;
  let disposed = false;

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  };
  const onContextRestored = () => {
    if (disposed) return;
    contextLost = false;
    clock.getDelta();
    tick();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  // Resize handler (ignores small mobile address-bar jitter and soft-keyboard resizes while typing)
  let lastResizeW = width;
  let lastResizeH = height;
  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const activeTag = document.activeElement?.tagName;
    const isTyping =
      activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
    if (isTyping && Math.abs(w - lastResizeW) < 2) {
      return;
    }
    if (Math.abs(w - lastResizeW) < 2 && Math.abs(h - lastResizeH) < 90) {
      return;
    }
    lastResizeW = w;
    lastResizeH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Animation loop with software WebGL pacing
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || contextLost) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  }

  function tick() {
    if (disposed || contextLost) return;
    const delta = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();

    const idleSwing =
      inTourZone || prefersReducedMotion ? 0 : Math.sin(t * 0.35) * 0.09;
    const targetRot = -scrollProgress * Math.PI * 2 + manualRotationOffset + idleSwing;
    currentTreeRotation = THREE.MathUtils.damp(
      currentTreeRotation,
      targetRot,
      6.5,
      delta,
    );
    treeGroup.rotation.y = currentTreeRotation;

    const isWide = window.innerWidth >= 900;
    let targetCamX = 0;
    let targetLookX = 0;
    let targetLookY = 2.38;

    if (pastTourZone) {
      targetCamZ = 10.1;
      targetCamY = 2.95;
      targetCamX = 0;
      targetLookX = 0;
      targetLookY = 2.35;
    } else if (inTourZone) {
      targetCamZ = isWide ? 7.6 : 9.6;
      targetCamY = isWide ? 2.45 : 2.1;
      targetCamX = isWide ? 1.25 : 0;
      targetLookX = isWide ? 0.65 : 0;
      targetLookY = isWide ? 2.38 : 1.75;
    } else {
      // Hero framing: center horizontally and shift the tree cleanly down below
      // the centered Joyeux noël lockup and its subtitle.
      targetCamZ = isWide ? 12.6 : 14.6;
      targetCamY = isWide ? 3.55 : 3.85;
      targetCamX = 0;
      targetLookX = 0;
      targetLookY = isWide ? 4.6 : 4.9;
    }

    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 5, delta);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 5, delta);
    currentLookX = THREE.MathUtils.damp(currentLookX, targetLookX, 5, delta);
    currentLookY = THREE.MathUtils.damp(currentLookY, targetLookY, 5, delta);
    camera.lookAt(currentLookX, currentLookY, 0);

    // Subtle festive animations
    if (!prefersReducedMotion) {
      starTopper.rotation.y = t * 0.65;
      starGlowLight.intensity = 2.2 + Math.sin(t * 3.0) * 0.35;

      for (let i = 0; i < bulbCount; i++) {
        const s = Math.max(
          0.45,
          bulbBaseScales[i] + Math.sin(t * 4.2 + bulbPhases[i]) * 0.24,
        );
        _quat.identity();
        _vec3Scale.setScalar(s);
        _mat4.compose(bulbPositions[i], _quat, _vec3Scale);
        fairyBulbs.setMatrixAt(i, _mat4);
      }
      fairyBulbs.instanceMatrix.needsUpdate = true;

      const posArr = snowGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < snowCount; i++) {
        posArr[i * 3 + 1] -= snowSpeeds[i] * delta;
        posArr[i * 3] += Math.sin(t * 0.9 + i) * 0.16 * delta;
        if (posArr[i * 3 + 1] < -0.5) {
          posArr[i * 3 + 1] = 12.8;
          posArr[i * 3] = (Math.random() - 0.5) * 28;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;
    }

    // Highlight active note gently
    for (let i = 0; i < noteMeshes.length; i++) {
      const targetS = i === activeWishIndex && inTourZone ? 1.3 : 1.0;
      _vec3Scale.setScalar(targetS);
      noteMeshes[i].scale.lerp(_vec3Scale, 1 - Math.exp(-9 * delta));
    }

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    setWishes(wishes: WishNote[]) {
      rebuildNotes(wishes);
    },
    setActiveWishIndex(index: number) {
      activeWishIndex = index;
    },
    setScrollState(progress: number, inTour: boolean, pastTour: boolean) {
      scrollProgress = progress;
      inTourZone = inTour;
      pastTourZone = pastTour;
    },
    setManualOffset(deltaRadians: number) {
      manualRotationOffset += deltaRadians;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      clearNotes();
      envTex.dispose();
      groundTex.dispose();
      contactShadowTex.dispose();
      velvetTex.dispose();
      barkTex.dispose();
      glowTex.dispose();
      snowTex.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      noteBoxGeo.dispose();
      stringGeo.dispose();
      stringMat.dispose();
      noteEdgeMat.dispose();
      ornamentGeo.dispose();
      ornamentMat.dispose();
      ornamentCapGeo.dispose();
      ornamentCapMat.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
      bgPineGeo.dispose();
      bgPineMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
