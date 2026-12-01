// Shared geometry helpers for block-style assets (geometry is cached by size).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const geoCache = new Map();
function cached(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }

export function block(w, h, d, material, r = 0.04) {
  const rr = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const key = `rb|${[w, h, d, rr].map((x) => x.toFixed(3)).join('|')}`;
  const m = new THREE.Mesh(cached(key, () => new RoundedBoxGeometry(w, h, d, 2, rr)), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function box(w, h, d, material) {
  const key = `b|${[w, h, d].map((x) => x.toFixed(3)).join('|')}`;
  const m = new THREE.Mesh(cached(key, () => new THREE.BoxGeometry(w, h, d)), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
