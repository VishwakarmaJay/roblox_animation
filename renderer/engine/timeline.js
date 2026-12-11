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

import { CLIPS, sampleRoot } from './clips.js';

/** Object keys [{t, pos?, rot?, ease?}] → {pos, rot}; 'ease' on the destination key: 'smooth' (default) | 'in' (accelerating, for falls) | 'linear'. */
export function sampleObjectKeys(keys, t) {
  const lerpV = (a, b, u) => a && b ? lerp3(a, b, u) : (b || a);
  if (t <= keys[0].t) return { pos: keys[0].pos, rot: keys[0].rot };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) {
      const r = (t - a.t) / Math.max(1e-6, b.t - a.t);
      const u = b.ease === 'in' ? r * r : b.ease === 'linear' ? r : smoothstep(r);
      return { pos: lerpV(a.pos, b.pos, u), rot: lerpV(a.rot, b.rot, u) };
    }
  }
  const z = keys[keys.length - 1];
  return { pos: z.pos, rot: z.rot };
}

const WALK_STRIDE = 1.15; // metres per full gait cycle (two steps)
const RUN_STRIDE = 2.1;
const walkEase = (u) => { u = clamp(u, 0, 1); const k = 0.35; return (1 - k) * u + k * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)); };

function walkDistance(tr, t) {
  const dist = Math.hypot(tr.to[0] - tr.from[0], tr.to[2] - tr.from[2]);
  return dist * walkEase((t - tr.start) / (tr.end - tr.start));
}

// Evaluate a character's full state at shot-local time t from its action tracks.
export function evalCharacter(tracks, t) {
  const s = { pos: [0, 0, 0], yaw: 0, walk: 0, run: 0, phase: 0, headYaw: 0, headPitch: 0, talk: 0, react: 0, jump: -1, clips: [], time: t };
  const root = [0, 0, 0]; // accumulated root motion (local frame), applied at the end
  for (const tr of tracks) {
    switch (tr.action) {
      case 'place':
        s.pos = [...tr.at]; s.yaw = (tr.facing || 0) * DEG; break;
      case 'walk':
      case 'run': {
        // { from, to, start, end, backward?, facing? }  — 'run' uses a longer stride and bigger swings.
        const run = tr.action === 'run' || tr.gait === 'run';
        const dx = tr.to[0] - tr.from[0], dz = tr.to[2] - tr.from[2];
        const dist = Math.hypot(dx, dz);
        const d = walkDistance(tr, t);
        const u = dist > 0 ? d / dist : 1;
        s.pos = lerp3(tr.from, tr.to, u);
        s.yaw = tr.facing !== undefined ? tr.facing * DEG : Math.atan2(dx, dz) + (tr.backward ? Math.PI : 0);
        const ramp = clamp(Math.min((t - tr.start) / 0.25, (tr.end - t) / 0.35, 1), 0, 1);
        s.walk = ramp; s.run = run ? ramp : 0;
        s.phase = (d / (tr.stride || (run ? RUN_STRIDE : WALK_STRIDE))) * 2 * Math.PI * (tr.backward ? -1 : 1);
        break;
      }
      case 'jump': {
        // { from, to, start, end, apex } — ballistic hop (e.g. down from a wall).
        const u = clamp((t - tr.start) / (tr.end - tr.start), 0, 1);
        const p = lerp3(tr.from, tr.to, u);
        p[1] += (tr.apex ?? 0.8) * 4 * u * (1 - u);
        s.pos = p;
        s.yaw = tr.facing !== undefined ? tr.facing * DEG : Math.atan2(tr.to[0] - tr.from[0], tr.to[2] - tr.from[2]);
        if (t >= tr.start - 0.15 && t <= tr.end + 0.2) s.jump = (t - tr.start) / (tr.end - tr.start); // <0 crouch-in, >1 landing
        break;
      }
      case 'clip': {
        // { clip, start, speed?, end?, hold?, blendIn?, blendOut? }
        const clip = CLIPS[tr.clip];
        if (!clip) throw new Error(`Unknown clip: ${tr.clip}`);
        if (t < tr.start - (tr.blendIn ?? 0.12)) break;
        const speed = tr.speed ?? 1, tc = (t - tr.start) * speed;
        const hold = tr.hold ?? !!clip.hold;
        const endT = tr.end ?? (hold ? Infinity : tr.start + clip.duration / speed);
        const bIn = tr.blendIn ?? 0.12, bOut = tr.blendOut ?? 0.2;
        const w = smoothstep((t - tr.start + bIn) / bIn) * smoothstep((endT + bOut - t) / bOut);
        if (w > 0.001) s.clips.push({ name: tr.clip, tc, w });
        if (t >= tr.start) { const r = sampleRoot(tr.clip, tc); root[0] += r[0]; root[1] += r[1]; root[2] += r[2]; }
        break;
      }
      case 'turn': {
        const u = smoothstep((t - tr.start) / (tr.end - tr.start));
        s.yaw = lerpAngle(s.yaw, tr.to * DEG, u); break;
      }
      case 'look':
        // keys: [[t, yawDeg]] or [[t, yawDeg, pitchDeg]] (pitch + = look down)
        s.headYaw = sampleScalarKeys(tr.keys, t) * DEG;
        if (tr.keys.some((k) => k.length > 2)) s.headPitch = sampleScalarKeys(tr.keys.map((k) => [k[0], k[2] ?? 0]), t) * DEG;
        break;
      case 'talk':
        if (tr.env && t >= tr.start) {
          // Lip sync from the real voice line's loudness envelope (sampled at tr.fps).
          const i = Math.floor((t - tr.start) * (tr.fps || 30));
          if (i < tr.env.length) s.talk = Math.max(s.talk, tr.env[i]);
        } else if (t >= tr.start && t <= tr.end) {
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
  // Root motion is authored in the character's local frame (+z forward): rotate by the final yaw.
  if (root[0] || root[1] || root[2]) {
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    s.pos = [s.pos[0] + root[0] * c + root[2] * sn, s.pos[1] + root[1], s.pos[2] - root[0] * sn + root[2] * c];
  }
  return s;
}

// Times (shot-local seconds) at which a foot lands, for every walk track.
export function footstepTimes(tracks, fps = 30) {
  const times = [];
  for (const tr of tracks) {
    if (tr.action !== 'walk' && tr.action !== 'run') continue;
    const half = (tr.stride || (tr.action === 'run' || tr.gait === 'run' ? RUN_STRIDE : WALK_STRIDE)) / 2;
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
  const s = { light: 1, visible: 0, unroll: 0, offsetY: 0 };
  for (const ev of events || []) {
    if (ev.event === 'flicker' && t >= ev.start && t <= ev.end) {
      const n = wobble(t * 4.0, 5) * 0.5 + 0.5;
      const dip = Math.sin(t * 61.0) > 0.55 ? 0.15 : 1;
      s.light = Math.min(s.light, clamp(0.25 + n * 0.9, 0, 1.1) * dip);
    }
    if (ev.event === 'off' && t >= ev.at) s.light = 0;
    if (ev.event === 'appear') s.visible = smoothstep((t - ev.at) / (ev.fade || 0.001));
    if (ev.event === 'unroll') s.unroll = smoothstep((t - ev.at) / (ev.duration || 0.001));
    if (ev.event === 'drop') s.offsetY = (ev.height || 0.45) * (1 - smoothstep((t - ev.at) / (ev.duration || 0.45)));
  }
  return s;
}
