// Accessory and state library for block characters. Each entry attaches meshes to a rig
// built by character.js. Names here are the vocabulary used in characters.json.
import * as THREE from 'three';
import { std, glow } from './materials.js';
import { block, box } from './parts.js';

const metal = (c, m = 0.55, r = 0.4) => std(c, { metalness: m, roughness: r });
// +1 for a part on the rig's +x side, -1 for -x (characters face +z, so their right is -x).
const side = (obj) => Math.sign(obj.position.x) || 1;

// ---------- hair & headwear ----------
function hairBase(r, { back = 0.42, fringe = 'side' } = {}) {
  const { D, C, M, head } = r;
  const top = block(D.head + 0.05, 0.16, D.head + 0.05, M(C.hair), 0.05); top.position.y = D.head + 0.04; head.add(top);
  const bk = block(D.head + 0.05, back, 0.12, M(C.hair), 0.04); bk.position.set(0, D.head + 0.06 - back / 2, -D.head / 2 - 0.02); head.add(bk);
  for (const s of [-1, 1]) { const side = block(0.08, 0.26, D.head * 0.7, M(C.hair), 0.03); side.position.set(s * (D.head / 2 + 0.01), D.head - 0.08, -0.06); head.add(side); }
  if (fringe === 'side') { const f = block(0.36, 0.1, 0.08, M(C.hair), 0.03); f.position.set(-0.11, D.head - 0.04, D.head / 2 + 0.01); head.add(f); }
  if (fringe === 'center') for (const s of [-1, 1]) { const f = block(0.27, 0.09, 0.08, M(C.hair), 0.03); f.position.set(s * 0.16, D.head - 0.03, D.head / 2 + 0.01); f.rotation.z = s * 0.12; head.add(f); }
}

