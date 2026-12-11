// Reusable block-style set pieces. Each returns a Group in local space (front faces +z).
// Pieces never read the clock; animated parts are exposed via group.userData for the location.
import * as THREE from 'three';
import { std } from './materials.js';
import { block, box } from './parts.js';

const darken = (hex, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#0b0907'), k).getHexString();
export const WOOD = '#5a3d25', WOOD_DARK = '#3b2818', TILE = '#8a3b24', STONE = '#7d7466', SANDSTONE = '#b9a27e';
const WALLS = ['#b98b5a', '#c49a6c', '#a5583a', '#d4c7ad', '#9c7a52'];

// Fire materials are shared so a location can flicker every burning window at once.
export const FIRE = {
  window: new THREE.MeshStandardMaterial({ color: '#3a1004', emissive: '#ff6a1a', emissiveIntensity: 2.2 }),
  ember: new THREE.MeshStandardMaterial({ color: '#2a0a02', emissive: '#ff4a10', emissiveIntensity: 1.6 }),
  smoulder: new THREE.MeshStandardMaterial({ color: '#1a0702', emissive: '#c2300c', emissiveIntensity: 0.7 }),
  flame: new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff8a2a', emissiveIntensity: 3 }),
  holy: new THREE.MeshStandardMaterial({ color: '#4a3408', emissive: '#ffb52e', emissiveIntensity: 1.4 }),
};

function gable(w, rh, depth, mat) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rh); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}

