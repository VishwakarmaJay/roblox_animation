// Underground sets beneath the Vayugram temple (Ashes of Dharma Eps 2–4):
//   temple_chamber   — hidden hall: token door, seven-kingdom mural, harvest mechanism, black crystal
//   escape_passage   — narrow timbered tunnel from the courtyard to the shrine
//   forgotten_shrine — octagonal shrine with central platform, broken altar, corruption roots
import * as THREE from 'three';
import { rng, wobble, smoothstep, clamp } from '../timeline.js';
import { std } from '../materials.js';
import { block, box } from '../parts.js';
import { batchStatic, extractDynamic } from '../batch.js';
import { particleField } from '../atmosphere.js';
import { FIRE } from '../set-pieces.js';
import { stonePalette, masonryWall, room, pillar, runeStrip, sconce } from '../interiors.js';
import { sevenKingdomsMural, muralPanel } from '../murals.js';

const SAND = () => stonePalette('#8f7d60', '#6e5f48', '#a8946f');
const runeMat = () => new THREE.MeshStandardMaterial({ color: '#3a2a08', emissive: '#ffb52e', emissiveIntensity: 1.2 });

function darkness(scene, { fog = '#0b0908', density = 0.035, hemi = ['#6a5a48', '#0a0806', 0.35] } = {}) {
  scene.background = new THREE.Color(fog);
  scene.fog = new THREE.FogExp2(fog, density);
  scene.add(new THREE.HemisphereLight(...hemi));
}
function finish(scene, S) { const dyn = extractDynamic(S); const b = batchStatic(S); scene.add(b, ...dyn); return b.userData.stats; }
function plight(scene, color, intensity, pos, shadow = false) {
  const l = new THREE.PointLight(color, intensity, 0, 2); l.position.set(...pos);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.003; l.shadow.radius = 3; }
  scene.add(l); return l;
}

