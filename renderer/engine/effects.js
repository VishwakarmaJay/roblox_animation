// Effects library. Every effect is a pure function of time t (seconds, same clock as the shot),
// built from instanced voxel cubes so hundreds of particles cost one draw call and match the block style.
//
// Spec (from an episode shot): { type, start?, end?, fadeIn?, fadeOut?, at?: [x,y,z], attach?: {character, part}, seed?, ...type params }
// Returns { object, update(t) }.
import * as THREE from 'three';
import { rng, clamp, smoothstep, lerp, wobble } from './timeline.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const UNIT = new THREE.BoxGeometry(1, 1, 1);

function voxels(count, { additive = true, opacity = 1, geometry = UNIT, material } = {}) {
  const mat = material || new THREE.MeshBasicMaterial({
    color: '#ffffff', transparent: true, opacity, depthWrite: !additive && opacity >= 1,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.InstancedMesh(geometry, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  for (let i = 0; i < count; i++) mesh.setColorAt(i, _c.setRGB(0, 0, 0));
  return mesh;
}
function put(mesh, i, x, y, z, s, rx = 0, ry = 0, rz = 0) {
  _p.set(x, y, z); _s.setScalar(Math.max(s, 1e-5)); _q.setFromEuler(_e.set(rx, ry, rz));
  mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
}
function hide(mesh, i) { put(mesh, i, 0, -9999, 0, 1e-5); }
function flush(mesh) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }

/** 0..1 strength from the spec's start/end window. */
function envelope(spec, t) {
  if (spec.start === undefined && spec.end === undefined) return 1;
  const a = spec.start ?? -1e9, b = spec.end ?? 1e9;
  return smoothstep((t - a) / (spec.fadeIn ?? 0.3)) * smoothstep((b - t) / (spec.fadeOut ?? 0.4));
}
const seeds = (n, seed, k) => { const r = rng(seed); return Array.from({ length: n }, () => Array.from({ length: k }, r)); };

// ---------------------------------------------------------------------------------------------
/** Voxel fire. shape: 'disk' (radius) or 'segment' (from→to, for blades/beams). */
function fire(spec) {
  const n = spec.count ?? 48, size = spec.size ?? 0.22, height = spec.height ?? 1.6, radius = spec.radius ?? 0.45;
  const hot = new THREE.Color(spec.hot ?? '#ffd27a'), cool = new THREE.Color(spec.cool ?? '#ff3a0a'), gain = spec.gain ?? 1.8;
  const S = seeds(n, spec.seed ?? 1, 5);
  const g = new THREE.Group(); const mesh = voxels(n); g.add(mesh);
  let light = null;
  if (spec.light) { light = new THREE.PointLight(spec.lightColor ?? '#ff7a2a', 0, 0, 2); light.position.set(0, height * 0.35, 0); g.add(light); }
  const from = new THREE.Vector3(...(spec.from ?? [0, 0, 0])), to = new THREE.Vector3(...(spec.to ?? [0, 1, 0]));
  return {
    object: g,
    update(t) {
      const k = envelope(spec, t);
      for (let i = 0; i < n; i++) {
        const [a, b, ph, l, w] = S[i], life = 0.55 + 0.5 * l, u = ((t + ph * life) / life) % 1;
        let x, y, z;
        if (spec.shape === 'segment') {
          _p.lerpVectors(from, to, b); x = _p.x + Math.cos(a * 6.28) * 0.06; z = _p.z + Math.sin(a * 6.28) * 0.06; y = _p.y + u * height;
        } else {
          const rr = radius * Math.sqrt(b) * (1 - u * 0.75);
          x = Math.cos(a * 6.28) * rr + Math.sin(t * 3 + i) * 0.04 * u; z = Math.sin(a * 6.28) * rr; y = u * height;
        }
        const s = size * Math.pow(1 - u, 0.7) * (0.6 + 0.8 * w) * k;
        put(mesh, i, x, y, z, s, a * 3 + u * 2, a * 6 + u * 3, 0);
        _c.copy(hot).lerp(cool, Math.min(1, u * 1.3)).multiplyScalar(gain * (1 - u * 0.8) * k);
        mesh.setColorAt(i, _c);
      }
      flush(mesh);
      if (light) light.intensity = (spec.light === true ? 20 : spec.light) * k * (0.8 + 0.25 * wobble(t * 2.6, spec.seed ?? 1));
    },
  };
}

/** Rising, growing smoke column (normal blending). */
function smoke(spec) {
  const n = spec.count ?? 36, height = spec.height ?? 9, radius = spec.radius ?? 0.6, size = spec.size ?? 0.9;
  const wind = new THREE.Vector3(...(spec.wind ?? [0.8, 0, 0.2])), col = new THREE.Color(spec.color ?? '#2a2624');
  const S = seeds(n, spec.seed ?? 2, 5);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: spec.opacity ?? 0.55, depthWrite: false });
  const mesh = voxels(n, { material: mat });
  return {
    object: mesh,
    update(t) {
      const k = envelope(spec, t);
      for (let i = 0; i < n; i++) {
        const [a, b, ph, l, w] = S[i], life = 3.5 + 2 * l, u = ((t + ph * life) / life) % 1;
        const x = Math.cos(a * 6.28) * radius * b + wind.x * u * height * 0.35 + Math.sin(t * 0.7 + i) * 0.2 * u;
        const z = Math.sin(a * 6.28) * radius * b + wind.z * u * height * 0.35;
        const s = size * (0.4 + 1.6 * u) * (0.7 + 0.6 * w) * k * smoothstep(u / 0.12) * smoothstep((1 - u) / 0.25);
        put(mesh, i, x, u * height, z, s, a * 2 + u, a * 5 + u * 0.8, 0);
        mesh.setColorAt(i, _c.copy(col).multiplyScalar(0.8 + 0.4 * w));
      }
      flush(mesh);
    },
  };
}

