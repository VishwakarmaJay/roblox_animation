// Vayugram: village + temple as one connected map (Ashes of Dharma, Eps 1 & 3).
// Variants: 'burning' (Ep 1 night raid) and 'ruined' (Ep 3, smouldering aftermath).
import * as THREE from 'three';
import { rng, wobble } from '../timeline.js';
import { std } from '../materials.js';
import { box } from '../parts.js';
import { batchStatic, extractDynamic } from '../batch.js';
import { skyDome, particleField } from '../atmosphere.js';
import * as P from '../set-pieces.js';

const LOOK = {
  burning: { fog: '#3a2419', fogDensity: 0.011, skyTop: '#0a0708', skyHorizon: '#3a1a0e', glow: '#ff5a1a', glowStrength: 0.55,
    hemi: ['#8a6a58', '#24140c', 1.1], moon: ['#a9c0ff', 0.9], fire: ['#ff7a2a', 70], maxFires: 8 },
  ruined: { fog: '#262a33', fogDensity: 0.015, skyTop: '#07080c', skyHorizon: '#232835', glow: '#5a2a18', glowStrength: 0.25,
    hemi: ['#5a6a88', '#14120f', 1.1], moon: ['#b4c8ff', 1.3], fire: ['#d0481c', 14], maxFires: 4 },
};