// ---------------------------------------------------------------------------------------------
export function buildTempleChamber(scene, env) {
  const rand = rng(env.seed ?? 21);
  darkness(scene, { density: 0.028 });
  const pal = SAND(), S = new THREE.Group();
  const W = 16, D = 22, H = 7;
  const hall = room(rand, { w: W, d: D, h: H, pal, openings: { s: [{ x: 0, w: 3.4, h: 4.4 }] } }); S.add(hall);

  // Antechamber outside the door: descending steps from the temple above.
  const ante = new THREE.Group(); ante.position.z = D / 2 + 0.8 + 3.5; S.add(ante);
  for (const s of [-1, 1]) { const w = masonryWall(rand, { len: 7, h: 5, pal }); w.position.set(s * 2.6, 0, 0); w.rotation.y = Math.PI / 2; ante.add(w); }
  for (let i = 0; i < 8; i++) { const st = box(4.4, 0.3 * (i + 1), 0.6, pal.all[i % 3]); st.position.set(0, 0.15 * (i + 1), 0.8 + i * 0.6); ante.add(st); }
  const anteRoof = box(6, 0.5, 7.5, pal.dark); anteRoof.position.y = 5.25; ante.add(anteRoof);

  // Token mechanism on the right of the door (outside), copper ring slot.
  const mech = block(0.9, 1.5, 0.5, pal.light, 0.04); mech.position.set(2.4, 0.75, D / 2 + 1.3); S.add(mech);
  const slotMat = new THREE.MeshStandardMaterial({ color: '#7a4a1e', metalness: 0.7, roughness: 0.35, emissive: '#ffb52e', emissiveIntensity: env.slotGlow ?? 0 });
  const slot = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), slotMat); slot.position.set(2.4, 1.15, D / 2 + 1.06); S.add(slot);

  // Sliding stone door (dynamic).
  const door = new THREE.Group(); door.userData.dynamic = true;
  const slab = block(3.4, 4.4, 0.6, pal.base, 0.04); slab.position.y = 2.2; door.add(slab);
  const dr = runeMat(); dr.emissiveIntensity = 0.6;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 6, 16), dr); ring.position.set(0, 2.5, 0.31); door.add(ring);
  for (let i = 0; i < 8; i++) { const sp = box(0.06, 1.3, 0.05, dr); sp.position.set(0, 2.5, 0.32); sp.rotation.z = (i / 8) * Math.PI; door.add(sp); }
  door.position.set(0, 0, D / 2 + 0.4); S.add(door);
  const doorOpen = clamp(env.doorOpen ?? 0, 0, 1);
  door.position.x = -3.6 * smoothstep(doorOpen);

  // Pillars and glowing rune bands.
  for (const x of [-4.6, 4.6]) for (let z = -7.5; z <= 7.5; z += 3.75) { const p = pillar(rand, { h: H, s: 0.75, pal }); p.position.set(x, 0, z); S.add(p); }
  const runes = runeMat();
  for (const [x, z, ry, len] of [[-W / 2 + 0.02, 0, Math.PI / 2, D - 1], [W / 2 - 0.02, 0, -Math.PI / 2, D - 1], [0, -D / 2 + 0.02, 0, W - 1]]) {
    const r = runeStrip(rand, len, runes); r.position.set(x, 2.6, z); r.rotation.y = ry; S.add(r);
  }

  // Mural on the north wall.
  const tex = sevenKingdomsMural(env.mural || 'veins');
  const mural = muralPanel(tex, 9.6, 6.0, { emissive: 0.25 });
  mural.mesh.position.set(0, 3.6, -D / 2 + 0.14); S.add(mural.mesh); // clear of the frame face (avoids z-fighting)
  const frame = box(10.2, 6.6, 0.1, pal.dark); frame.position.set(0, 3.6, -D / 2 + 0.01); S.add(frame);

  // Harvest mechanism: crystal on a dais, seven miniature villages linked by golden floor channels.
  const crystalPos = new THREE.Vector3(0, 0, -4);
  for (let i = 0; i < 3; i++) { const st = block(5 - i * 1.2, 0.35, 5 - i * 1.2, pal.all[i], 0.04); st.position.set(0, 0.17 + i * 0.35, crystalPos.z); S.add(st); }
  const channelMat = new THREE.MeshStandardMaterial({ color: '#3a2a08', emissive: '#ffb52e', emissiveIntensity: env.channels ?? 0.5 });
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.15 + (i / 6) * 0.7), r = 6.2;
    const px = Math.cos(a) * r, pz = crystalPos.z + Math.sin(a) * r * 0.9;
    const ped = block(1.1, 0.7, 1.1, pal.light, 0.04); ped.position.set(px, 0.35, pz); S.add(ped);
    for (let k = 0; k < 3; k++) { const hs = 0.18 + rand() * 0.1; const hut = box(hs, hs, hs, std(['#b98b5a', '#a5583a', '#d4c7ad'][k])); hut.position.set(px + (k - 1) * 0.28, 0.7 + hs / 2, pz + (rand() - 0.5) * 0.3); S.add(hut); }
    const len = Math.hypot(px, pz - crystalPos.z) - 2.6, mid = new THREE.Vector3(px, 0, pz).lerp(crystalPos, 0.5);
    const ch = box(0.14, 0.03, len, channelMat); ch.position.set(mid.x, 0.015, mid.z); ch.lookAt(crystalPos.x, 0.015, crystalPos.z); S.add(ch);
  }
  const crystal = new THREE.Group(); crystal.userData.dynamic = true;
  // Glossy black crystal with a faint inner red pulse (reads black, not red).
  const cMat = new THREE.MeshStandardMaterial({ color: '#050407', metalness: 0.85, roughness: 0.12, emissive: '#3a0505', emissiveIntensity: 0.3, flatShading: true });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), cMat); gem.scale.set(1, 1.9, 1); gem.castShadow = true; crystal.add(gem);
  for (let i = 0; i < 5; i++) { const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + rand() * 0.12, 0), cMat); const a = (i / 5) * Math.PI * 2; sh.position.set(Math.cos(a) * 0.9, -1.25 + rand() * 0.3, Math.sin(a) * 0.9); sh.scale.y = 2.2; sh.rotation.z = Math.cos(a) * 0.35; crystal.add(sh); }
  crystal.position.set(0, 1.05 + 1.7, crystalPos.z); S.add(crystal);

  const stats = finish(scene, S);
  const crystalLight = plight(scene, '#ff2a1a', 4, [0, 0.9, crystalPos.z + 2.6], true); // low red under-light on the dais
  plight(scene, '#ffb84a', 10, [-5.5, 3.2, -6]); plight(scene, '#ffb84a', 10, [5.5, 3.2, 4]);
  plight(scene, '#ffb84a', 6, [0, 3.5, -8.5]);
  const outside = plight(scene, '#ff9a4a', 12, [1.5, 2.8, D / 2 + 4]);
  const motes = particleField({ count: 300, box: [-7, 0.2, -10, 7, 6.5, 10], color: '#a08a60', size: 0.035, speed: 0.15, dir: 1, sway: 0.5, seed: 4, opacity: 0.6 });
  scene.add(motes.points);

  return {
    anchors: {
      antechamber_steps: [0, 0, D / 2 + 6.5], door_outside: [0.6, 0, D / 2 + 1.8], token_slot: [2.4, 1.15, D / 2 + 1.06],
      door_inside: [0, 0, D / 2 - 2], hall_center: [0, 0, 3], mural: [0, 0, -D / 2 + 3], crystal: [0, 0, crystalPos.z + 3],
    },
    objects: { door, crystal, slotMat, channelMat, runes, mural },
    stats: { ...stats, pointLights: 5, particles: 300 },
    update(t) {
      cMat.emissiveIntensity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(t * 2.2));
      crystalLight.intensity = 3 + 2 * (0.5 + 0.5 * Math.sin(t * 2.2));
      crystal.rotation.y = t * 0.15;
      runes.emissiveIntensity = 1.1 + 0.1 * Math.sin(t * 1.3);
      outside.intensity = 12 * (0.85 + 0.15 * wobble(t * 2, 3));
      motes.update(t);
    },
  };
}