/** Village house. state: 'intact' | 'burning' | 'ruined'. */
export function house(rand, { state = 'intact', w = 4 + rand() * 2, d = 4 + rand() * 1.5, h = 2.6 + rand() * 0.8 } = {}) {
  const g = new THREE.Group();
  let wallC = WALLS[Math.floor(rand() * WALLS.length)];
  if (state === 'ruined') wallC = darken(wallC, 0.62);
  if (state === 'burning') wallC = darken(wallC, 0.2);
  const wall = std(wallC, { roughness: 0.95 }), wood = std(state === 'ruined' ? '#1e150e' : WOOD), dark = std('#120d0a', { roughness: 1 });
  const plinth = box(w + 0.3, 0.3, d + 0.3, std('#5e564b')); plinth.position.y = 0.15; g.add(plinth);
  const T = 0.25;
  const roofless = state !== 'intact' && (state === 'ruined' || rand() < 0.5);
  // Four walls (so a missing roof reveals an interior). Ruined walls are broken at the top.
  const wallH = (k) => (state === 'ruined' ? h * (0.45 + rand() * 0.5) : h) * (k ?? 1);
  const walls = [
    [0, d / 2 - T / 2, w, T], [0, -d / 2 + T / 2, w, T], [-w / 2 + T / 2, 0, T, d], [w / 2 - T / 2, 0, T, d],
  ];
  for (const [x, z, ww, dd] of walls) {
    const hh = wallH();
    const m = box(ww, hh, dd, wall); m.position.set(x, 0.3 + hh / 2, z); g.add(m);
    if (state === 'ruined') for (let i = 0; i < 3; i++) {
      const b = box(0.4 + rand() * 0.4, 0.2 + rand() * 0.3, Math.min(dd, ww) + 0.02, wall);
      b.position.set(x + (ww > dd ? (rand() - 0.5) * ww * 0.8 : 0), 0.3 + hh + 0.1, z + (dd > ww ? (rand() - 0.5) * dd * 0.8 : 0)); g.add(b);
    }
  }
  const floor = box(w - 2 * T, 0.05, d - 2 * T, state === 'burning' ? FIRE.ember : state === 'ruined' ? std('#17120e', { roughness: 1 }) : dark);
  floor.position.y = 0.33; g.add(floor);
  if (state === 'ruined') for (let i = 0; i < 4; i++) {
    // Dark ash floor with a few scattered embers.
    const e = box(0.25 + rand() * 0.45, 0.06, 0.25 + rand() * 0.45, FIRE.smoulder);
    e.position.set((rand() - 0.5) * (w - 1), 0.36, (rand() - 0.5) * (d - 1)); e.rotation.y = rand() * 3; g.add(e);
  }

  // Door + frame, windows.
  const door = box(0.95, 1.85, 0.06, dark); door.position.set(0, 0.3 + 0.93, d / 2 + 0.02); g.add(door);
  for (const x of [-0.53, 0.53]) { const p = box(0.12, 2.0, 0.12, wood); p.position.set(x, 1.3, d / 2 + 0.05); g.add(p); }
  const lintel = box(1.3, 0.16, 0.14, wood); lintel.position.set(0, 2.32, d / 2 + 0.05); g.add(lintel);
  const winMat = state === 'burning' ? FIRE.window : dark;
  for (const x of [-w / 2 + 0.9, w / 2 - 0.9]) {
    if (w < 4.2 && x > 0) continue;
    const win = box(0.55, 0.55, 0.06, winMat); win.position.set(x, 1.75, d / 2 + 0.02); g.add(win);
    const sill = box(0.75, 0.08, 0.12, wood); sill.position.set(x, 1.44, d / 2 + 0.06); g.add(sill);
  }

  // Roof: flat with parapet, or terracotta gable.
  const tiled = rand() < 0.55;
  if (!roofless) {
    if (tiled) {
      const rh = 1.1, ang = Math.atan2(rh, d / 2), slabLen = Math.hypot(d / 2, rh) + 0.3;
      for (const s of [1, -1]) {
        const slab = box(w + 0.5, 0.14, slabLen, std(TILE)); slab.position.set(0, 0.3 + h + rh / 2, s * d / 4); slab.rotation.x = s * ang; g.add(slab);
      }
      for (const x of [w / 2, -w / 2 - 0.25]) { const gb = gable(d, rh, 0.25, wall); gb.rotation.y = Math.PI / 2; gb.position.set(x, 0.3 + h, d / 2); g.add(gb); }
    } else {
      const slab = box(w + 0.2, 0.2, d + 0.2, std(darken(wallC, 0.12))); slab.position.y = 0.3 + h + 0.1; g.add(slab);
      for (const [x, z, ww, dd] of [[0, d / 2, w + 0.2, 0.2], [0, -d / 2, w + 0.2, 0.2], [-w / 2, 0, 0.2, d], [w / 2, 0, 0.2, d]]) {
        const p = box(ww, 0.3, dd, wall); p.position.set(x, 0.3 + h + 0.35, z); g.add(p);
      }
    }
  } else if (state === 'burning') {
    // Collapsed roof slab hanging into the room, with embers along the wall tops.
    const fallen = box(w * 0.8, 0.14, d * 0.6, std('#2a1610')); fallen.position.set(0, 0.3 + h * 0.55, -d * 0.1); fallen.rotation.set(0.6, 0, 0.15); g.add(fallen);
    for (let i = 0; i < 6; i++) { const e = box(0.3 + rand() * 0.5, 0.1, 0.3, FIRE.ember); e.position.set((rand() - 0.5) * w, 0.3 + h + 0.05, (rand() < 0.5 ? 1 : -1) * (d / 2 - 0.12)); g.add(e); }
  }

  // Veranda.
  if (rand() < 0.5 && state !== 'ruined') {
    for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) { const p = box(0.16, 2.3, 0.16, wood); p.position.set(x, 1.45, d / 2 + 1.1); g.add(p); }
    const aw = box(w + 0.2, 0.1, 1.4, std(tiled ? TILE : WOOD)); aw.position.set(0, 2.62, d / 2 + 0.7); aw.rotation.x = 0.12; g.add(aw);
  }
  if (state !== 'intact') for (let i = 0; i < 4; i++) { const s = box(0.5 + rand(), 0.6 + rand(), 0.02, dark); s.position.set((rand() - 0.5) * w * 0.8, 1 + rand() * h * 0.6, d / 2 + 0.015); g.add(s); }
  g.userData = { w, d, h, roofless, firePoint: new THREE.Vector3(0, 0.3 + h * 0.7, 0) };
  return g;
}

