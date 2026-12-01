// Procedural block-style humanoid (temporary, original design) and its pose rig.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.0, ...extra });

function block(w, h, d, material, r = 0.04) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Dimensions are fixed per asset so identity stays consistent across episodes.
const DIM = { legH: 0.8, legW: 0.36, torsoH: 0.85, torsoW: 0.82, torsoD: 0.42, armH: 0.78, armW: 0.3, head: 0.62 };

export function buildCharacter(def) {
  const c = def.colors;
  const M = {
    skin: mat(c.skin), hair: mat(c.hair), shirt: mat(c.shirt), pants: mat(c.pants),
    shoes: mat(c.shoes), eyes: mat(c.eyes, { roughness: 0.3 }), mouth: mat('#5a2a22'),
  };
  const root = new THREE.Group(); root.name = def.id;
  const body = new THREE.Group(); root.add(body);
  const hipY = DIM.legH;

  const mkLeg = (x) => {
    const g = new THREE.Group(); g.position.set(x, hipY, 0);
    const leg = block(DIM.legW, DIM.legH - 0.12, DIM.legW, M.pants); leg.position.y = -(DIM.legH - 0.12) / 2; g.add(leg);
    const shoe = block(DIM.legW + 0.02, 0.14, DIM.legW + 0.08, M.shoes, 0.03); shoe.position.set(0, -DIM.legH + 0.07, 0.03); g.add(shoe);
    body.add(g); return g;
  };
  const legL = mkLeg(-0.2), legR = mkLeg(0.2);

  const torso = block(DIM.torsoW, DIM.torsoH, DIM.torsoD, M.shirt, 0.05);
  torso.position.y = hipY + DIM.torsoH / 2; body.add(torso);
  const belt = block(DIM.torsoW + 0.02, 0.08, DIM.torsoD + 0.02, M.pants, 0.02);
  belt.position.y = hipY + 0.06; body.add(belt);

  const shoulderY = hipY + DIM.torsoH - 0.08;
  const mkArm = (x) => {
    const g = new THREE.Group(); g.position.set(x, shoulderY, 0);
    const sleeve = block(DIM.armW, 0.34, DIM.armW, M.shirt); sleeve.position.y = -0.14; g.add(sleeve);
    const arm = block(DIM.armW - 0.03, DIM.armH - 0.3, DIM.armW - 0.03, M.skin); arm.position.y = -0.3 - (DIM.armH - 0.3) / 2 + 0.02; g.add(arm);
    body.add(g); return g;
  };
  const armL = mkArm(-(DIM.torsoW / 2 + DIM.armW / 2 + 0.01)), armR = mkArm(DIM.torsoW / 2 + DIM.armW / 2 + 0.01);

  const neckY = hipY + DIM.torsoH;
  const head = new THREE.Group(); head.position.y = neckY; body.add(head);
  const skull = block(DIM.head, DIM.head, DIM.head, M.skin, 0.08); skull.position.y = DIM.head / 2 + 0.02; head.add(skull);
  const hairTop = block(DIM.head + 0.05, 0.16, DIM.head + 0.05, M.hair, 0.05); hairTop.position.y = DIM.head + 0.04; head.add(hairTop);
  const hairBack = block(DIM.head + 0.05, 0.42, 0.12, M.hair, 0.04); hairBack.position.set(0, DIM.head - 0.12, -DIM.head / 2 - 0.02); head.add(hairBack);
  const fringe = block(0.36, 0.1, 0.08, M.hair, 0.03); fringe.position.set(-0.11, DIM.head - 0.04, DIM.head / 2 + 0.01); head.add(fringe);

  const faceZ = DIM.head / 2 + 0.005;
  const mkEye = (x) => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.13, 0.02), M.eyes); e.position.set(x, DIM.head * 0.58, faceZ); head.add(e); return e; };
  const eyeL = mkEye(-0.13), eyeR = mkEye(0.13);
  const brows = [-0.13, 0.13].map((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.02), M.hair); b.position.set(x, DIM.head * 0.74, faceZ); head.add(b); return b; });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), M.mouth);
  mouth.position.set(0, DIM.head * 0.3, faceZ); head.add(mouth);

  const rig = { root, body, legL, legR, armL, armR, head, eyeL, eyeR, brows, mouth, torso };

  // Apply an evaluated character state (from timeline.evalCharacter).
  rig.apply = (s) => {
    const t = s.time;
    root.position.set(s.pos[0], s.pos[1], s.pos[2]);
    root.rotation.y = s.yaw;

    const sw = Math.sin(s.phase) * s.walk;
    legL.rotation.x = sw * 0.65; legR.rotation.x = -sw * 0.65;
    const idleSway = Math.sin(t * 1.7) * 0.04 * (1 - s.walk);
    armL.rotation.set(-sw * 0.55 + idleSway, 0, -0.04, 'XYZ');
    armR.rotation.set(sw * 0.55 - idleSway, 0, 0.04, 'XYZ');
    body.position.y = Math.abs(Math.cos(s.phase)) * 0.05 * s.walk;
    body.rotation.set(0.04 * s.walk, 0, Math.sin(s.phase) * 0.025 * s.walk);
    torso.scale.set(1, 1 + Math.sin(t * 2.3) * 0.012, 1);

    head.rotation.set(s.talk * 0.06 * Math.sin(t * 9) - 0.02, s.headYaw, 0);
    mouth.scale.set(1 - s.talk * 0.3, 1 + s.talk * 3.2, 1);

    // Deterministic blink roughly every 3.1 s.
    const blink = ((t + 1.4) % 3.1) < 0.11 ? 0.12 : 1;

    if (s.react > 0) {
      const r = s.react;
      body.rotation.x += -0.22 * r;
      body.position.y += 0.1 * r * Math.max(0, 1 - s.react * 0.2);
      armL.rotation.set(-1.9 * r, 0, -0.55 * r, 'XYZ');
      armR.rotation.set(-1.9 * r, 0, 0.55 * r, 'XYZ');
      head.rotation.x += -0.12 * r;
      mouth.scale.set(0.55, 1 + 4.5 * r, 1);
      brows.forEach((b) => (b.position.y = DIM.head * 0.74 + 0.04 * r));
    } else brows.forEach((b) => (b.position.y = DIM.head * 0.74));
    const eyeScale = 1 + s.react * 0.35;
    eyeL.scale.set(eyeScale, blink * eyeScale, 1); eyeR.scale.set(eyeScale, blink * eyeScale, 1);
  };
  return rig;
}