export function buildVayugram(scene, env, profile) {
  const variant = env.variant || 'burning';
  const L = LOOK[variant];
  if (!L) throw new Error(`vayugram: unknown variant "${variant}"`);
  const rand = rng(env.seed ?? 11);
  const burning = variant === 'burning', ruined = variant === 'ruined';

  scene.background = new THREE.Color(L.skyTop);
  scene.fog = new THREE.FogExp2(L.fog, env.fogDensity ?? L.fogDensity);
  scene.add(skyDome({ top: L.skyTop, horizon: L.skyHorizon, glow: L.glow, glowStrength: L.glowStrength }));
  scene.add(new THREE.HemisphereLight(...L.hemi));
  const moon = new THREE.DirectionalLight(L.moon[0], L.moon[1]);
  // Moon from the south-west so the temple's front face and the street are lit.
  moon.position.set(-22, 32, 18); moon.target.position.set(0, 0, -4);
  moon.castShadow = true; moon.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
  Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 });
  moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);

  const S = new THREE.Group(); // static content, batched at the end
  const place = (obj, x, z, ry = 0, y = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; S.add(obj); return obj; };

  // Ground: packed earth, a lighter street, paved square and plaza.
  const ground = box(220, 0.2, 220, std('#3a2e23', { roughness: 1 })); ground.position.y = -0.1; S.add(ground);
  const street = box(6.5, 0.04, 52, std('#53432f', { roughness: 1 })); street.position.set(0, 0.02, 9); S.add(street);
  const pave = ['#6a6152', '#5f574a', '#726858'].map((c) => std(c, { roughness: 1 }));
  for (let x = -9; x < 9; x += 1.2) for (let z = -2; z < 10; z += 1.2) {
    const t = box(1.1, 0.06, 1.1, pave[Math.floor(rand() * 3)]); t.position.set(x + 0.6, 0.04, z + 0.6); S.add(t);
  }
  for (let x = -8; x < 8; x += 1.4) for (let z = -20.4; z < -13; z += 1.4) {
    const t = box(1.3, 0.06, 1.3, pave[Math.floor(rand() * 3)]); t.position.set(x + 0.7, 0.04, z + 0.7); S.add(t);
  }

  // Temple at the north end (front edge of plinth at z = -24).
  const temple = P.temple(rand); place(temple, 0, -30);
  const TU = temple.userData;
  const bellArch = P.bellArch(); place(bellArch, -5.2, -25.4, 0, TU.PH);
  for (const x of [-4.2, 4.2]) { const lamp = P.torchPost(rand, { lit: true, holy: true }); place(lamp, x, -19.6); }
  place(P.torchPost(rand, { lit: true }), 8.6, -34.2); // lights the side tunnel exit (Ep 3) from beside it

  // Houses: two rows each side of the street, set back around the square.
  const houseStates = [];
  const lots = [];
  for (const side of [-1, 1]) {
    for (const z of [-11, -4, 12, 18.5, 25, 31.5]) lots.push([side * (7.6 + rand() * 0.8), z, side]);
    for (const z of [2, 7.5]) lots.push([side * 12.5, z, side]);
    for (const z of [-8, 1, 10, 19, 28]) lots.push([side * (15 + rand() * 2), z, side]);
  }
  const burningLots = new Set([2, 7, 15, 20, 24]); // indices chosen to frame the square and street
  const fireLights = [];
  let beamHouse = null;
  lots.forEach(([x, z, side], i) => {
    let state = 'intact';
    if (burning) state = burningLots.has(i) || rand() < 0.35 ? 'burning' : 'intact';
    if (ruined) state = rand() < 0.8 ? 'ruined' : 'intact';
    const h = P.house(rand, { state });
    place(h, x, z, side < 0 ? Math.PI / 2 : -Math.PI / 2);
    houseStates.push(state);
    if (state !== 'intact' && fireLights.length < L.maxFires && Math.abs(x) < 14) {
      const fp = h.userData.firePoint.clone().applyMatrix4(h.matrixWorld.compose(h.position, h.quaternion, h.scale));
      fireLights.push(fp);
    }
    if (side > 0 && Math.abs(z - 12) < 0.1) beamHouse = h;
  });

  // Burning beam in front of the beam house (Ep 1 S2): separate dynamic object.
  const beamFront = new THREE.Vector3(5.2, 0, 12);
  const beam = new THREE.Group(); beam.userData.dynamic = true;
  const log = box(0.35, 0.35, 3.2, std(burning ? '#2a160c' : '#1e150e'));
  log.rotation.x = Math.PI / 2; beam.add(log);
  if (burning) for (let i = 0; i < 5; i++) { const e = box(0.38, 0.4, 0.2, P.FIRE.ember); e.position.set(0, -1.2 + i * 0.6, 0.01); e.rotation.x = 0; beam.add(e); }
  beam.position.set(5.6, 1.9, 12); beam.rotation.z = 0.15;
  S.add(beam);

  // Square furniture.
  // West edge of the square: broken wall to hide behind (Ep 3) / be thrown against (Ep 1).
  place(P.well(rand), 5.6, 7.8);
  const wall = P.stoneWall(rand, { len: 5.5, h: 1.7 }); place(wall, -6.3, 4, Math.PI / 2 + 0.05);
  const pc = P.cart(rand, { prisoner: true, charred: ruined }); place(pc, 3.2, 3.2, -0.5);
  place(P.cart(rand, { charred: ruined }), -1.8, 17, 0.3);
  for (let i = 0; i < 14; i++) {
    const k = rand(), piece = k < 0.35 ? P.crate(rand) : k < 0.6 ? P.hay(rand) : P.pots(rand);
    const side = rand() < 0.5 ? -1 : 1;
    place(piece, side * (3.6 + rand() * 1.5), -12 + rand() * 44, rand() * 3);
  }
  if (burning) for (const [x, z] of [[-3.8, -12.5], [4, 0.5], [-4.2, 13.5]]) place(P.banner(rand), x, z, rand() * 0.6);
  if (ruined) for (let i = 0; i < 18; i++) { const d = box(0.3 + rand() * 0.8, 0.1 + rand() * 0.25, 0.3 + rand() * 0.6, std('#1d1712')); place(d, (rand() - 0.5) * 6, -10 + rand() * 40, rand() * 3, 0.06); }

  // Distant hills ring (silhouettes in the fog).
  // Irregular low-poly peaks (cones with few sides) so the skyline never reads as a wall.
  const hillMat = std('#14110e', { roughness: 1 });
  for (let i = 0; i < 55; i++) {
    const a = (i / 55) * Math.PI * 2 + rand() * 0.08, r = 105 + rand() * 35, h = 6 + rand() * 14;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(h * (1.4 + rand()), h, 5 + Math.floor(rand() * 2)), hillMat);
    hill.position.set(Math.cos(a) * r, h / 2 - 1.5, Math.sin(a) * r); hill.rotation.y = rand() * Math.PI; S.add(hill);
  }

  // Batch static geometry; keep the bell pivot and beam dynamic.
  const dyn = extractDynamic(S);
  const batched = batchStatic(S);
  scene.add(batched, ...dyn);
  const bellPivot = bellArch.userData.pivot;

  // Lights: fires (flicker), holy temple glow, temple lamps.
  const lights = fireLights.map((p, i) => {
    const l = new THREE.PointLight(L.fire[0], L.fire[1], 0, 2);
    l.position.copy(p); scene.add(l); return { l, base: l.intensity, seed: i * 3.1 };
  });
  const holy = new THREE.PointLight('#ffb52e', 14, 0, 2); holy.position.copy(TU.doorWorld).add(new THREE.Vector3(0, 1.4, -30 + 1.2)); scene.add(holy);
  const lampL = new THREE.PointLight('#ffb84a', 18, 0, 2); lampL.position.set(0, 2.6, -19.0); scene.add(lampL);
  const bellLight = new THREE.PointLight('#ffb84a', 8, 0, 2); bellLight.position.set(-3.2, TU.PH + 2.5, -22.5); scene.add(bellLight);
  const sideTorch = new THREE.PointLight('#ff8a3a', 10, 0, 2); sideTorch.position.set(8.6, 2.2, -34.2); scene.add(sideTorch);

  // Ambient particles.
  const fields = [];
  fields.push(particleField({ count: burning ? 1400 : 700, box: [-26, 0, -34, 26, 18, 36], color: '#2a2623', size: 0.09, speed: 0.9, dir: -1, sway: 0.6, seed: 3, opacity: 0.9 }));
  if (burning) fields.push(particleField({ count: 420, box: [-16, 0.5, -16, 16, 14, 34], color: new THREE.Color('#ff7a2a').multiplyScalar(2.5), size: 0.07, speed: 1.6, dir: 1, sway: 0.5, seed: 5, additive: true }));
  if (ruined) fields.push(particleField({ count: 90, box: [-14, 0.3, -12, 14, 5, 32], color: new THREE.Color('#ff5a1a').multiplyScalar(1.5), size: 0.05, speed: 0.5, dir: 1, sway: 0.3, seed: 6, additive: true }));
  fields.forEach((f) => scene.add(f.points));

  const anchors = {
    street_south: [0, 0, 32], square_center: [0, 0, 4], beam_house_front: beamFront.toArray(), stone_wall: [-6.3, 0, 4], stone_wall_hide: [-7.3, 0, 4.5],
    prisoner_cart: [3.2, 0, 3.2], well: [5.6, 0, 7.8], plaza_center: [0, 0, -17],
    temple_steps_base: [0, 0, -30 + TU.stepsBase.z], temple_steps_top: [0, TU.PH, -30 + TU.stepsTop.z],
    temple_door: [0, TU.PH, -30 + TU.doorWorld.z], bell: [-5.2, TU.PH + 3.2, -25.4], temple_tunnel_exit: [TU.tunnel.x, 0, -30 + TU.tunnel.z],
    fires: fireLights.map((p) => p.toArray().map((v) => +v.toFixed(2))), // burning/smouldering houses (for fire + smoke effects)
  };

  return {
    anchors,
    objects: { bellPivot, beam },
    stats: { ...batched.userData.stats, pointLights: lights.length + 4, particles: fields.reduce((n, f) => n + f.points.geometry.attributes.position.count, 0) },
    update(t) {
      for (const { l, base, seed } of lights) l.intensity = base * (0.8 + 0.25 * wobble(t * 2.2, seed));
      P.FIRE.window.emissiveIntensity = 2.2 * (0.85 + 0.15 * wobble(t * 3, 9));
      P.FIRE.ember.emissiveIntensity = 1.6 * (0.8 + 0.2 * wobble(t * 2.4, 4));
      fields.forEach((f) => f.update(t));
    },
  };
}
