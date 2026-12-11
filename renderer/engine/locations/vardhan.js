// Vardhan Fortress (Ashes of Dharma Ep 5): one connected map.
// South gate → courtyard → throne dais → sealed copper-seal door → prophecy chamber behind the north wall.
import * as THREE from 'three';
import { rng, wobble, smoothstep, clamp } from '../timeline.js';
import { std } from '../materials.js';
import { block, box } from '../parts.js';
import { batchStatic, extractDynamic } from '../batch.js';
import { skyDome, particleField } from '../atmosphere.js';
import { FIRE, torchPost } from '../set-pieces.js';
import { stonePalette, masonryWall, room, runeStrip } from '../interiors.js';
import { prophecyMural, muralPanel } from '../murals.js';

const TERRACE = 2.4;

function crenellate(parent, len, y, t, mat, step = 1.6) {
  for (let x = -len / 2 + 0.4; x < len / 2 - 0.3; x += step) { const m = box(0.8, 0.9, t + 0.1, mat); m.position.set(x + 0.4, y + 0.45, 0); parent.add(m); }
}

function tower(rand, pal, { s = 6, h = 16, slitMat }) {
  const g = new THREE.Group();
  const body = block(s, h, s, pal.base, 0.06); body.position.y = h / 2; g.add(body);
  const band = box(s + 0.3, 0.4, s + 0.3, pal.dark); band.position.y = h - 0.2; g.add(band);
  for (const [dx, dz, ry] of [[0, s / 2 + 0.15, 0], [0, -s / 2 - 0.15, 0], [s / 2 + 0.15, 0, Math.PI / 2], [-s / 2 - 0.15, 0, Math.PI / 2]]) {
    const side = new THREE.Group(); side.position.set(dx, 0, dz); side.rotation.y = ry; g.add(side);
    crenellate(side, s, h, 0.5, pal.dark, 1.5);
    for (const y of [h * 0.45, h * 0.7]) { const sl = box(0.3, 1.1, 0.1, slitMat); sl.position.set(0, y, 0.02); side.add(sl); }
  }
  return g;
}

