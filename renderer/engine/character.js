// Data-driven block-style humanoid. Look comes entirely from a character definition
// (colours, body type, scale, accessories, state). Pose comes from timeline.evalCharacter.
import * as THREE from 'three';
import { std, glow } from './materials.js';
import { block } from './parts.js';
import { ACCESSORIES } from './accessories.js';

// Body types fix proportions per asset so identity stays consistent across episodes.
export const BODY_TYPES = {
  blocky_humanoid: { legH: 0.8, legW: 0.36, torsoH: 0.85, torsoW: 0.82, torsoD: 0.42, armH: 0.78, armW: 0.3, head: 0.62 },
  blocky_humanoid_heavy: { legH: 0.82, legW: 0.42, torsoH: 0.9, torsoW: 1.0, torsoD: 0.52, armH: 0.8, armW: 0.36, head: 0.6 },
};

const HAIR = (f) => f.startsWith('hair_') || f.startsWith('helmet_') || f === 'crown_silhouette';

/**
 * @param def   character definition (characters.json entry or legacy POC entry)
 * @param opts  { state: string, variant: number }
 */
export function buildCharacter(def, opts = {}) {
  const D = BODY_TYPES[def.body || 'blocky_humanoid'];
  if (!D) throw new Error(`Unknown body type: ${def.body}`);
  const variant = def.variants ? def.variants[(opts.variant ?? 0) % def.variants.length] : null;
  const C = { eyes: '#141414', shoes: '#1c1c1c', ...(def.colors || {}), ...(variant || {}) };
  const features = [...(def.accessories || []), ...((def.states && opts.state && def.states[opts.state]) || [])];
  if (def.states && opts.state && !def.states[opts.state]) throw new Error(`${def.id}: unknown state "${opts.state}"`);
  if (!features.some(HAIR)) features.unshift('hair_short');

  const silhouette = def.role === 'silhouette';
  const M = silhouette ? () => std('#000000', { roughness: 1 }) : (c, o) => std(c, o);

  const root = new THREE.Group(); root.name = def.id;
  const body = new THREE.Group(); root.add(body);
  root.scale.setScalar(def.scale || 1);
  const hipY = D.legH;

  const mkLeg = (x) => {
    const g = new THREE.Group(); g.position.set(x, hipY, 0);
    const leg = block(D.legW, D.legH - 0.12, D.legW, M(C.pants)); leg.position.y = -(D.legH - 0.12) / 2; g.add(leg);
    const shoe = block(D.legW + 0.02, 0.14, D.legW + 0.08, M(C.shoes), 0.03); shoe.position.set(0, -D.legH + 0.07, 0.03); g.add(shoe);
    body.add(g); return g;
  };
  const legL = mkLeg(D.legW * 0.56), legR = mkLeg(-D.legW * 0.56);

  const torso = block(D.torsoW, D.torsoH, D.torsoD, M(C.shirt), 0.05);
  torso.position.y = hipY + D.torsoH / 2; body.add(torso);
  const belt = block(D.torsoW + 0.02, 0.08, D.torsoD + 0.02, M(C.belt || C.pants), 0.02);
  belt.position.y = hipY + 0.06; body.add(belt);

  const shoulderY = hipY + D.torsoH - 0.08;
  const mkArm = (x) => {
    const g = new THREE.Group(); g.position.set(x, shoulderY, 0);
    const sleeve = block(D.armW, 0.34, D.armW, M(C.shirt)); sleeve.position.y = -0.14; g.add(sleeve);
    const lower = block(D.armW - 0.03, D.armH - 0.3, D.armW - 0.03, M(C.skin)); lower.position.y = -0.3 - (D.armH - 0.3) / 2 + 0.02; g.add(lower);
    const hand = new THREE.Group(); hand.position.y = -D.armH + 0.06; g.add(hand);
    body.add(g); return { g, sleeve, lower, hand };
  };
  // Characters face +z, so their own right side is -x.
  const ax = D.torsoW / 2 + D.armW / 2 + 0.01;
  const L = mkArm(ax), R = mkArm(-ax);

  const neckY = hipY + D.torsoH;
  const head = new THREE.Group(); head.position.y = neckY; body.add(head);
  const skull = block(D.head, D.head, D.head, M(C.skin), 0.08); skull.position.y = D.head / 2 + 0.02; head.add(skull);

  // Face. Characters with closed helmets get glowing eyes and no mouth/brows.
  const helmeted = features.some((f) => f === 'helmet_dark' || f === 'helmet_closed');
  const faceZ = D.head / 2 + 0.005;
  const eyeMat = silhouette ? M('#000') : helmeted ? glow(C.eyes, 1.3) : std(C.eyes, { roughness: 0.3 });
  const mkEye = (x) => { const e = new THREE.Mesh(new THREE.BoxGeometry(helmeted ? 0.12 : 0.085, helmeted ? 0.05 : 0.13, 0.02), eyeMat); e.position.set(x, D.head * 0.58, faceZ + (helmeted ? 0.04 : 0)); head.add(e); return e; };
  const eyeL = mkEye(-0.13), eyeR = mkEye(0.13);
  const brows = helmeted ? [] : [-0.13, 0.13].map((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.02), M(C.hair || '#222')); b.position.set(x, D.head * 0.74, faceZ); head.add(b); return b; });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), M('#5a2a22'));
  mouth.position.set(0, D.head * 0.3, faceZ); mouth.visible = !helmeted; head.add(mouth);

  const rig = {
    def, D, C, M, features, root, body, legL, legR, torso, head, skull, eyeL, eyeR, brows, mouth,
    armL: L.g, armR: R.g, sleeveL: L.sleeve, sleeveR: R.sleeve, lowerL: L.lower, lowerR: R.lower, handL: L.hand, handR: R.hand,
    hipY, shoulderY, neckY, faceZ, pulses: [],
  };

  for (const f of features) {
    const fn = ACCESSORIES[f];
    if (!fn) throw new Error(`${def.id}: unknown accessory/state "${f}"`);
    fn(rig, opts);
  }

  // Apply an evaluated character state (from timeline.evalCharacter).
  rig.apply = (s) => {
    const t = s.time;
    root.position.set(s.pos[0], s.pos[1], s.pos[2]);
    root.rotation.y = s.yaw;
    const sw = Math.sin(s.phase) * s.walk;
    legL.rotation.x = sw * 0.65; legR.rotation.x = -sw * 0.65;
    const idleSway = Math.sin(t * 1.7) * 0.04 * (1 - s.walk);
    L.g.rotation.set(-sw * 0.55 + idleSway, 0, 0.04, 'XYZ');
    R.g.rotation.set(sw * 0.55 - idleSway, 0, -0.04, 'XYZ');
    body.position.y = Math.abs(Math.cos(s.phase)) * 0.05 * s.walk;
    body.rotation.set(0.04 * s.walk, 0, Math.sin(s.phase) * 0.025 * s.walk);
    torso.scale.set(1, 1 + Math.sin(t * 2.3) * 0.012, 1);
    head.rotation.set(s.talk * 0.06 * Math.sin(t * 9) - 0.02, s.headYaw, 0);
    mouth.scale.set(1 - s.talk * 0.3, 1 + s.talk * 3.2, 1);
    const blink = ((t + 1.4) % 3.1) < 0.11 && !helmeted ? 0.12 : 1;
    if (s.react > 0) {
      const r = s.react;
      body.rotation.x += -0.22 * r;
      body.position.y += 0.1 * r * Math.max(0, 1 - s.react * 0.2);
      L.g.rotation.set(-1.9 * r, 0, 0.55 * r, 'XYZ');
      R.g.rotation.set(-1.9 * r, 0, -0.55 * r, 'XYZ');
      head.rotation.x += -0.12 * r;
      mouth.scale.set(0.55, 1 + 4.5 * r, 1);
      brows.forEach((b) => (b.position.y = D.head * 0.74 + 0.04 * r));
    } else brows.forEach((b) => (b.position.y = D.head * 0.74));
    const es = 1 + s.react * 0.35;
    eyeL.scale.set(es, blink * es, 1); eyeR.scale.set(es, blink * es, 1);
    for (const p of rig.pulses) p(t);
  };
  rig.apply({ pos: [0, 0, 0], yaw: 0, walk: 0, phase: 0, headYaw: 0, talk: 0, react: 0, time: 0 });
  return rig;
}
