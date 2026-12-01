// Pure, deterministic timeline math. No three.js imports, so this module is
// shared by the browser renderer and the Node orchestrator (audio timing).

export const DEG = Math.PI / 180;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smoothstep = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const easeInOutCubic = (u) => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

// Shortest-path angle interpolation (radians).
export function lerpAngle(a, b, u) {
  let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return a + d * u;
}

// Seeded PRNG (mulberry32) so environments are identical on every run.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic smooth pseudo-noise from summed sines.
export const wobble = (t, seed = 0) =>
  (Math.sin(t * 12.9898 + seed) + Math.sin(t * 7.233 + seed * 1.7) * 0.6 + Math.sin(t * 23.71 + seed * 0.3) * 0.3) / 1.9;

// Sample [[t, value], ...] keyframes with smoothstep easing between keys.
export function sampleScalarKeys(keys, t) {
  if (!keys || keys.length === 0) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) return lerp(v0, v1, smoothstep((t - t0) / Math.max(1e-6, t1 - t0)));
  }
  return keys[keys.length - 1][1];
}

// Camera keys: [{t, pos, look}] eased with cubic in-out between keys.
export function sampleCamera(cam, t) {
  const keys = cam.keys;
  let pos = keys[0].pos, look = keys[0].look;
  if (t >= keys[keys.length - 1].t) { pos = keys[keys.length - 1].pos; look = keys[keys.length - 1].look; }
  else {
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = easeInOutCubic((t - a.t) / Math.max(1e-6, b.t - a.t));
        pos = lerp3(a.pos, b.pos, u); look = lerp3(a.look, b.look, u);
        break;
      }
    }
  }
  pos = [...pos]; look = [...look];
  for (const s of cam.shake || []) {
    const u = (t - s.start) / s.duration;
    if (u >= 0 && u <= 1) {
      const amp = s.amount * Math.pow(1 - u, 2);
      pos[0] += wobble(t * 3.1, 1) * amp; pos[1] += wobble(t * 3.7, 2) * amp;
      look[0] += wobble(t * 2.9, 3) * amp * 2; look[1] += wobble(t * 3.3, 4) * amp * 2;
    }
  }
  return { pos, look, fov: cam.fov };
}

const WALK_STRIDE = 1.15; // metres per full gait cycle (two steps)
const walkEase = (u) => { u = clamp(u, 0, 1); const k = 0.35; return (1 - k) * u + k * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)); };

function walkDistance(tr, t) {
  const dist = Math.hypot(tr.to[0] - tr.from[0], tr.to[2] - tr.from[2]);
  return dist * walkEase((t - tr.start) / (tr.end - tr.start));
}

// Evaluate a character's full state at shot-local time t from its action tracks.
export function evalCharacter(tracks, t) {
  const s = { pos: [0, 0, 0], yaw: 0, walk: 0, phase: 0, headYaw: 0, talk: 0, react: 0, time: t };
  for (const tr of tracks) {
    switch (tr.action) {
      case 'place':
        s.pos = [...tr.at]; s.yaw = (tr.facing || 0) * DEG; break;
      case 'walk': {
        const dx = tr.to[0] - tr.from[0], dz = tr.to[2] - tr.from[2];
        const dist = Math.hypot(dx, dz);
        const d = walkDistance(tr, t);
        const u = dist > 0 ? d / dist : 1;
        s.pos = lerp3(tr.from, tr.to, u);
        s.yaw = Math.atan2(dx, dz);
        const ramp = Math.min((t - tr.start) / 0.25, (tr.end - t) / 0.35, 1);
        s.walk = clamp(ramp, 0, 1);
        s.phase = (d / (tr.stride || WALK_STRIDE)) * 2 * Math.PI;
        break;
      }
      case 'turn': {
        const u = smoothstep((t - tr.start) / (tr.end - tr.start));
        s.yaw = lerpAngle(s.yaw, tr.to * DEG, u); break;
      }
      case 'look':
        s.headYaw = sampleScalarKeys(tr.keys, t) * DEG; break;
      case 'talk':
        if (t >= tr.start && t <= tr.end) {
          const env = Math.min((t - tr.start) / 0.08, (tr.end - t) / 0.08, 1);
          const syll = Math.abs(Math.sin(t * 17.0)) * 0.65 + Math.abs(Math.sin(t * 7.3 + 1.2)) * 0.35;
          s.talk = clamp(env, 0, 1) * syll;
        }
        break;
      case 'react': {
        const u = t - tr.start;
        if (u >= 0) s.react = u < 0.1 ? u / 0.1 : Math.exp(-(u - 0.1) * 3.0 / tr.duration) * 0.85 + 0.15;
        break;
      }
      default:
        throw new Error(`Unknown action: ${tr.action}`);
    }
  }
  return s;
}

// Times (shot-local seconds) at which a foot lands, for every walk track.
export function footstepTimes(tracks, fps = 30) {
  const times = [];
  for (const tr of tracks) {
    if (tr.action !== 'walk') continue;
    const half = (tr.stride || WALK_STRIDE) / 2;
    let next = half * 0.5;
    const dt = 1 / (fps * 10);
    for (let t = tr.start; t <= tr.end; t += dt) {
      if (walkDistance(tr, t) >= next) { times.push(+t.toFixed(3)); next += half; }
    }
  }
  return times;
}

// Prop state at shot-local time t from its event list.
export function evalProp(events, t) {
  const s = { light: 1, visible: 0 };
  for (const ev of events || []) {
    if (ev.event === 'flicker' && t >= ev.start && t <= ev.end) {
      const n = wobble(t * 4.0, 5) * 0.5 + 0.5;
      const dip = Math.sin(t * 61.0) > 0.55 ? 0.15 : 1;
      s.light = Math.min(s.light, clamp(0.25 + n * 0.9, 0, 1.1) * dip);
    }
    if (ev.event === 'off' && t >= ev.at) s.light = 0;
    if (ev.event === 'appear') s.visible = smoothstep((t - ev.at) / (ev.fade || 0.001));
  }
  return s;
}