export function buildVardhan(scene, env, profile) {
  const rand = rng(env.seed ?? 51);
  const fog = '#2a2434';
  scene.background = new THREE.Color('#07060b');
  scene.fog = new THREE.FogExp2(fog, env.fogDensity ?? 0.0095);
  scene.add(skyDome({ top: '#07060b', horizon: '#2e2638', glow: '#5a1a1a', glowStrength: 0.35 }));
  scene.add(new THREE.HemisphereLight('#7a7a9a', '#1a141c', 1.9));
  const key = new THREE.DirectionalLight('#9aa6d0', 2.0);
  key.position.set(-20, 34, 20); key.target.position.set(0, 0, -6);
  key.castShadow = true; key.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  scene.add(key, key.target);

  const pal = stonePalette('#36343c', '#26252c', '#44424a');
  const slitMat = new THREE.MeshStandardMaterial({ color: '#1a0503', emissive: '#ff1a0a', emissiveIntensity: 0.9 });
  const S = new THREE.Group();
  const HW = 19, ZS = 21, ZN = -23.4, WALL_H = 10;

  // Ground and courtyard paving.
  const ground = box(260, 0.2, 260, std('#1c1a1e', { roughness: 1 })); ground.position.y = -0.1; S.add(ground);
  for (let x = -HW; x < HW; x += 1.5) for (let z = -12; z < ZS; z += 1.5) {
    const tl = box(1.46, 0.08, 1.46, pal.all[Math.floor(rand() * 3)]); tl.position.set(x + 0.75, 0.04 + (rand() - 0.5) * 0.02, z + 0.75); S.add(tl);
  }

  // Perimeter walls.
  const south = new THREE.Group(); south.position.z = ZS; S.add(south);
  south.add(masonryWall(rand, { len: 2 * HW, h: WALL_H, t: 2, pal, course: 0.8, openings: [{ x: 0, w: 6, h: 8 }] }));
  crenellate(south, 2 * HW, WALL_H, 2, pal.dark);
  for (const s of [-1, 1]) {
    const side = new THREE.Group(); side.position.set(s * HW, 0, (ZS + ZN) / 2); side.rotation.y = Math.PI / 2; S.add(side);
    side.add(masonryWall(rand, { len: ZS - ZN, h: WALL_H + TERRACE, t: 2, pal, course: 0.8 }));
    crenellate(side, ZS - ZN, WALL_H + TERRACE, 2, pal.dark);
  }
  const north = new THREE.Group(); north.position.set(0, TERRACE, ZN); S.add(north);
  north.add(masonryWall(rand, { len: 2 * HW, h: WALL_H, t: 0.8, pal, course: 0.8, openings: [{ x: 0, w: 5, h: 7 }] }));
  crenellate(north, 2 * HW, WALL_H, 0.8, pal.dark);
  for (const [x, z] of [[-HW, ZS], [HW, ZS], [-HW, ZN], [HW, ZN]]) { const t = tower(rand, pal, { slitMat, h: z < 0 ? 18 : 16 }); t.position.set(x, 0, z); S.add(t); }
  for (const x of [-5, 5]) { const t = tower(rand, pal, { s: 4, h: 13, slitMat }); t.position.set(x, 0, ZS + 0.5); S.add(t); }
  for (const s of [-1, 1]) { const leaf = block(3, 7.8, 0.4, std('#2a1d14'), 0.03); leaf.position.set(s * 4.3, 3.9, ZS - 2.2); leaf.rotation.y = s * -1.2; S.add(leaf); }

  // Wall-hung corruption banners.
  const cloth = std('#0e0d10', { roughness: 1 }), slash = std('#6a0c08');
  for (const [x, z, ry] of [[-HW + 1.05, 10, Math.PI / 2], [-HW + 1.05, 0, Math.PI / 2], [-HW + 1.05, -10, Math.PI / 2], [HW - 1.05, 10, -Math.PI / 2], [HW - 1.05, 0, -Math.PI / 2], [HW - 1.05, -10, -Math.PI / 2]]) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; S.add(b);
    const c = box(1.8, 6.5, 0.08, cloth); c.position.y = 6.2; b.add(c);
    const m = box(0.3, 4.5, 0.1, slash); m.position.set(0, 6.2, 0.02); m.rotation.z = 0.32; b.add(m);
    const rod = box(2.2, 0.12, 0.12, std('#1a1a1c', { metalness: 0.5 })); rod.position.y = 9.5; b.add(rod);
  }

  // Throne dais with front steps.
  const dais = block(18, TERRACE, -12 - ZN, pal.base, 0.05); dais.position.set(0, TERRACE / 2, (-12 + ZN) / 2); S.add(dais);
  for (let i = 0; i < 6; i++) { const st = box(12, 0.4 * (i + 1), 0.55, pal.all[i % 3]); st.position.set(0, 0.2 * (i + 1), -12 + (6 - i) * 0.55 - 0.275); S.add(st); }
  // Throne and canopy.
  const bronze = std('#6a4a1e', { metalness: 0.75, roughness: 0.35 }), seatCloth = std('#4a0a08', { roughness: 0.9 });
  const throne = new THREE.Group(); throne.position.set(0, TERRACE, -19.2); S.add(throne);
  const tb = block(3, 0.7, 2.4, pal.dark, 0.04); tb.position.y = 0.35; throne.add(tb);
  const seat = block(2.3, 0.5, 1.9, seatCloth, 0.04); seat.position.y = 0.95; throne.add(seat);
  const back = block(2.6, 4.2, 0.6, pal.dark, 0.05); back.position.set(0, 2.9, -0.85); throne.add(back);
  for (const x of [-1.25, 1.25]) { const arm = block(0.4, 0.9, 1.9, pal.dark, 0.04); arm.position.set(x, 1.4, 0); throne.add(arm); const tr = box(0.42, 0.08, 1.92, bronze); tr.position.set(x, 1.86, 0); throne.add(tr); }
  for (let i = -2; i <= 2; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1 - Math.abs(i) * 0.2, 4), bronze); sp.position.set(i * 0.5, 5.4 - Math.abs(i) * 0.1, -0.85); throne.add(sp); }
  const sigilMat = new THREE.MeshStandardMaterial({ color: '#140303', emissive: '#c0100a', emissiveIntensity: 0.6 });
  const sigil = box(0.42, 0.42, 0.05, sigilMat); sigil.position.set(0, 3.9, -0.53); sigil.rotation.z = Math.PI / 4; throne.add(sigil);
  const sigilRim = box(0.6, 0.6, 0.04, bronze); sigilRim.position.set(0, 3.9, -0.55); sigilRim.rotation.z = Math.PI / 4; throne.add(sigilRim);
  for (const [x, z] of [[-3, -16.8], [3, -16.8], [-3, -21.8], [3, -21.8]]) { const c = block(0.6, 6, 0.6, pal.light, 0.04); c.position.set(x, TERRACE + 3, z); S.add(c); }
  const canopy = block(7.2, 0.5, 6, pal.dark, 0.04); canopy.position.set(0, TERRACE + 6.25, -19.3); S.add(canopy);

  // Sealed door (two leaves) with a copper seal; dynamic.
  const door = new THREE.Group(); door.userData.dynamic = true; door.position.set(0, TERRACE, ZN); S.add(door);
  const leafMat = std('#1e1a16', { roughness: 0.8 });
  const sealMat = new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 0.8, roughness: 0.3, emissive: '#ffb52e', emissiveIntensity: env.sealGlow ?? 0.15 });
  const leaves = [-1, 1].map((s) => {
    const hinge = new THREE.Group(); hinge.position.x = s * 2.5; door.add(hinge);
    const leaf = block(2.5, 7, 0.5, leafMat, 0.03); leaf.position.set(-s * 1.25, 3.5, 0); hinge.add(leaf);
    for (const y of [1.2, 3.5, 5.8]) { const band = box(2.5, 0.18, 0.55, bronze); band.position.set(-s * 1.25, y, 0); hinge.add(band); }
    const half = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 24, 1, false, s < 0 ? 0 : Math.PI, Math.PI), sealMat);
    half.rotation.x = Math.PI / 2; half.position.set(-s * 2.5, 3.6, 0.3); hinge.add(half);
    return { hinge, s };
  });
  const setDoor = (u) => leaves.forEach(({ hinge, s }) => { hinge.rotation.y = -s * smoothstep(u) * 1.6; }); // swings into the chamber
  setDoor(clamp(env.doorOpen ?? 0, 0, 1));

  // Prophecy chamber behind the north wall (shares that wall).
  const PW = 12, PD = 14, PH = 8;
  const chamber = room(rand, { w: PW, d: PD, h: PH, pal: stonePalette('#2c2a33', '#1f1d25', '#38353f'), skip: ['s'] });
  chamber.position.set(0, TERRACE, ZN - 0.4 - PD / 2); S.add(chamber);
  const found = box(PW + 2, TERRACE, PD + 1.6, pal.dark); found.position.set(0, TERRACE / 2, ZN - 0.4 - PD / 2); S.add(found);
  const mural = muralPanel(prophecyMural(), 10, 6.25, { emissive: 0.45 });
  mural.mesh.position.set(0, TERRACE + 4.2, ZN - 0.4 - PD + 0.14); S.add(mural.mesh); // clear of the wall face
  const goldInlay = new THREE.MeshStandardMaterial({ color: '#4a3408', emissive: '#ffb52e', emissiveIntensity: 0.8 });
  for (const s of [-1, 1]) { const r = runeStrip(rand, PD - 1, goldInlay); r.position.set(s * (PW / 2 - 0.02), TERRACE + 2.2, ZN - 0.4 - PD / 2); r.rotation.y = -s * Math.PI / 2; S.add(r); }
  for (const x of [-4.2, 4.2]) { const tp = torchPost(rand, { lit: true, holy: true }); tp.position.set(x, TERRACE, ZN - 0.4 - PD + 2); S.add(tp); }

  // Courtyard braziers (corruption fire, redder than village fire).
  const brazierPts = [];
  for (const x of [-8, 8]) for (const z of [13, 3, -6]) { const tp = torchPost(rand, { lit: true }); tp.position.set(x, 0, z); S.add(tp); brazierPts.push([x, 2.3, z]); }
  for (const x of [-4.5, 4.5]) { const tp = torchPost(rand, { lit: true }); tp.position.set(x, TERRACE, -14); S.add(tp); brazierPts.push([x, TERRACE + 2.3, -14]); }

  // Distant mountains.
  const hillMat = std('#0f0d12', { roughness: 1 });
  for (let i = 0; i < 50; i++) {
    const a = (i / 50) * Math.PI * 2 + rand() * 0.1, r = 110 + rand() * 35, h = 10 + rand() * 20;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(h * (1.2 + rand()), h, 5), hillMat); hill.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); hill.rotation.y = rand() * 3; S.add(hill);
  }

  const dyn = extractDynamic(S);
  const batched = batchStatic(S);
  scene.add(batched, ...dyn);

  // Storm clouds (slow drift) and lightning.
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#18151e', roughness: 1, emissive: '#8a9aff', emissiveIntensity: 0, fog: false });
  for (let i = 0; i < 46; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(14 + rand() * 18, 2 + rand() * 3, 10 + rand() * 14), cloudMat);
    c.position.set((rand() - 0.5) * 170, 34 + rand() * 12, (rand() - 0.5) * 170); c.rotation.y = rand() * 3; clouds.add(c);
  }
  scene.add(clouds);
  const flash = new THREE.DirectionalLight('#d8e0ff', 0); flash.position.set(15, 40, -30); scene.add(flash);
  const setLightning = (v) => { flash.intensity = v * 9; cloudMat.emissiveIntensity = v * 0.35; };
  setLightning(env.lightning ?? 0);

  const fires = brazierPts.map((p, i) => { const l = new THREE.PointLight('#ff5a2a', 22, 0, 2); l.position.set(...p); scene.add(l); return { l, seed: i * 2.3 }; });
  const muralLight = new THREE.PointLight('#ffc46a', 22, 0, 2); muralLight.position.set(0, TERRACE + 3.5, ZN - 0.4 - PD + 4); scene.add(muralLight);
  const sealLight = new THREE.PointLight('#ffb52e', 0, 0, 2); sealLight.position.set(0, TERRACE + 3.6, ZN + 1.5); scene.add(sealLight);
  const ash = particleField({ count: 700, box: [-HW, 0, -24, HW, 20, ZS], color: '#2a262c', size: 0.08, speed: 0.8, dir: -1, sway: 0.6, seed: 12, opacity: 0.85 });
  scene.add(ash.points);

  return {
    anchors: {
      gate_inside: [0, 0, ZS - 3], courtyard_center: [0, 0, 4], dais_steps_base: [0, 0, -8.4], dais_top: [0, TERRACE, -13],
      throne: [0, TERRACE, -19.2], sealed_door: [0, TERRACE, ZN + 0.8], chamber_center: [0, TERRACE, ZN - 0.4 - PD / 2], mural: [0, TERRACE, ZN - 0.4 - PD + 3],
    },
    objects: { door, setDoor, sealMat, setLightning, clouds, mural },
    stats: { ...batched.userData.stats, pointLights: fires.length + 2, particles: 700 },
    update(t) {
      for (const { l, seed } of fires) l.intensity = 22 * (0.8 + 0.25 * wobble(t * 2.4, seed));
      clouds.position.x = t * 0.6;
      sealLight.intensity = (sealMat.emissiveIntensity > 0.5 ? 8 : 0) * (0.85 + 0.15 * Math.sin(t * 4));
      FIRE.flame.emissiveIntensity = 3 * (0.85 + 0.15 * wobble(t * 3, 7));
      ash.update(t);
    },
  };
}