/** Two-wheeled wooden cart. prisoner: adds a cage and hanging chains. */
export function cart(rand, { prisoner = false, charred = false } = {}) {
  const g = new THREE.Group();
  const wood = std(charred ? '#2a1d14' : WOOD), iron = std('#3c3f48', { metalness: 0.6, roughness: 0.45 });
  const bed = box(1.9, 0.14, 3.0, wood); bed.position.y = 0.85; g.add(bed);
  for (const x of [-0.95, 0.95]) { const side = box(0.08, 0.4, 3.0, wood); side.position.set(x, 1.1, 0); g.add(side); }
  for (const x of [-1.08, 1.08]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 10), std(WOOD_DARK)); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.62, 0.2); wheel.castShadow = true; g.add(wheel);
    const hub = box(0.16, 0.2, 0.2, iron); hub.position.set(x * 1.06, 0.62, 0.2); g.add(hub);
  }
  for (const x of [-0.35, 0.35]) { const shaft = box(0.1, 0.1, 2.2, wood); shaft.position.set(x, 0.75, 2.5); shaft.rotation.x = 0.25; g.add(shaft); }
  if (prisoner) {
    for (let i = 0; i <= 6; i++) for (const x of [-0.92, 0.92]) { const bar = box(0.06, 1.5, 0.06, iron); bar.position.set(x, 1.65, -1.45 + i * 0.48); g.add(bar); }
    for (let i = 0; i <= 3; i++) for (const z of [-1.45, 1.45]) { const bar = box(0.06, 1.5, 0.06, iron); bar.position.set(-0.92 + i * 0.61, 1.65, z); g.add(bar); }
    const top = box(1.9, 0.08, 3.0, iron); top.position.y = 2.4; g.add(top);
    const geo = new THREE.TorusGeometry(0.06, 0.018, 6, 10);
    for (let c = 0; c < 2; c++) for (let i = 0; i < 7; i++) {
      const l = new THREE.Mesh(geo, iron); l.position.set(-0.95 + c * 1.9, 2.3 - i * 0.11, 1.3 - c * 1.8); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.castShadow = true; g.add(l);
    }
  }
  return g;
}

/** Broken dry-stone wall `len` long (along x), up to `h` high. */
export function stoneWall(rand, { len = 5, h = 1.6, broken = true } = {}) {
  const g = new THREE.Group();
  const mats = ['#7d7466', '#6f675a', '#8a8172'].map((c) => std(c, { roughness: 1 }));
  for (let x = -len / 2; x < len / 2 - 0.1;) {
    const bw = 0.5 + rand() * 0.5;
    const colH = broken ? h * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.9 + rand()))) : h;
    for (let y = 0; y < colH; y += 0.32) {
      const b = block(Math.min(bw, len / 2 - x), 0.3, 0.55 + rand() * 0.1, mats[Math.floor(rand() * 3)], 0.04);
      b.position.set(x + bw / 2, y + 0.15, (rand() - 0.5) * 0.06); g.add(b);
    }
    x += bw + 0.02;
  }
  for (let i = 0; i < 5; i++) { const r = block(0.3 + rand() * 0.3, 0.2, 0.3, mats[0], 0.04); r.position.set((rand() - 0.5) * len, 0.1, 0.6 + rand() * 0.5); r.rotation.y = rand() * 3; g.add(r); }
  return g;
}

export function well(rand) {
  const g = new THREE.Group();
  const stone = std(STONE, { roughness: 1 }), wood = std(WOOD);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const b = block(0.75, 0.8, 0.35, stone, 0.05); b.position.set(Math.cos(a) * 0.9, 0.4, Math.sin(a) * 0.9); b.rotation.y = -a + Math.PI / 2; g.add(b); }
  const water = box(1.5, 0.05, 1.5, std('#0b1418', { roughness: 0.2 })); water.position.y = 0.5; g.add(water);
  for (const x of [-1.05, 1.05]) { const p = box(0.15, 2.1, 0.15, wood); p.position.set(x, 1.05, 0); g.add(p); }
  const beam = box(2.4, 0.15, 0.15, wood); beam.position.y = 2.1; g.add(beam);
  const bucket = box(0.3, 0.3, 0.3, std(WOOD_DARK)); bucket.position.set(0.2, 1.35, 0); g.add(bucket);
  return g;
}

export function crate(rand) { const s = 0.6 + rand() * 0.35; const c = block(s, s, s, std(rand() < 0.5 ? WOOD : '#6b4a2c'), 0.03); c.position.y = s / 2; const g = new THREE.Group(); g.add(c); return g; }
export function hay(rand) { const g = new THREE.Group(); const h = block(1.2, 0.7, 0.8, std('#b89a4a', { roughness: 1 }), 0.12); h.position.y = 0.35; h.rotation.y = rand() * 3; g.add(h); return g; }
export function pots(rand) {
  const g = new THREE.Group(); const mat = std('#9a4a2a', { roughness: 0.9 });
  for (let i = 0; i < 3; i++) { const r = 0.18 + rand() * 0.1; const p = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.8, r * 2, 8), mat); p.position.set(i * 0.45 - 0.45, r, rand() * 0.3); p.castShadow = true; g.add(p); }
  return g;
}

