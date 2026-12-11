// Shared parts for stone interiors: masonry walls with openings, pillars, rune strips, sconces.
import * as THREE from 'three';
import { std } from './materials.js';
import { block, box } from './parts.js';

/** Material set for a stone palette: [base, dark, light]. */
export function stonePalette(base, dark, light) {
  return { base: std(base, { roughness: 0.95 }), dark: std(dark, { roughness: 1 }), light: std(light, { roughness: 0.95 }), all: [base, dark, light].map((c) => std(c, { roughness: 0.95 })) };
}

/**
 * Masonry wall `len` long (local x), `h` high, `t` thick, made of block courses.
 * openings: [{ x, w, h }] measured from the wall centre / floor. Returns a Group.
 */
export function masonryWall(rand, { len, h, t = 0.8, pal, course = 0.6, openings = [] }) {
  const g = new THREE.Group();
  const inOpening = (x0, x1, y0) => openings.some((o) => x1 > o.x - o.w / 2 + 0.02 && x0 < o.x + o.w / 2 - 0.02 && y0 < o.h - 0.02);
  for (let y = 0, row = 0; y < h - 0.01; y += course, row++) {
    const ch = Math.min(course, h - y);
    let x = -len / 2 + (row % 2 ? -0.4 : 0);
    while (x < len / 2) {
      const bl = 0.9 + rand() * 0.8;
      const x0 = Math.max(x, -len / 2), x1 = Math.min(x + bl, len / 2);
      if (x1 - x0 > 0.05 && !inOpening(x0, x1, y)) {
        const b = block(x1 - x0 - 0.03, ch - 0.03, t + (rand() - 0.5) * 0.08, pal.all[Math.floor(rand() * 3)], 0.03);
        b.position.set((x0 + x1) / 2, y + ch / 2, (rand() - 0.5) * 0.04); g.add(b);
      }
      x += bl;
    }
  }
  for (const o of openings) { // lintel over each opening
    if (o.h >= h - 0.05) continue;
    const l = block(o.w + 0.6, 0.45, t + 0.12, pal.dark, 0.03); l.position.set(o.x, o.h + 0.22, 0.04); g.add(l);
  }
  return g;
}

/**
 * Rectangular room centred on the origin, floor at y=0. walls: n (-z), s (+z), e (+x), w (-x).
 * openings: { n: [{x,w,h}], s: [...], ... }. Returns Group.
 */
export function room(rand, { w, d, h, pal, floorPal = pal, openings = {}, ceiling = true, t = 0.8, skip = [] }) {
  const g = new THREE.Group();
  for (let x = -w / 2; x < w / 2 - 0.01; x += 1.2) for (let z = -d / 2; z < d / 2 - 0.01; z += 1.2) {
    const tile = box(Math.min(1.17, w / 2 - x), 0.12, Math.min(1.17, d / 2 - z), floorPal.all[Math.floor(rand() * 3)]);
    tile.position.set(x + 0.6, -0.06 + (rand() - 0.5) * 0.02, z + 0.6); g.add(tile);
  }
  const mk = (side, len, pos, ry) => { if (skip.includes(side)) return; const wall = masonryWall(rand, { len, h, t, pal, openings: openings[side] || [] }); wall.position.copy(pos); wall.rotation.y = ry; g.add(wall); };
  mk('n', w + 2 * t, new THREE.Vector3(0, 0, -d / 2 - t / 2), 0);
  mk('s', w + 2 * t, new THREE.Vector3(0, 0, d / 2 + t / 2), Math.PI);
  mk('e', d, new THREE.Vector3(w / 2 + t / 2, 0, 0), -Math.PI / 2);
  mk('w', d, new THREE.Vector3(-w / 2 - t / 2, 0, 0), Math.PI / 2);
  if (ceiling) {
    const c = box(w + 2 * t, 0.6, d + 2 * t, pal.dark); c.position.y = h + 0.3; c.castShadow = false; g.add(c);
    for (let z = -d / 2 + 2; z < d / 2; z += 4) { const beam = box(w, 0.5, 0.6, pal.dark); beam.position.set(0, h - 0.25, z); g.add(beam); }
  }
  return g;
}

export function pillar(rand, { h, s = 0.7, pal, broken = 0 }) {
  const g = new THREE.Group();
  const hh = h * (1 - broken);
  const base = block(s + 0.35, 0.4, s + 0.35, pal.dark, 0.04); base.position.y = 0.2; g.add(base);
  const shaft = block(s, hh - 0.4, s, pal.base, 0.05); shaft.position.y = 0.4 + (hh - 0.4) / 2; g.add(shaft);
  for (let y = 1.2; y < hh - 0.6; y += 1.4) { const ring = box(s + 0.1, 0.12, s + 0.1, pal.light); ring.position.y = y; g.add(ring); }
  if (!broken) { const cap = block(s + 0.4, 0.35, s + 0.4, pal.light, 0.04); cap.position.y = h - 0.17; g.add(cap); }
  else for (let i = 0; i < 3; i++) { const chunk = block(s * (0.5 + rand() * 0.4), 0.5, s * 0.8, pal.base, 0.05); chunk.position.set((rand() - 0.5) * 2.5, 0.25, (rand() - 0.5) * 2.5); chunk.rotation.set(rand() * 0.5, rand() * 3, rand() * 0.5); g.add(chunk); }
  return g;
}

/** Row of small carved glyphs along local x; material is emissive so it can glow. */
export function runeStrip(rand, len, mat, { size = 0.22 } = {}) {
  const g = new THREE.Group();
  for (let x = -len / 2 + 0.3; x < len / 2 - 0.2; x += size * 2.2) {
    const k = Math.floor(rand() * 4);
    const parts = [[[0, 0, 1, 0.25], [0, 0, 0.25, 1]], [[0, 0.35, 1, 0.25], [0.37, 0, 0.25, 1]], [[0, 0, 0.25, 1], [0.75, 0, 0.25, 1], [0, 0.75, 1, 0.25]], [[0.37, 0, 0.25, 1], [0, 0, 1, 0.25], [0, 0.75, 1, 0.25]]][k];
    for (const [px, py, pw, ph] of parts) {
      const b = box(pw * size, ph * size, 0.04, mat); b.position.set(x + (px + pw / 2 - 0.5) * size, (py + ph / 2 - 0.5) * size, 0); g.add(b);
    }
  }
  return g;
}

/** Wall sconce: bracket + bowl + flame. Light is added by the location. */
export function sconce(flameMat) {
  const g = new THREE.Group();
  const iron = std('#2a2622', { metalness: 0.5, roughness: 0.5 });
  const arm = box(0.1, 0.1, 0.5, iron); arm.position.set(0, 0, 0.25); g.add(arm);
  const bowl = box(0.35, 0.18, 0.35, iron); bowl.position.set(0, 0.05, 0.5); g.add(bowl);
  const f = box(0.2, 0.28, 0.2, flameMat); f.position.set(0, 0.28, 0.5); g.add(f);
  g.userData.lightPoint = new THREE.Vector3(0, 0.5, 0.65);
  return g;
}
