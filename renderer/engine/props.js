// Prop library. Each prop type builds geometry and exposes apply(state).
import * as THREE from 'three';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });

function lantern(def) {
  const g = new THREE.Group();
  const iron = std('#26221f', { metalness: 0.4, roughness: 0.5 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), std('#4a3424'));
  post.position.y = 0.65; post.castShadow = true; g.add(post);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), iron); base.position.y = 1.33; g.add(base);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), iron); cap.position.y = 1.78; g.add(cap);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), iron); top.position.y = 1.86; g.add(top);
  for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), iron);
    bar.position.set(x, 1.55, z); g.add(bar);
  }
  const glowMat = new THREE.MeshStandardMaterial({ color: '#ffcf7a', emissive: '#ffad42', emissiveIntensity: 3 });
  const flame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), glowMat);
  flame.position.y = 1.55; g.add(flame);
  const light = new THREE.PointLight('#ffae55', 9, 0, 2);
  light.position.y = 1.55; light.castShadow = true;
  light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.002; light.shadow.radius = 4;
  g.add(light);
  const baseIntensity = light.intensity;
  return {
    object: g,
    apply(s) {
      light.intensity = baseIntensity * s.light;
      glowMat.emissiveIntensity = 3 * s.light;
      flame.visible = s.light > 0.01;
    },
  };
}

function glowingEyes() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b2f').multiplyScalar(4), fog: false, transparent: true });
  for (const x of [-0.17, 0.17]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.02), m);
    e.position.x = x; g.add(e);
  }
  return {
    object: g,
    apply(s) { m.opacity = s.visible; g.visible = s.visible > 0.001; },
  };
}

function canvasMaterial(draw, color = '#fff8e9') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); draw(x, c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 1, side: THREE.DoubleSide });
}

function openBook() {
  const g = new THREE.Group();
  const cover = std('#587e9c'), pages = std('#f5e8cc');
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.72), cover); base.position.y = 0.07; g.add(base);
  for (const side of [-1, 1]) {
    const page = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.025, 0.65), pages);
    page.position.set(side * 0.24, 0.12, 0); page.rotation.z = side * -0.025; g.add(page);
    for (let i = 0; i < 5; i++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.006, 0.008), std('#c8bda7'));
      line.position.set(side * 0.24, 0.14, -0.2 + i * 0.075); g.add(line);
    }
  }
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.025, 0.38), std('#65875c'));
  stem.position.set(0.1, 0.18, 0.01); stem.rotation.y = -0.4; g.add(stem);
  const petal = std('#fffdf5'), center = std('#f5c64e');
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.14), petal);
    p.position.set(-0.03 + Math.cos(a) * 0.09, 0.19, Math.sin(a) * 0.09); p.rotation.y = -a; g.add(p);
  }
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.09), center); c.position.set(-0.03, 0.205, 0); g.add(c);
  return { object: g, apply(s) { g.visible = s.visible > 0.001; } };
}

function note() {
  const g = new THREE.Group();
  const paper = canvasMaterial((x) => {
    x.fillStyle = '#59424a'; x.textAlign = 'center'; x.font = 'bold 70px Georgia';
    x.fillText('THINGS I’LL REMEMBER', 512, 130); x.font = '60px Georgia';
    x.fillText('People who say “calm down.”', 512, 245);
    x.fillText('People who bend book pages.', 512, 335);
    x.fillText('People who take the last cookie.', 512, 425);
    x.fillText('…and say “you weren’t eating it.”', 512, 515);
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.92), paper);
  sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.035; g.add(sheet);
  const curl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.94), std('#f5e7c8'));
  curl.position.set(-0.83, 0.065, 0); g.add(curl);
  return { object: g, apply(s) { g.visible = s.visible > 0.001; const w = 0.08 + 1.55 * s.unroll; sheet.scale.x = w; curl.position.x = -w * 0.49; } };
}

export const PROP_TYPES = { lantern, glowing_eyes: glowingEyes, open_book: openBook, note };

export function buildProp(def) {
  const factory = PROP_TYPES[def.type];
  if (!factory) throw new Error(`Unknown prop type: ${def.type}`);
  const p = factory(def);
  p.object.position.set(...def.position);
  p.origin = p.object.position.clone();
  if (def.rotationY) p.object.rotation.y = def.rotationY;
  return p;
}