/** Particles flowing from a region toward a target point along a swirl (e.g. black ash rising to the bell). */
function flow(spec) {
  const n = spec.count ?? 220, size = spec.size ?? 0.08;
  const [x0, y0, z0, x1, y1, z1] = spec.from ?? [-6, 0, -2, 6, 1, 6];
  const target = new THREE.Vector3(...(spec.target ?? [0, 8, -10])), col = new THREE.Color(spec.color ?? '#1d1a19');
  const additive = !!spec.additive, swirl = spec.swirl ?? 1.4, gain = spec.gain ?? 1;
  const S = seeds(n, spec.seed ?? 3, 6);
  const mesh = voxels(n, { additive, opacity: additive ? 1 : 0.95 });
  const start = new THREE.Vector3(), perp = new THREE.Vector3();
  return {
    object: mesh,
    update(t) {
      const k = envelope(spec, t);
      for (let i = 0; i < n; i++) {
        const [a, b, c, ph, l, w] = S[i], life = (spec.life ?? 3) * (0.7 + 0.6 * l), u = ((t + ph * life) / life) % 1;
        start.set(lerp(x0, x1, a), lerp(y0, y1, b), lerp(z0, z1, c));
        const e = u * u * (3 - 2 * u);
        _p.lerpVectors(start, target, e);
        perp.set(-(target.z - start.z), 0, target.x - start.x).normalize();
        const sw = Math.sin(u * Math.PI) * swirl * (0.5 + w);
        _p.addScaledVector(perp, Math.sin(u * 6 + ph * 6) * sw); _p.y += Math.sin(u * Math.PI) * 1.5 * w;
        const vis = k * smoothstep(u / 0.1) * smoothstep((1 - u) / 0.15);
        put(mesh, i, _p.x, _p.y, _p.z, size * (0.6 + 0.8 * w) * vis, u * 4 + a, u * 3 + b, 0);
        mesh.setColorAt(i, _c.copy(col).multiplyScalar(additive ? gain * vis : 1));
      }
      flush(mesh);
    },
  };
}