export const ACCESSORIES = {
  hair_short: (r) => hairBase(r),

  pink_ribbon: (r) => {
    const { D, head } = r;
    const ribbon = std('#ff5ca8', { roughness: 0.48 });
    const knot = block(0.16, 0.14, 0.12, ribbon, 0.04); knot.position.set(0.24, D.head + 0.08, -0.02); head.add(knot);
    for (const s of [-1, 1]) {
      const loop = block(0.18, 0.13, 0.07, ribbon, 0.05);
      loop.position.set(0.24 + s * 0.14, D.head + 0.1, -0.015); loop.rotation.z = s * 0.42; head.add(loop);
    }
    const tail = block(0.11, 0.24, 0.06, ribbon, 0.02); tail.position.set(0.26, D.head - 0.06, -0.005); tail.rotation.z = -0.18; head.add(tail);
  },

  hair_face_frame: (r) => {
    const { D, C, M, head } = r;
    for (const s of [-1, 1]) {
      const strand = block(0.085, 0.32, 0.11, M(C.hair), 0.04);
      strand.position.set(s * 0.31, 0.08, D.head / 2 + 0.015); strand.rotation.z = -s * 0.1; head.add(strand);
    }
  },

  aesthetic_cardigan: (r) => {
    const { D, C, M, body, shoulderY } = r;
    const cream = std('#f2eadb');
    for (const s of [-1, 1]) {
      const collar = block(0.18, 0.12, 0.07, cream, 0.025);
      collar.position.set(s * 0.11, shoulderY - 0.05, D.torsoD / 2 + 0.035); collar.rotation.z = s * 0.3; body.add(collar);
    }
    for (let i = 0; i < 3; i++) {
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std('#f1cf6c'));
      button.position.set(0.03, r.hipY + D.torsoH * 0.68 - i * 0.16, D.torsoD / 2 + 0.038); body.add(button);
    }
    const flower = new THREE.Group();
    const petalMat = std('#fff7df'), centerMat = std('#efc34c');
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.035), petalMat);
      petal.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0); petal.rotation.z = a; flower.add(petal);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), centerMat); flower.add(center);
    flower.position.set(-D.torsoW * 0.28, r.hipY + D.torsoH * 0.7, D.torsoD / 2 + 0.075); body.add(flower);
  },

  soft_smile: (r) => {
    const { D, head, faceZ } = r;
    r.mouth.visible = false;
    const blush = std('#e58f9c', { transparent: true, opacity: 0.62, roughness: 1 });
    for (const s of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.018), blush);
      cheek.position.set(s * 0.21, D.head * 0.34, faceZ + 0.018); head.add(cheek);
    }
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.105, D.head * 0.27, faceZ + 0.022),
      new THREE.Vector3(-0.05, D.head * 0.22, faceZ + 0.025),
      new THREE.Vector3(0, D.head * 0.205, faceZ + 0.026),
      new THREE.Vector3(0.05, D.head * 0.22, faceZ + 0.025),
      new THREE.Vector3(0.105, D.head * 0.27, faceZ + 0.022),
    ]);
    const smile = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 6, false), std('#8f4651'));
    head.add(smile);
    r.pulses.push(() => { smile.scale.y = 1 + (r.pose?.talk || 0) * 2.2; });
  },

  hair_ponytail: (r) => {
    hairBase(r, { back: 0.34 });
    const { D, C, M, head } = r;
    const tie = block(0.15, 0.13, 0.12, M(C.hair), 0.03); tie.position.set(0, D.head * 0.78, -D.head / 2 - 0.12); head.add(tie);
    const band = block(0.17, 0.04, 0.14, M('#6b4423'), 0.01); band.position.copy(tie.position); band.position.z -= 0.01; head.add(band);
    const tail = block(0.12, 0.34, 0.11, M(C.hair), 0.03); tail.position.set(0, D.head * 0.5, -D.head / 2 - 0.17); tail.rotation.x = 0.25; head.add(tail);
  },

  hair_long_braid: (r) => {
    hairBase(r, { back: 0.5, fringe: 'center' });
    const { D, C, M, head } = r;
    for (let i = 0; i < 5; i++) {
      const s = 0.15 - i * 0.012;
      const link = block(s, 0.17, s, M(C.hair), 0.04);
      link.position.set(0, D.head * 0.15 - i * 0.16, -D.head / 2 - 0.1 - i * 0.012);
      link.rotation.y = i % 2 ? 0.35 : -0.35; head.add(link);
    }
    const tip = block(0.09, 0.08, 0.09, M(r.C.shawl || '#7a1f2b'), 0.02); tip.position.set(0, D.head * 0.15 - 5 * 0.16 + 0.07, -D.head / 2 - 0.16); head.add(tip);
  },

  lashes: (r) => {
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.02), r.M('#141010'));
      l.position.set(s * 0.18, r.D.head * 0.66, r.faceZ + 0.002); l.rotation.z = s * -0.5; r.head.add(l);
    }
  },

  helmet_dark: (r) => {
    const { D, C, M, head } = r;
    const iron = metal('#3c3f48');
    const cap = block(D.head + 0.1, 0.24, D.head + 0.1, iron, 0.05); cap.position.y = D.head - 0.02; head.add(cap);
    const back = block(D.head + 0.1, D.head * 0.85, 0.09, iron, 0.03); back.position.set(0, D.head * 0.52, -D.head / 2 - 0.04); head.add(back);
    for (const s of [-1, 1]) { const cheek = block(0.09, D.head * 0.78, D.head * 0.75, iron, 0.03); cheek.position.set(s * (D.head / 2 + 0.04), D.head * 0.5, 0.02); head.add(cheek); }
    const nose = box(0.07, 0.3, 0.07, iron); nose.position.set(0, D.head * 0.5, D.head / 2 + 0.04); head.add(nose);
    const band = block(D.head + 0.13, 0.05, D.head + 0.13, metal(C.trim || '#8c6a2f', 0.7, 0.35), 0.01); band.position.y = D.head * 0.78; head.add(band);
    const crest = block(0.08, 0.14, D.head + 0.16, metal(C.trim || '#8c6a2f', 0.7, 0.35), 0.02); crest.position.y = D.head + 0.15; head.add(crest);
  },

  helmet_closed: (r) => {
    const { D, head } = r;
    const iron = metal('#3c3f48', 0.5, 0.5);
    const helm = block(D.head + 0.07, D.head + 0.07, D.head + 0.07, iron, 0.07); helm.position.y = D.head / 2 + 0.02; head.add(helm);
    const slit = box(0.42, 0.07, 0.02, std('#060606')); slit.position.set(0, D.head * 0.58, D.head / 2 + 0.04); head.add(slit);
    const vert = box(0.07, 0.22, 0.02, std('#060606')); vert.position.set(0, D.head * 0.42, D.head / 2 + 0.04); head.add(vert);
    const ridge = block(0.07, 0.1, D.head + 0.1, iron, 0.02); ridge.position.y = D.head + 0.09; head.add(ridge);
  },

  crown_silhouette: (r) => {
    const { D, M, head } = r;
    const band = block(D.head + 0.06, 0.1, D.head + 0.06, M('#000'), 0.02); band.position.y = D.head + 0.07; head.add(band);
    for (let i = 0; i < 5; i++) {
      const x = -0.24 + i * 0.12, h = i === 2 ? 0.26 : i % 2 ? 0.14 : 0.2;
      const p = box(0.07, h, 0.07, M('#000')); p.position.set(x, D.head + 0.12 + h / 2, D.head / 2 + 0.03); head.add(p);
    }
  },

  // ---------- body armour & clothing ----------
  leather_chestplate: (r) => {
    const { D, C, M, body, hipY } = r;
    const plate = block(D.torsoW + 0.05, D.torsoH * 0.55, D.torsoD + 0.07, M(C.armour), 0.05);
    plate.position.y = hipY + D.torsoH * 0.66; body.add(plate); r.chestplate = plate;
    const strap = box(0.08, D.torsoH * 1.05, 0.02, M(C.wristGuards || C.armour)); strap.position.set(0, hipY + D.torsoH * 0.5, D.torsoD / 2 + 0.045);
    strap.rotation.z = 0.62; body.add(strap);
  },

  shoulder_pads: (r) => {
    const { D, C, M } = r;
    r.pads = [r.armL, r.armR].map((arm) => {
      const p = block(D.armW + 0.1, 0.13, D.armW + 0.1, M(C.armour), 0.04);
      p.position.set(0, 0.04, 0); p.rotation.z = -0.15 * side(arm); arm.add(p); return p;
    });
  },

  wrist_guards: (r) => {
    const { D, C, M } = r;
    r.wrists = [r.armL, r.armR].map((arm) => { const w = block(D.armW + 0.01, 0.17, D.armW + 0.01, M(C.wristGuards), 0.03); w.position.y = -D.armH + 0.22; arm.add(w); return w; });
  },

  long_tunic: (r) => {
    const { D, C, M, body, hipY } = r;
    for (const z of [1, -1]) {
      const panel = block(D.torsoW * 0.94, 0.42, 0.05, M(C.shirt), 0.02);
      panel.position.set(0, hipY - 0.16, z * (D.torsoD / 2 + 0.01)); body.add(panel);
    }
    const hem = block(D.torsoW * 0.96, 0.05, 0.06, M(C.jewellery || C.shirt), 0.01); hem.position.set(0, hipY - 0.35, D.torsoD / 2 + 0.015); body.add(hem);
  },

  maroon_shawl: (r) => {
    const { D, C, M, body, shoulderY } = r;
    const top = block(D.torsoW + 0.1, 0.1, D.torsoD + 0.1, M(C.shawl), 0.03); top.position.y = shoulderY + 0.06; body.add(top);
    const sash = box(0.2, D.torsoH * 0.95, 0.04, M(C.shawl)); sash.position.set(0.05, r.hipY + D.torsoH * 0.5, D.torsoD / 2 + 0.03); sash.rotation.z = -0.5; body.add(sash);
    const back = block(D.torsoW * 0.9, D.torsoH * 0.9, 0.05, M(C.shawl), 0.02); back.position.set(0, shoulderY - D.torsoH * 0.4, -D.torsoD / 2 - 0.035); body.add(back);
  },

  copper_jewellery: (r) => {
    const { D, C, head, body } = r;
    const cu = metal(C.jewellery, 0.7, 0.3);
    const neck = box(0.3, 0.035, 0.03, cu); neck.position.set(0, r.neckY - 0.08, D.torsoD / 2 + 0.06); body.add(neck);
    const pend = box(0.06, 0.07, 0.03, cu); pend.position.set(0, r.neckY - 0.14, D.torsoD / 2 + 0.06); body.add(pend);
    for (const arm of [r.armL, r.armR]) { const b = block(D.armW + 0.02, 0.05, D.armW + 0.02, cu, 0.01); b.position.y = -D.armH + 0.12; arm.add(b); }
    for (const s of [-1, 1]) { const e = box(0.04, 0.07, 0.04, cu); e.position.set(s * (D.head / 2 + 0.025), D.head * 0.38, 0.02); head.add(e); }
  },

  copper_token: (r) => {
    const { D, C, body, hipY } = r;
    const mat = new THREE.MeshStandardMaterial({ color: C.jewellery || '#c27c3e', metalness: 0.75, roughness: 0.3, emissive: '#ffb52e', emissiveIntensity: 0 });
    const token = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 8), mat);
    token.rotation.x = Math.PI / 2; token.position.set(D.torsoW * 0.3, hipY - 0.02, D.torsoD / 2 + 0.08); token.castShadow = true;
    const cord = box(0.015, 0.1, 0.015, std('#5a3a24')); cord.position.set(D.torsoW * 0.3, hipY + 0.05, D.torsoD / 2 + 0.07);
    body.add(token, cord); r.token = token;
  },

  token_glow: (r) => {
    if (!r.token) throw new Error('token_glow needs copper_token');
    const mat = r.token.material;
    r.pulses.push((t) => { mat.emissiveIntensity = 1.6 + Math.sin(t * 4) * 0.6; });
  },

  iron_armour: (r) => {
    const { D, body, hipY } = r;
    const iron = metal('#3c3f48');
    const chest = block(D.torsoW + 0.07, D.torsoH * 0.72, D.torsoD + 0.09, iron, 0.05); chest.position.y = hipY + D.torsoH * 0.62; body.add(chest); r.chestplate = chest;
    r.pads = [r.armL, r.armR].map((arm) => {
      const g = new THREE.Group(); arm.add(g);
      const p1 = block(D.armW + 0.2, 0.17, D.armW + 0.2, iron, 0.04); p1.position.y = 0.06; g.add(p1);
      const p2 = block(D.armW + 0.16, 0.12, D.armW + 0.16, iron, 0.03); p2.position.set(side(arm) * 0.04, -0.07, 0); g.add(p2);
      g.rotation.z = -0.12 * side(arm); return g;
    });
    for (const x of [-1, 1]) for (const z of [1, -1]) {
      const t = block(D.torsoW * 0.44, 0.32, 0.05, iron, 0.02); t.position.set(x * D.torsoW * 0.24, hipY - 0.14, z * (D.torsoD / 2 + 0.03)); body.add(t);
    }
    for (const arm of [r.armL, r.armR]) { const g = block(D.armW + 0.03, 0.3, D.armW + 0.03, iron, 0.03); g.position.y = -D.armH + 0.2; arm.add(g); }
  },

  bronze_trim: (r) => {
    const { D, C, body, hipY } = r;
    const br = metal(C.trim || '#8c6a2f', 0.75, 0.3);
    for (const y of [hipY + D.torsoH * 0.97, hipY + D.torsoH * 0.27]) { const t = block(D.torsoW + 0.1, 0.045, D.torsoD + 0.11, br, 0.01); t.position.y = y; body.add(t); }
    for (const pad of r.pads || []) { const t = block(D.armW + 0.22, 0.04, D.armW + 0.22, br, 0.01); t.position.y = -0.01; pad.add(t); }
  },

  // Original sigil: a broken square ring pierced by a downward fang.
  chest_symbol: (r) => {
    const { D, C, body, hipY } = r;
    const z = D.torsoD / 2 + 0.055, cy = hipY + D.torsoH * 0.66;
    const black = std(C.chestSymbol || '#050505', { roughness: 0.6 });
    // Keep red emissive below ~1.5: brighter values tone-map toward orange/white and lose the "corruption red".
    const glowMat = new THREE.MeshStandardMaterial({ color: '#200303', emissive: C.chestSymbolGlow || '#ff2a1a', emissiveIntensity: 1.0 });
    const g = new THREE.Group(); g.position.set(0, cy, z); body.add(g);
    const parts = [[0, 0.16, 0.34, 0.05], [-0.15, 0, 0.05, 0.3], [0.15, 0.03, 0.05, 0.24], [-0.06, -0.16, 0.22, 0.05]];
    for (const [x, y, w, h] of parts) {
      const rim = box(w + 0.035, h + 0.035, 0.012, glowMat); rim.position.set(x, y, 0); g.add(rim);
      const p = box(w, h, 0.02, black); p.position.set(x, y, 0.008); g.add(p);
    }
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 4), black); fang.rotation.z = Math.PI; fang.position.set(0, -0.02, 0.012); g.add(fang);
    const fangRim = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 4), glowMat); fangRim.rotation.z = Math.PI; fangRim.position.set(0, -0.02, 0); g.add(fangRim);
    r.symbolGlow = glowMat; r.symbolBase = 1.0;
    r.pulses.push((t) => { glowMat.emissiveIntensity = r.symbolBase * (0.8 + 0.2 * Math.sin(t * 2.2)); });
  },

  chest_symbol_bright: (r) => { if (!r.symbolGlow) throw new Error('chest_symbol_bright needs chest_symbol'); r.symbolBase = 1.8; },
  corruption_leaving: (r) => { if (r.symbolGlow) r.symbolBase = 0.15; },

  armour_spikes: (r) => {
    const spikeMat = metal('#141416', 0.6, 0.35);
    const spike = (parent, x, y, z, rx, rz, h = 0.3) => {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.06, h, 4), spikeMat);
      s.position.set(x, y, z); s.rotation.set(rx, 0, rz); s.castShadow = true; parent.add(s);
    };
    (r.pads || []).forEach((pad) => { const sx = side(pad.parent); for (let k = 0; k < 3; k++) spike(pad, sx * 0.06, 0.18, -0.12 + k * 0.12, 0, sx * -0.5, 0.32 - k * 0.04); });
    const { D, hipY, body } = r;
    for (let k = 0; k < 4; k++) spike(body, (k % 2 ? 0.14 : -0.14), hipY + D.torsoH * (0.85 - k * 0.15), -D.torsoD / 2 - 0.08, -Math.PI / 2, 0, 0.26);
    for (const arm of [r.armL, r.armR]) for (let k = 0; k < 2; k++) spike(arm, 0, -D.armH + 0.25 - k * 0.12, -D.armW / 2 - 0.05, -Math.PI / 2, 0, 0.18);
  },

  chains: (r) => {
    const iron = metal('#3a3b40', 0.7, 0.45);
    const geo = new THREE.TorusGeometry(0.05, 0.016, 6, 10);
    for (const arm of [r.armL, r.armR]) {
      for (let i = 0; i < 6; i++) {
        const l = new THREE.Mesh(geo, iron); l.castShadow = true;
        l.position.set(0, -r.D.armH + 0.12 - i * 0.075, r.D.armW / 2 + 0.03); l.rotation.y = i % 2 ? Math.PI / 2 : 0;
        arm.add(l);
      }
    }
  },

  // ---------- weapons ----------
  sword_steel: (r) => {
    const g = new THREE.Group();
    const steel = metal('#b8bcc4', 0.85, 0.25);
    const grip = box(0.06, 0.24, 0.06, std('#4a3020')); g.add(grip);
    const pommel = box(0.08, 0.06, 0.08, metal('#6b6f78')); pommel.position.y = -0.14; g.add(pommel);
    const guard = block(0.28, 0.05, 0.08, metal('#6b6f78'), 0.015); guard.position.y = 0.14; g.add(guard);
    const blade = box(0.09, 0.95, 0.025, steel); blade.position.y = 0.64; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.12, 4), steel); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.28; tip.position.y = 1.17; g.add(tip);
    g.rotation.x = Math.PI / 2 + 0.35; r.handR.add(g); r.weapon = g; r.blade = [blade, tip];
  },

  sword_heavy_dark: (r) => {
    const g = new THREE.Group();
    const dark = metal('#2a2a2e', 0.75, 0.3);
    const grip = box(0.07, 0.32, 0.07, std('#1a1412')); g.add(grip);
    const guard = block(0.44, 0.07, 0.1, metal(r.C.trim || '#8c6a2f', 0.7, 0.35), 0.02); guard.position.y = 0.18; g.add(guard);
    for (const s of [-1, 1]) { const prong = box(0.06, 0.12, 0.06, metal(r.C.trim || '#8c6a2f', 0.7, 0.35)); prong.position.set(s * 0.2, 0.1, 0); g.add(prong); }
    const blade = box(0.17, 1.25, 0.04, dark); blade.position.y = 0.84; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), dark); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.33; tip.position.y = 1.56; g.add(tip);
    g.rotation.x = Math.PI / 2 + 0.55; r.handR.add(g); r.weapon = g; r.blade = [blade, tip];
  },

  weapon_sword_or_spear: (r, opts) => {
    if ((opts.variant ?? 0) % 2 === 0) return ACCESSORIES.sword_steel(r);
    const g = new THREE.Group();
    const shaft = box(0.05, 2.0, 0.05, std('#3b2a1e')); shaft.position.y = 0.3; g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 4), metal('#2a2a2e')); head.position.y = 1.43; g.add(head);
    r.handR.add(g); r.weapon = g;
  },

  // ---------- story states ----------
  light_injuries: (r) => {
    const cut = std('#7a2a24', { roughness: 0.9 });
    const c1 = box(0.12, 0.02, 0.01, cut); c1.position.set(0.17, r.D.head * 0.42, r.faceZ + 0.003); c1.rotation.z = 0.5; r.head.add(c1);
    const c2 = box(0.1, 0.02, 0.01, cut); c2.position.set(0, -0.45, r.D.armW / 2 - 0.005); c2.rotation.z = -0.4; r.armL.add(c2);
  },

  damaged_armour: (r) => {
    if (!r.chestplate) throw new Error('damaged_armour needs a chestplate');
    const gash = std('#2a1a10', { roughness: 1 });
    for (const [x, y, rz] of [[-0.12, 0.08, 0.7], [0.1, -0.06, 0.6]]) {
      const g = box(0.26, 0.03, 0.01, gash); g.position.set(x, y, (r.D.torsoD + 0.07) / 2 + 0.006); g.rotation.z = rz; r.chestplate.add(g);
    }
    if (r.pads) r.pads[0].visible = false;
  },

  torn_right_sleeve: (r) => {
    const { D, C, M } = r;
    r.sleeveR.scale.y = 0.45; r.sleeveR.position.y = -0.065;
    const upper = block(D.armW - 0.03, 0.2, D.armW - 0.03, M(C.skin)); upper.position.y = -0.2; r.armR.add(upper);
    for (const x of [-0.08, 0.06]) { const rag = box(0.07, 0.07, 0.02, M(C.shirt)); rag.position.set(x, -0.17, D.armW / 2); rag.rotation.z = 0.6; r.armR.add(rag); }
    if (r.wrists) r.wrists[1].visible = false;
  },

  corruption_mark_small: (r) => addMark(r, 0.45),
  corruption_mark_spreading: (r) => addMark(r, 1.0),

  sword_golden_flame: (r) => {
    if (!r.blade) throw new Error('sword_golden_flame needs a sword');
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb52e', emissiveIntensity: 2.2, metalness: 0.4, roughness: 0.3 });
    r.blade.forEach((m) => (m.material = bladeMat));
    const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb52e').multiplyScalar(3), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
    const flames = [];
    for (let i = 0; i < 9; i++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), flameMat);
      f.userData = { y: 0.25 + i * 0.11, ph: i * 1.7 }; r.weapon.add(f); flames.push(f);
    }
    r.pulses.push((t) => {
      bladeMat.emissiveIntensity = 2 + Math.sin(t * 7) * 0.4;
      for (const f of flames) {
        const u = ((t * 1.6 + f.userData.ph) % 1);
        f.position.set(Math.sin(f.userData.ph + t * 5) * 0.08, f.userData.y + u * 0.12, Math.cos(f.userData.ph + t * 4) * 0.05);
        f.scale.setScalar(1.2 - u); f.rotation.set(t * 3 + f.userData.ph, t * 2, 0);
      }
    });
  },
};