// ---------------------------------------------------------------------------------------------
export function buildEscapePassage(scene, env) {
  const rand = rng(env.seed ?? 31);
  darkness(scene, { fog: '#090706', density: 0.05, hemi: ['#4a3f34', '#070504', 0.3] });
  const pal = stonePalette('#6a5f50', '#4f463a', '#7d7262'), S = new THREE.Group();
  const L = 30, Wd = 3.2, Ht = 3.2;
  // Walls along -z from the entrance (z=0).
  for (const s of [-1, 1]) { const w = masonryWall(rand, { len: L, h: Ht, t: 0.9, pal, course: 0.5 }); w.position.set(s * (Wd / 2 + 0.45), 0, -L / 2); w.rotation.y = s * Math.PI / 2; S.add(w); }
  for (let z = 0; z > -L; z -= 1.2) for (let x = -Wd / 2; x < Wd / 2 - 0.01; x += 1.1) {
    const f = box(1.07, 0.12, 1.17, pal.all[Math.floor(rand() * 3)]); f.position.set(x + 0.55, -0.06 + (rand() - 0.5) * 0.03, z - 0.6); f.rotation.y = (rand() - 0.5) * 0.08; S.add(f);
  }
  const roof = box(Wd + 2, 0.7, L, pal.dark); roof.position.set(0, Ht + 0.35, -L / 2); S.add(roof);
  const wood = std('#3b2818');
  for (let z = -2; z > -L; z -= 4) {
    for (const s of [-1, 1]) { const p = box(0.25, Ht, 0.25, wood); p.position.set(s * (Wd / 2 - 0.15), Ht / 2, z); S.add(p); }
    const beam = box(Wd, 0.3, 0.3, wood); beam.position.set(0, Ht - 0.15, z); S.add(beam);
  }
  for (let i = 0; i < 26; i++) { const r = block(0.2 + rand() * 0.4, 0.12 + rand() * 0.2, 0.2 + rand() * 0.4, pal.all[Math.floor(rand() * 3)], 0.04); r.position.set((rand() < 0.5 ? -1 : 1) * (Wd / 2 - 0.3 - rand() * 0.4), 0.08, -rand() * L); r.rotation.y = rand() * 3; S.add(r); }
  // Entrance arch (z=0) opening onto the burning courtyard: a warm emissive backdrop.
  // Outside: smoky fire glow behind silhouettes of burnt ruins (not a flat card).
  const outsideMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#c8501a'), fog: false });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), outsideMat); outside.position.set(0, 3.5, 9); outside.rotation.y = Math.PI; S.add(outside);
  const glowBand = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3a').multiplyScalar(1.3), fog: false }));
  glowBand.position.set(0, 1.4, 8.9); glowBand.rotation.y = Math.PI; S.add(glowBand);
  const sil = std('#0e0a08', { roughness: 1 });
  for (const [x, z, w, h] of [[-3.2, 6, 3.4, 3.2], [2.6, 6.5, 2.6, 2.4], [0.2, 7.6, 2.2, 4.2], [-0.8, 4.5, 1.2, 0.9], [1.6, 4.2, 0.6, 1.6]]) {
    const b = box(w, h, 0.8, sil); b.position.set(x, h / 2, z); S.add(b);
    if (h > 2) for (let k = 0; k < 3; k++) { const c = box(0.4 + rand() * 0.4, 0.3 + rand() * 0.4, 0.8, sil); c.position.set(x + (rand() - 0.5) * w * 0.8, h + 0.15, z); S.add(c); }
  }
  const outGround = box(14, 0.1, 9, std('#2a1a12', { roughness: 1 })); outGround.position.set(0, -0.05, 4.6); S.add(outGround);
  const archTop = block(Wd + 1.6, 0.7, 1.2, pal.dark, 0.04); archTop.position.set(0, Ht + 0.3, 0.2); S.add(archTop);
  // Far end (z=-L): faint gold glow from the shrine.
  // Far end: a doorway into the shrine with faint gold light beyond and steps going down.
  const far = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Ht), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7a5418'), fog: false }));
  far.position.set(0, Ht / 2, -L - 2.4); S.add(far);
  for (let i = 0; i < 4; i++) { const st = box(Wd, 0.18, 0.5, pal.all[i % 3]); st.position.set(0, -0.09 - i * 0.18, -L - 0.25 - i * 0.5); S.add(st); }
  for (const s of [-1, 1]) { const jamb = box(0.6, Ht, 2.4, pal.dark); jamb.position.set(s * (Wd / 2 + 0.3), Ht / 2, -L - 1.2); S.add(jamb); }
  const sc = sconce(FIRE.flame); sc.position.set(-Wd / 2 + 0.05, 2.1, -11); sc.rotation.y = Math.PI / 2; S.add(sc);

  const stats = finish(scene, S);
  const mouth = plight(scene, '#ff7a2a', 25, [0, 2.2, 1.2], true);
  const torch = plight(scene, '#ff9a4a', 7, [-Wd / 2 + 0.7, 2.6, -11]);
  plight(scene, '#ffb52e', 5, [0, 1.8, -L + 1.5]);
  const dust = particleField({ count: 160, box: [-1.5, 0.2, -L, 1.5, 3, 0], color: '#8a7a60', size: 0.03, speed: 0.1, dir: -1, sway: 0.3, seed: 8, opacity: 0.6 });
  scene.add(dust.points);
  return {
    anchors: { entrance: [0, 0, -0.8], outside: [0, 0, 2.5], sconce: [-0.6, 0, -11], midway: [0, 0, -15], far_end: [0, 0, -L + 1.5] },
    objects: {},
    stats: { ...stats, pointLights: 3, particles: 160 },
    update(t) { mouth.intensity = 25 * (0.8 + 0.25 * wobble(t * 2.3, 2)); torch.intensity = 7 * (0.85 + 0.15 * wobble(t * 3, 5)); dust.update(t); },
  };
}

