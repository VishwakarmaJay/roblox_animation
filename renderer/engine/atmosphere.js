// Sky dome and ambient particles (falling ash, rising embers). All motion is a pure function of t.
import * as THREE from 'three';
import { rng } from './timeline.js';

/** Gradient sky sphere: top colour → horizon colour, optional glow band low on the horizon. */
export function skyDome({ top = '#07080c', horizon = '#1a1f2a', glow = null, glowStrength = 0 } = {}) {
  const geo = new THREE.SphereGeometry(180, 32, 16);
  const cTop = new THREE.Color(top), cHor = new THREE.Color(horizon), cGlow = glow ? new THREE.Color(glow) : null;
  const colors = [], pos = geo.attributes.position, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 180;
    c.copy(cHor).lerp(cTop, Math.min(1, Math.max(0, y * 1.6)));
    if (cGlow) c.lerp(cGlow, Math.max(0, 1 - Math.abs(y - 0.03) * 9) * glowStrength);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  return m;
}

/**
 * Particle field inside a box. dir = -1 falls (ash), +1 rises (embers).
 * Returns { points, update(t) }.
 */
export function particleField({ count, box: [x0, y0, z0, x1, y1, z1], color, size, speed, dir, sway = 0.4, seed = 1, additive = false, opacity = 1 }) {
  const rand = rng(seed);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seeds.set([x0 + rand() * (x1 - x0), rand(), z0 + rand() * (z1 - z0), rand() * 10], i * 4);
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const points = new THREE.Points(geo, mat);
  const H = y1 - y0;
  return {
    points,
    update(t) {
      for (let i = 0; i < count; i++) {
        const [x, v, z, p] = seeds.subarray(i * 4, i * 4 + 4);
        const sp = speed * (0.6 + 0.8 * ((p * 7.3) % 1));
        let u = (v + dir * t * sp / H) % 1; if (u < 0) u += 1;
        pos[i * 3] = x + Math.sin(t * 0.9 + p) * sway;
        pos[i * 3 + 1] = y0 + u * H;
        pos[i * 3 + 2] = z + Math.cos(t * 0.7 + p * 1.3) * sway;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