/** Glowing motes travelling along one or more polylines (e.g. the King's Harvest channels). */
function stream(spec) {
  const paths = (spec.paths ?? [[[0, 0, 0], [0, 2, 0]]]).map((pts) => {
    const v = pts.map((p) => new THREE.Vector3(...p)); const segs = []; let len = 0;
    for (let i = 0; i < v.length - 1; i++) { const d = v[i].distanceTo(v[i + 1]); segs.push([v[i], v[i + 1], len, d]); len += d; }
    return { segs, len };
  });
  const per = spec.perPath ?? 14, n = per * paths.length, size = spec.size ?? 0.09, speed = spec.speed ?? 1.6;
  const col = new THREE.Color(spec.color ?? '#ffb52e'), gain = spec.gain ?? 2.2;
  const S = seeds(n, spec.seed ?? 4, 3);
  const mesh = voxels(n);
  return {
    object: mesh,
    update(t) {
      const k = envelope(spec, t);
      for (let i = 0; i < n; i++) {
        const P = paths[Math.floor(i / per)], [ph, w, j] = S[i];
        const u = ((t * speed / P.len) + ph) % 1, d = u * P.len;
        const seg = P.segs.find((s) => d <= s[2] + s[3]) || P.segs[P.segs.length - 1];
        _p.lerpVectors(seg[0], seg[1], clamp((d - seg[2]) / seg[3], 0, 1));
        _p.y += Math.sin(t * 5 + ph * 20) * 0.05 + (j - 0.5) * 0.08;
        const vis = k * smoothstep(u / 0.08) * smoothstep((1 - u) / 0.08);
        put(mesh, i, _p.x, _p.y, _p.z, size * (0.7 + 0.6 * w) * Math.max(vis, 0.0001), t * 2 + ph * 9, t * 3, 0);
        mesh.setColorAt(i, _c.copy(col).multiplyScalar(gain * vis * (0.8 + 0.4 * Math.sin(t * 7 + ph * 30))));
      }
      flush(mesh);
    },
  };
}

/** One-shot radial burst (golden flame wave, impact ring). Plays from `at` time t0 over `duration`. */
function burst(spec) {
  const n = spec.count ?? 90, t0 = spec.t0 ?? 0, D = spec.duration ?? 1.0, R = spec.radius ?? 6;
  // Keep radius smaller than the camera distance: particles sweeping through the lens white out the frame.
  const col = new THREE.Color(spec.color ?? '#ffb52e'), gain = spec.gain ?? 2.2, size = spec.size ?? 0.3;
  const S = seeds(n, spec.seed ?? 5, 4);
  const g = new THREE.Group(); const mesh = voxels(n); g.add(mesh);
  const ringMat = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(gain), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), ringMat); ring.rotation.x = Math.PI / 2; g.add(ring);
  const light = new THREE.PointLight(spec.lightColor ?? '#ffb84a', 0, 0, 2); light.position.y = 1; g.add(light);
  return {
    object: g,
    update(t) {
      const u = (t - t0) / D, on = u >= 0 && u <= 1;
      const e = 1 - Math.pow(1 - clamp(u, 0, 1), 3);
      for (let i = 0; i < n; i++) {
        if (!on) { hide(mesh, i); continue; }
        const [a, h, w, sp] = S[i], ang = a * Math.PI * 2, r = R * e * (0.7 + 0.5 * sp);
        put(mesh, i, Math.cos(ang) * r, 0.3 + h * (spec.height ?? 2.2) * e, Math.sin(ang) * r, size * (1 - u) * (0.6 + 0.8 * w), ang, u * 4, 0);
        mesh.setColorAt(i, _c.copy(col).multiplyScalar(gain * (1 - u)));
      }
      flush(mesh);
      ring.visible = on; ring.scale.setScalar(Math.max(0.01, R * e)); ringMat.opacity = on ? 1 - u : 0;
      light.intensity = on ? (spec.light ?? 55) * Math.pow(1 - u, 4) : 0; // fast decay: a flash frame, not a hold
    },
  };
}

/** Dark swirling aura with red embers around an attached character (corruption). */
function aura(spec) {
  // Dark voxels alone vanish at night, so the aura also carries red embers and a pulsing red under-light.
  const nd = spec.count ?? 70, ne = spec.embers ?? 50, R = spec.radius ?? 0.9, H = spec.height ?? 2.6;
  const S = seeds(nd + ne, spec.seed ?? 6, 4);
  const g = new THREE.Group();
  const dark = voxels(nd, { additive: false, opacity: 0.85 }); const emb = voxels(ne); g.add(dark, emb);
  const black = new THREE.Color(spec.color ?? '#1c0a10'), red = new THREE.Color(spec.ember ?? '#ff2a1a');
  const light = new THREE.PointLight('#ff2010', 0, 0, 2); light.position.set(0, 0.6, 0.6); g.add(light);
  return {
    object: g,
    update(t) {
      const k = envelope(spec, t);
      for (let i = 0; i < nd + ne; i++) {
        const [a, ph, w, l] = S[i], life = 1.6 + l, u = ((t + ph * life) / life) % 1;
        const ang = a * 6.28 + t * (0.8 + w) * (i % 2 ? 1 : -1), r = R * (0.8 + 0.5 * w) * (1 - 0.3 * u);
        const x = Math.cos(ang) * r, z = Math.sin(ang) * r, y = u * H;
        const vis = k * smoothstep(u / 0.15) * smoothstep((1 - u) / 0.3);
        if (i < nd) { put(dark, i, x, y, z, (spec.size ?? 0.16) * (0.6 + w) * vis, ang, u * 3, 0); dark.setColorAt(i, black); }
        else { const j = i - nd; put(emb, j, x * 1.1, y, z * 1.1, 0.09 * vis, ang, u * 5, 0); emb.setColorAt(j, _c.copy(red).multiplyScalar(2.2 * vis)); }
      }
      flush(dark); flush(emb);
      light.intensity = (spec.light ?? 14) * k * (0.75 + 0.25 * Math.sin(t * 5));
    },
  };
}