/** Tall banner pole. Corruption banners are black with a red slash. */
export function banner(rand, { cloth = '#111114', mark = '#7a0d08' } = {}) {
  const g = new THREE.Group();
  const pole = box(0.12, 5, 0.12, std('#1a1a1c', { metalness: 0.5 })); pole.position.y = 2.5; g.add(pole);
  const bar = box(1.3, 0.08, 0.08, std('#1a1a1c')); bar.position.set(0.6, 4.8, 0); g.add(bar);
  const c = box(1.2, 2.4, 0.04, std(cloth, { roughness: 1 })); c.position.set(0.62, 3.55, 0); c.rotation.y = (rand() - 0.5) * 0.3; g.add(c);
  const m = box(0.2, 1.6, 0.05, std(mark)); m.position.set(0.62, 3.6, 0.01); m.rotation.z = 0.35; c.parent.add(m);
  return g;
}

/** Brazier on a post. lit: adds an emissive flame (light is added by the location). */
export function torchPost(rand, { lit = true, holy = false } = {}) {
  const g = new THREE.Group();
  const post = box(0.3, 1.6, 0.3, std(holy ? SANDSTONE : '#4a4038')); post.position.y = 0.8; g.add(post);
  const bowl = box(0.55, 0.22, 0.55, std('#5a4630', { metalness: 0.4 })); bowl.position.y = 1.71; g.add(bowl);
  if (lit) { const f = box(0.3, 0.32, 0.3, holy ? FIRE.holy : FIRE.flame); f.position.y = 1.95; g.add(f); }
  g.userData.lightPoint = new THREE.Vector3(0, 2.1, 0);
  return g;
}

/** Bronze temple bell hanging in a stone arch. userData.pivot swings around x. */
export function bellArch() {
  const g = new THREE.Group();
  const stone = std(SANDSTONE, { roughness: 0.95 }), bronze = std('#8c6a2f', { metalness: 0.75, roughness: 0.35 });
  for (const x of [-1.3, 1.3]) {
    const p = block(0.6, 4.2, 0.6, stone, 0.05); p.position.set(x, 2.1, 0); g.add(p);
    const cap = block(0.8, 0.25, 0.8, stone, 0.04); cap.position.set(x, 4.3, 0); g.add(cap);
  }
  const beam = block(3.4, 0.5, 0.7, stone, 0.05); beam.position.y = 4.65; g.add(beam);
  const crown = block(1.2, 0.35, 0.5, stone, 0.05); crown.position.y = 5.05; g.add(crown);
  const pivot = new THREE.Group(); pivot.position.y = 4.4; g.add(pivot);
  pivot.userData.dynamic = true;
  const rod = box(0.1, 0.5, 0.1, bronze); rod.position.y = -0.25; pivot.add(rod);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.82, 1.3, 12, 1, true), bronze);
  bell.material = std('#8c6a2f', { metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide });
  bell.position.y = -1.15; bell.castShadow = true; pivot.add(bell);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.42, 0.22, 12), bronze); top.position.y = -0.42; pivot.add(top);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 6, 16), bronze); lip.rotation.x = Math.PI / 2; lip.position.y = -1.8; pivot.add(lip);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), std('#3a2a14', { metalness: 0.6 })); clapper.position.y = -1.6; pivot.add(clapper);
  g.userData.pivot = pivot;
  return g;
}