// ---------------------------------------------------------------------------------------------
export function buildForgottenShrine(scene, env) {
  const rand = rng(env.seed ?? 41);
  darkness(scene, { fog: '#0a0909', density: 0.03, hemi: ['#5a5a6a', '#080706', 0.3] });
  const pal = stonePalette('#7a7064', '#5a5248', '#8f8576'), S = new THREE.Group();
  const R = 8.5, H = 8, N = 8;
  // Octagonal walls with an entrance on the south side.
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, len = 2 * R * Math.tan(Math.PI / N) + 0.6;
    const isEntrance = i === 0; // wall centred on +z
    const w = masonryWall(rand, { len, h: H, pal, openings: isEntrance ? [{ x: 0, w: 2.8, h: 3.2 }] : [] });
    w.position.set(Math.sin(a) * (R + 0.4), 0, Math.cos(a) * (R + 0.4)); w.rotation.y = a + Math.PI; S.add(w);
    const cx = Math.sin(a + Math.PI / N) * R * 0.98, cz = Math.cos(a + Math.PI / N) * R * 0.98;
    const pl = pillar(rand, { h: H, s: 0.8, pal, broken: i === 4 || i === 6 ? 0.45 : 0 }); pl.position.set(cx, 0, cz); S.add(pl);
  }
  for (let x = -R; x < R; x += 1.3) for (let z = -R; z < R; z += 1.3) {
    if (Math.hypot(x + 0.65, z + 0.65) > R + 0.4) continue;
    const f = box(1.27, 0.12, 1.27, pal.all[Math.floor(rand() * 3)]); f.position.set(x + 0.65, -0.06 + (rand() - 0.5) * 0.03, z + 0.65); S.add(f);
  }
  // Ceiling with a crack/opening above the platform.
  for (let x = -R - 1; x < R + 1; x += 2) for (let z = -R - 1; z < R + 1; z += 2) {
    if (Math.hypot(x + 1, z + 1) < 1.6) continue;
    const c = box(2, 0.8, 2, pal.dark); c.position.set(x + 1, H + 0.4, z + 1); S.add(c);
  }
  // Central platform (Ahan kneels here).
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(2.6 - i * 0.5, 2.6 - i * 0.5, 0.25, 8), pal.all[(i + 1) % 3]); p.position.y = 0.125 + i * 0.25; p.castShadow = true; p.receiveShadow = true; S.add(p); }
  // Broken altar at the north, with a cracked golden wheel relief behind.
  const az = -R + 1.6;
  for (let i = 0; i < 3; i++) { const st = block(4 - i, 0.6, 2.4 - i * 0.5, pal.all[i], 0.04); st.position.set(0, 0.3 + i * 0.6, az); S.add(st); }
  const fallen = block(1.2, 0.9, 0.9, pal.light, 0.05); fallen.position.set(1.8, 0.45, az + 1.6); fallen.rotation.set(0.3, 0.6, 0.2); S.add(fallen);
  const goldDim = new THREE.MeshStandardMaterial({ color: '#6a4a10', metalness: 0.6, roughness: 0.4, emissive: '#ffb52e', emissiveIntensity: 0.45 });
  const wheel = new THREE.Group(); wheel.position.set(0, 4.2, -R + 0.15); S.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.12, 6, 20, Math.PI * 1.45), goldDim); rim.rotation.z = -0.4; wheel.add(rim);
  for (let i = 0; i < 6; i++) { const sp = box(0.09, 1.3, 0.06, goldDim); sp.rotation.z = (i / 8) * Math.PI * 2 - 0.4; sp.position.set(Math.sin(-sp.rotation.z) * 0.62, Math.cos(sp.rotation.z) * 0.62, 0); wheel.add(sp); }
  const carvings = runeMat(); carvings.emissiveIntensity = 0.7;
  for (let i = 0; i < N; i++) {
    if (i === 0) continue;
    const a = (i / N) * Math.PI * 2, len = 2 * R * Math.tan(Math.PI / N) - 0.8;
    const r = runeStrip(rand, len, carvings, { size: 0.26 }); r.position.set(Math.sin(a) * (R - 0.05), 2.2, Math.cos(a) * (R - 0.05)); r.rotation.y = a + Math.PI; S.add(r);
  }

  // Corruption roots: dynamic, grow with env.roots (0..1).
  const roots = new THREE.Group(); roots.userData.dynamic = true; S.add(roots);
  const rootMat = new THREE.MeshStandardMaterial({ color: '#060508', roughness: 0.45, metalness: 0.3, emissive: '#5a0a0a', emissiveIntensity: 0.18 });
  const rootList = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.3, r0 = 3.2 + rand() * 1.8;
    const root = new THREE.Group(); root.position.set(Math.cos(a) * r0, 0, Math.sin(a) * r0); roots.add(root);
    let node = root;
    const segs = 6 + Math.floor(rand() * 3);
    for (let k = 0; k < segs; k++) {
      const thick = 0.32 * (1 - k / segs) + 0.06, len = 0.6;
      const seg = new THREE.Group(); seg.position.y = k ? len : 0; seg.rotation.set((rand() - 0.5) * 0.7, rand() * 0.8, (rand() - 0.5) * 0.7 - Math.cos(a) * 0.15);
      const m = box(thick, len, thick, rootMat); m.position.y = len / 2; seg.add(m); node.add(seg); node = seg;
    }
    rootList.push({ root, delay: rand() * 0.4 });
  }
  const setRoots = (u) => rootList.forEach(({ root, delay }) => { const g = smoothstep((u - delay) / (1 - delay)); root.scale.set(1, Math.max(0.001, g), 1); root.visible = g > 0.01; });
  setRoots(env.roots ?? 0);

  const stats = finish(scene, S);
  // Moonlight shaft through the ceiling crack onto the platform.
  const shaft = new THREE.SpotLight('#b8c8ff', 60, 0, 0.32, 0.5, 1.6); shaft.position.set(0.3, H + 3, 0.3); shaft.target.position.set(0, 0, 0);
  shaft.castShadow = true; shaft.shadow.mapSize.set(1024, 1024); shaft.shadow.bias = -0.0005; scene.add(shaft, shaft.target);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#9fb4ff', transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, H, 10, 1, true), beamMat); beam.position.set(0.15, H / 2, 0.15); scene.add(beam);
  plight(scene, '#ffb52e', 6, [0, 3.5, -R + 2.5]); plight(scene, '#ffb52e', 4, [-5, 2.5, 3]); plight(scene, '#ffb52e', 4, [5, 2.5, 3]);
  const rootLight = plight(scene, '#ff2a1a', 0, [0, 1.2, 0]);
  const dust = particleField({ count: 110, box: [-1.6, 0.6, -1.6, 1.6, H, 1.6], color: '#8a96b8', size: 0.02, speed: 0.12, dir: -1, sway: 0.3, seed: 9, opacity: 0.45 });
  scene.add(dust.points);
  return {
    anchors: { entrance: [0, 0, R - 0.5], platform: [0, 0.75, 0], wall_sit: [-7.6, 0, 0], altar: [0, 0, az + 2], wheel: [0, 4.2, -R + 0.15] },
    objects: { roots, setRoots, carvings, goldDim, shaft },
    stats: { ...stats, pointLights: 4, spotLights: 1, particles: 110 },
    update(t) {
      rootMat.emissiveIntensity = 0.14 + 0.08 * Math.sin(t * 3);
      rootLight.intensity = (env.roots ?? 0) * 1.5 * (0.8 + 0.2 * Math.sin(t * 3));
      carvings.emissiveIntensity = 0.7 + 0.05 * Math.sin(t);
      dust.update(t);
    },
  };
}