/** A chain of links that lashes from A to B (Dantak's black chain). t0 + extend, hold, then retract at `end`. */
function chain(spec) {
  const A = new THREE.Vector3(...spec.from), B = new THREE.Vector3(...spec.to), len = A.distanceTo(B);
  const n = Math.max(4, Math.round(len / 0.13)), t0 = spec.t0 ?? 0, ext = spec.extend ?? 0.3, sag = spec.sag ?? 0.4;
  const mat = new THREE.MeshStandardMaterial({ color: '#1a1a1e', metalness: 0.7, roughness: 0.4, emissive: '#5a0808', emissiveIntensity: 0.6 });
  const mesh = voxels(n, { geometry: new THREE.TorusGeometry(0.07, 0.022, 6, 10), material: mat });
  return {
    object: mesh,
    update(t) {
      const p = smoothstep((t - t0) / ext), out = spec.end !== undefined ? smoothstep((spec.end - t) / 0.3) : 1, reach = p * out;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        if (u > reach || reach <= 0) { hide(mesh, i); continue; }
        _p.lerpVectors(A, B, u); _p.y -= Math.sin(u * Math.PI) * sag * (1 - p * 0.6); _p.x += Math.sin(u * 9 + t * 12) * 0.03 * (1 - p);
        put(mesh, i, _p.x, _p.y, _p.z, 1, 0, Math.atan2(B.x - A.x, B.z - A.z), i % 2 ? Math.PI / 2 : 0);
        mesh.setColorAt(i, _c.setRGB(1, 1, 1));
      }
      flush(mesh);
      mat.emissiveIntensity = 0.4 + 0.4 * Math.sin(t * 9);
    },
  };
}

/** Sword-clash sparks: ballistic bright voxels + a quick flash. */
function sparks(spec) {
  const n = spec.count ?? 34, t0 = spec.t0 ?? 0, life = spec.life ?? 0.55;
  const col = new THREE.Color(spec.color ?? '#ffd48a'), S = seeds(n, spec.seed ?? 7, 4);
  const g = new THREE.Group(); const mesh = voxels(n); g.add(mesh);
  const light = new THREE.PointLight('#ffd08a', 0, 0, 2); g.add(light);
  return {
    object: g,
    update(t) {
      const tau = t - t0;
      for (let i = 0; i < n; i++) {
        if (tau < 0 || tau > life) { hide(mesh, i); continue; }
        const [a, b, sp, w] = S[i], ang = a * 6.28, v = 3 + sp * 5, up = 1.5 + b * 3.5;
        const x = Math.cos(ang) * v * tau, z = Math.sin(ang) * v * tau, y = up * tau - 4.9 * tau * tau;
        const u = tau / life;
        put(mesh, i, x, y, z, 0.05 * (1 - u) * (0.6 + w), 0, ang, 0);
        mesh.setColorAt(i, _c.copy(col).multiplyScalar(3 * (1 - u)));
      }
      flush(mesh);
      light.intensity = tau >= 0 && tau < 0.1 ? (spec.light ?? 8) * (1 - tau / 0.1) : 0; // brief: strong values white out close-ups
    },
  };
}