// Black veins on the right forearm with a dull red pulse; `extent` 0..1 grows toward the elbow.
function addMark(r, extent) {
  const { D } = r;
  const vein = std('#0a0a0c', { roughness: 0.8 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#1a0303', emissive: '#ff2a1a', emissiveIntensity: 0.8 });
  const g = new THREE.Group(); r.armR.add(g);
  const surfZ = (D.armW - 0.03) / 2 + 0.004, surfX = surfZ * side(r.armR); // outer face of the right arm
  const wristY = -D.armH + 0.1, topY = wristY + (extent >= 1 ? 0.62 : 0.3);
  const segs = extent >= 1 ? 7 : 4;
  for (let i = 0; i < segs; i++) {
    const y = wristY + (i + 0.5) * (topY - wristY) / segs;
    const w = 0.022 + (i % 3) * 0.006, len = 0.12 + (i % 2) * 0.05;
    const v = box(w, len, 0.008, vein); v.position.set(Math.sin(i * 2.1) * 0.05, y, surfZ); v.rotation.z = Math.sin(i * 1.3) * 0.6; g.add(v);
    const vs = box(0.008, len, w, vein); vs.position.set(surfX, y + 0.03, Math.cos(i * 1.7) * 0.05); vs.rotation.x = Math.sin(i * 1.1) * 0.6; g.add(vs);
  }
  const sig = new THREE.Group(); sig.position.set(0, wristY + 0.14, surfZ + 0.002); g.add(sig);
  const ring = [[0, 0.05, 0.1, 0.02], [-0.045, 0, 0.02, 0.1], [0.045, 0.01, 0.02, 0.08], [-0.015, -0.05, 0.07, 0.02]];
  for (const [x, y, w, h] of ring) { const p = box(w, h, 0.006, redMat); p.position.set(x, y, 0); sig.add(p); }
  r.markGlow = redMat;
  r.pulses.push((t) => { redMat.emissiveIntensity = (0.5 + extent * 0.6) * (0.75 + 0.25 * Math.sin(t * 3.1)); });
}