// ---------------------------------------------------------------------------------------------
// The Deep: complete darkness beneath the fortress, and one enormous ancient eye.
export function buildTheDeep(scene, env) {
  const rand = rng(env.seed ?? 61);
  scene.background = new THREE.Color('#000000');
  scene.fog = new THREE.FogExp2('#000000', 0.018);
  scene.add(new THREE.HemisphereLight('#2a1a10', '#000000', 0.15));
  const S = new THREE.Group();
  const E = new THREE.Vector3(0, 9, -40);

  // Rock socket around the eye and a rough cavern floor.
  const rock = [std('#1a1512', { roughness: 1 }), std('#14100e', { roughness: 1 }), std('#211a15', { roughness: 1 })];
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2, r = 14 + rand() * 6, s = 3 + rand() * 4;
    const b = block(s, s, s * 1.4, rock[i % 3], 0.2); b.position.set(E.x + Math.cos(a) * r * 1.5, E.y + Math.sin(a) * r * 0.8, E.z - 2 + rand() * 4); b.rotation.set(rand(), rand(), rand()); S.add(b);
  }
  for (let i = 0; i < 60; i++) { const s = 1 + rand() * 3; const b = block(s * 2, s, s * 2, rock[i % 3], 0.2); b.position.set((rand() - 0.5) * 60, -1 + rand(), -10 - rand() * 40); b.rotation.y = rand() * 3; S.add(b); }

  const eye = new THREE.Group(); eye.position.copy(E); eye.userData.dynamic = true; S.add(eye);
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshStandardMaterial({ color: '#1e0a04', emissive: '#7a2a0e', emissiveIntensity: 0.35, roughness: 0.6 }));
  sclera.scale.set(13, 6.5, 2.2); eye.add(sclera);
  // Deep amber iris (kept below ~1 so it stays saturated instead of washing out to pale yellow).
  const irisMat = new THREE.MeshStandardMaterial({ color: '#3a1a02', emissive: '#e07a12', emissiveIntensity: 0.95, roughness: 0.5 });
  const iris = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.3, 32), irisMat); iris.rotation.x = Math.PI / 2; iris.position.z = 2.15; eye.add(iris);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.25, 8, 32), new THREE.MeshStandardMaterial({ color: '#1a0a02', roughness: 0.6 })); ring.position.z = 2.3; eye.add(ring);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; const st = box(0.12, 2.6, 0.05, new THREE.MeshStandardMaterial({ color: '#3a1a04', emissive: '#ff8a1a', emissiveIntensity: 1 })); st.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2.33); st.rotation.z = a - Math.PI / 2; eye.add(st); }
  const pupil = box(1.1, 7.2, 0.2, new THREE.MeshBasicMaterial({ color: '#000000' })); pupil.position.z = 2.42; eye.add(pupil); // pure void, no highlight
  const veinMat = new THREE.MeshStandardMaterial({ color: '#1a0202', emissive: '#c01a0a', emissiveIntensity: 0.8 });
  for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1; const v = box(2 + rand() * 3, 0.12, 0.1, veinMat); v.position.set(side * (6 + rand() * 4), (rand() - 0.5) * 6, 1.6); v.rotation.z = (rand() - 0.5) * 1.2; eye.add(v); }
  const lidMat = std('#120e0c', { roughness: 0.9 });
  const upper = block(30, 9, 3.5, lidMat, 0.4), lower = block(30, 9, 3.5, lidMat, 0.4);
  eye.add(upper, lower);
  const setOpen = (u) => { const k = smoothstep(clamp(u, 0, 1)); upper.position.set(0, 4.5 + k * 6.2, 2.4); lower.position.set(0, -4.5 - k * 5.6, 2.4); pupil.scale.x = 1 + (1 - k) * 0.4; };
  const open = env.eyeOpen ?? 1;
  setOpen(open);

  const dyn = extractDynamic(S);
  const batched = batchStatic(S);
  scene.add(batched, ...dyn);
  // Glow from below/front so it rakes the rock socket instead of hot-spotting the pupil.
  const glow = new THREE.PointLight('#ff8a2a', 160 * open, 0, 2); glow.position.copy(E).add(new THREE.Vector3(0, -7, 7)); scene.add(glow);
  const motes = particleField({ count: 400, box: [-30, -1, -50, 30, 25, 5], color: '#5a3a20', size: 0.06, speed: 0.15, dir: 1, sway: 0.8, seed: 14, opacity: 0.6 });
  scene.add(motes.points);
  return {
    anchors: { eye: E.toArray(), viewpoint: [0, 6, 4] },
    objects: { eye, setOpen, irisMat },
    stats: { ...batched.userData.stats, pointLights: 1, particles: 400 },
    update(t) { irisMat.emissiveIntensity = 0.9 + 0.12 * Math.sin(t * 1.7); motes.update(t); },
  };
}