/** Stone/wood debris thrown out by an impact, with a dust puff; chunks settle on the ground (y=floor). */
function debris(spec) {
  const n = spec.count ?? 18, t0 = spec.t0 ?? 0, floor = spec.floor ?? 0, S = seeds(n, spec.seed ?? 8, 5);
  const mat = new THREE.MeshStandardMaterial({ color: spec.color ?? '#5a5248', roughness: 1 });
  const g = new THREE.Group(); const mesh = voxels(n, { material: mat }); mesh.castShadow = true; g.add(mesh);
  const dust = smoke({ count: 14, height: 1.6, radius: 0.8, size: 0.7, wind: [0.2, 0, 0], color: spec.dust ?? '#6a6258', opacity: 0.45, seed: (spec.seed ?? 8) + 1, start: t0, end: t0 + 1.2, fadeIn: 0.05, fadeOut: 0.6 });
  g.add(dust.object);
  return {
    object: g,
    update(t) {
      const tau = t - t0;
      for (let i = 0; i < n; i++) {
        if (tau < 0) { hide(mesh, i); continue; }
        const [a, b, sp, w, r] = S[i], ang = a * 6.28, v = 1.5 + sp * 3.5, up = 2 + b * 3;
        // Launched from 0.5 above the impact point; frozen once it lands on the floor.
        const land = (up + Math.sqrt(up * up + 4 * 4.9 * Math.max(0.01, 0.5 - floor))) / 9.8;
        const tl = Math.min(tau, land);
        const x = Math.cos(ang) * v * tl, z = Math.sin(ang) * v * tl, y = Math.max(floor + 0.08, 0.5 + up * tl - 4.9 * tl * tl);
        put(mesh, i, x, y, z, 0.12 + w * 0.2, r * 6 + tl * 8, a * 6, b * 6);
        mesh.setColorAt(i, _c.setRGB(1, 1, 1));
      }
      flush(mesh); dust.update(t);
    },
  };
}

/** Jagged lightning bolt with branches; flickers 2–3 times. Also flashes the location if it supports it. */
function lightning(spec, ctx) {
  const t0 = spec.t0 ?? 0, D = spec.duration ?? 0.35, top = new THREE.Vector3(...(spec.from ?? [10, 45, -40])), bot = new THREE.Vector3(...(spec.to ?? [6, 8, -30]));
  const r = rng(spec.seed ?? 9), g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#dfe6ff').multiplyScalar(4), fog: false, transparent: true, blending: THREE.AdditiveBlending });
  const bolt = (a, b, segs, w) => {
    let prev = a.clone();
    for (let i = 1; i <= segs; i++) {
      const p = new THREE.Vector3().lerpVectors(a, b, i / segs);
      if (i < segs) { p.x += (r() - 0.5) * 3; p.z += (r() - 0.5) * 3; }
      const len = prev.distanceTo(p), m = new THREE.Mesh(new THREE.BoxGeometry(w, len, w), mat);
      m.position.lerpVectors(prev, p, 0.5); m.lookAt(p); m.rotateX(Math.PI / 2); g.add(m);
      if (r() < 0.3 && w > 0.1) bolt(p, p.clone().add(new THREE.Vector3((r() - 0.5) * 8, -6 - r() * 6, (r() - 0.5) * 8)), 4, w * 0.5);
      prev = p;
    }
  };
  bolt(top, bot, 12, 0.3);
  return {
    object: g,
    update(t) {
      const u = (t - t0) / D;
      const on = u >= 0 && u <= 1 && (u < 0.25 || (u > 0.4 && u < 0.6) || (u > 0.8));
      g.visible = on;
      const flash = u >= 0 && u <= 1 ? (on ? 1 : 0.35) * (1 - u * 0.5) : 0;
      ctx.env?.objects?.setLightning?.(flash);
    },
  };
}

export const EFFECT_TYPES = { fire, smoke, flow, stream, burst, aura, chain, sparks, debris, lightning };

/** Build an effect from a shot spec. ctx = { scene, characters, env }. */
export function createEffect(spec, ctx) {
  const make = EFFECT_TYPES[spec.type];
  if (!make) throw new Error(`Unknown effect type: ${spec.type}`);
  const fx = make(spec, ctx);
  let parent = ctx.scene;
  if (spec.attach) {
    const rig = ctx.characters[spec.attach.character];
    if (!rig) throw new Error(`Effect attach: unknown character ${spec.attach.character}`);
    parent = rig[spec.attach.part || 'root'];
    if (!parent) throw new Error(`Effect attach: ${spec.attach.character} has no part "${spec.attach.part}"`);
  }
  if (spec.at) fx.object.position.set(...spec.at);
  parent.add(fx.object);
  fx.update(0);
  return fx;
}