/** Sandstone temple: plinth with front steps, pillared porch, sanctum and stepped tower. */
export function temple(rand) {
  const g = new THREE.Group();
  const ss = std(SANDSTONE, { roughness: 0.95 }), ssDark = std('#9c8665', { roughness: 0.95 }), ssLight = std('#cbb78f', { roughness: 0.95 });
  const dark = std('#0c0907', { roughness: 1 }), gold = std('#c9952e', { metalness: 0.8, roughness: 0.3 });
  const PW = 14, PD = 12, PH = 1.6; // plinth width (x), depth (z), height
  const plinth = block(PW, PH, PD, ss, 0.05); plinth.position.y = PH / 2; g.add(plinth);
  const band = box(PW + 0.15, 0.18, PD + 0.15, ssDark); band.position.y = PH - 0.1; g.add(band);
  // Steps on the front (+z) face.
  const steps = 8, stepH = PH / steps, stepD = 0.45;
  for (let i = 0; i < steps; i++) {
    const s = box(6, stepH * (i + 1), stepD, i % 2 ? ss : ssLight);
    s.position.set(0, stepH * (i + 1) / 2, PD / 2 + (steps - i) * stepD - stepD / 2); g.add(s);
  }
  for (const x of [-3.25, 3.25]) { const rail = block(0.5, PH + 0.5, steps * stepD, ssDark, 0.04); rail.position.set(x, (PH + 0.5) / 2, PD / 2 + steps * stepD / 2); g.add(rail); }

  // Sanctum (back half) with a dark doorway, holy glow and a golden wheel.
  const SW = 7, SD = 6.5, SH = 4.6, sz = -PD / 2 + SD / 2 + 0.6;
  const sanctum = block(SW, SH, SD, ss, 0.05); sanctum.position.set(0, PH + SH / 2, sz); g.add(sanctum);
  const doorZ = sz + SD / 2 + 0.01;
  const door = box(1.5, 2.7, 0.08, dark); door.position.set(0, PH + 1.35, doorZ); g.add(door);
  const inner = box(1.2, 2.3, 0.02, FIRE.holy); inner.position.set(0, PH + 1.2, doorZ - 0.02); g.add(inner);
  for (const x of [-0.95, 0.95]) { const j = block(0.35, 3.1, 0.3, ssLight, 0.03); j.position.set(x, PH + 1.55, doorZ + 0.1); g.add(j); }
  const lintel = block(2.3, 0.35, 0.35, ssLight, 0.03); lintel.position.set(0, PH + 3.15, doorZ + 0.1); g.add(lintel);
  const wheel = new THREE.Group(); wheel.position.set(0, PH + 3.85, doorZ + 0.12); g.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 16), gold); wheel.add(rim);
  for (let i = 0; i < 8; i++) { const sp = box(0.05, 0.8, 0.04, gold); sp.rotation.z = (i / 8) * Math.PI; wheel.add(sp); }
  // Porch: four pillars and a flat roof in front of the sanctum.
  const porchZ = sz + SD / 2 + 1.9;
  for (const x of [-2.9, -1.2, 1.2, 2.9]) {
    const base = block(0.75, 0.35, 0.75, ssDark, 0.04); base.position.set(x, PH + 0.17, porchZ + 1.4); g.add(base);
    const col = block(0.5, 3.2, 0.5, ss, 0.05); col.position.set(x, PH + 1.95, porchZ + 1.4); g.add(col);
    const cap = block(0.8, 0.3, 0.8, ssLight, 0.04); cap.position.set(x, PH + 3.65, porchZ + 1.4); g.add(cap);
  }
  const porchRoof = block(7.4, 0.4, 4.2, ss, 0.05); porchRoof.position.set(0, PH + 4.0, porchZ - 0.2); g.add(porchRoof);
  const cornice = box(7.7, 0.15, 4.5, ssDark); cornice.position.set(0, PH + 3.78, porchZ - 0.2); g.add(cornice);
  // Stepped tower over the sanctum.
  let y = PH + SH, s = 6.6;
  for (let i = 0; i < 6; i++) {
    const th = 1.15 - i * 0.05;
    const tier = block(s, th, s, i % 2 ? ss : ssLight, 0.05); tier.position.set(0, y + th / 2, sz); g.add(tier);
    const ledge = box(s + 0.25, 0.12, s + 0.25, ssDark); ledge.position.set(0, y + 0.06, sz); g.add(ledge);
    for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c = block(s * 0.2, th * 0.9, s * 0.2, ssDark, 0.04); c.position.set(cx * s * 0.45, y + th * 0.55, sz + cz * s * 0.45); g.add(c);
    }
    const niche = box(s * 0.22, th * 0.6, 0.05, dark); niche.position.set(0, y + th * 0.5, sz + s / 2 + 0.01); g.add(niche);
    y += th; s *= 0.82;
  }
  const amalaka = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.5, 16), ssLight); amalaka.position.set(0, y + 0.25, sz); amalaka.castShadow = true; g.add(amalaka);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 8), gold); finial.position.set(0, y + 0.95, sz); g.add(finial);
  // Side tunnel exit at the base of the east face (Ep 3).
  const tunnel = box(1.3, 1.25, 0.1, dark); tunnel.position.set(PW / 2 + 0.01, 0.63, -1.5); tunnel.rotation.y = Math.PI / 2; g.add(tunnel);
  const tLintel = block(0.3, 0.3, 1.8, ssDark, 0.03); tLintel.position.set(PW / 2 + 0.1, 1.38, -1.5); g.add(tLintel);
  g.userData = { PW, PD, PH, doorWorld: new THREE.Vector3(0, PH, doorZ), stepsBase: new THREE.Vector3(0, 0, PD / 2 + steps * stepD), stepsTop: new THREE.Vector3(0, PH, PD / 2), tunnel: new THREE.Vector3(PW / 2 + 0.6, 0, -1.5) };
  return g;
}
