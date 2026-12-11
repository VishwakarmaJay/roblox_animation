// Animation clip library for block characters. Pure data + maths (no three.js) so Node can validate names.
//
// Pose channels (radians / metres), all optional in a key:
//   body: { x (lean fwd +), y (twist left +), z (tilt), py (height offset), pz (fwd offset) }
//   head: { x (look down +), y (turn left +), z }
//   armL / armR: { x (raise forward = negative), out (away from body +), tw (twist) }   — mirrored per side
//   legL / legR: { x (swing forward = negative), out (splay +) }
// Clip: { duration, loop?, hold? (pose clips: hold last key until the track's end), keys: [{t, ...pose}], root?: [[t, dx, dy, dz]] }
//   root motion is in the character's local frame (+z = forward) and persists after the clip ends.

const P = (o) => o; // readability

export const CLIPS = {
  // ---------- stances / held poses ----------
  sword_ready: { duration: 0.3, hold: true, keys: [
    { t: 0.3, body: { y: 0.25, py: -0.06 }, armR: { x: -0.95, out: 0.15 }, armL: { x: -0.35, out: 0.25 }, legL: { x: -0.25, out: 0.12 }, legR: { x: 0.25, out: 0.12 } } ] },
  sword_block: { duration: 0.18, hold: true, keys: [
    { t: 0.18, body: { x: -0.08, y: 0.35, py: -0.1 }, armR: { x: -1.75, out: -0.35, tw: 0.9 }, armL: { x: -1.4, out: -0.25 }, legL: { x: -0.35, out: 0.15 }, legR: { x: 0.35, out: 0.12 }, head: { x: -0.05 } } ],
    root: [[0, 0, 0, 0], [0.18, 0, 0, -0.12]] },
  sword_raise: { duration: 0.5, hold: true, keys: [
    { t: 0.5, armR: { x: -3.0, out: 0.1 }, armL: { x: -0.2, out: 0.2 }, head: { x: -0.25 }, body: { x: -0.05 } } ] },
  kneel: { duration: 0.45, hold: true, keys: [
    // Knee-less legs: hips at ~0.55 m so the back leg (angled 0.85 rad) rests its end on the floor.
    { t: 0.45, body: { py: -0.27, x: 0.08 }, legL: { x: -1.25 }, legR: { x: 0.85 }, armL: { x: -0.25 }, armR: { x: -0.25 }, head: { x: 0.15 } } ] },
  kneel_defeated: { duration: 0.6, hold: true, keys: [
    { t: 0.6, body: { py: -0.27, x: 0.35 }, legL: { x: 0.85, out: 0.08 }, legR: { x: 0.85, out: 0.08 }, armL: { x: -0.15, out: 0.15 }, armR: { x: -0.15, out: 0.15 }, head: { x: 0.45 } } ] },
  meditate: { duration: 0.8, hold: true, keys: [
    { t: 0.8, body: { py: -0.66, x: 0 }, legL: { x: -1.5, out: 0.55 }, legR: { x: -1.5, out: 0.55 }, armL: { x: -0.85, out: -0.3 }, armR: { x: -0.85, out: -0.3 }, head: { x: 0.1 } } ] },
  sit_ground: { duration: 0.5, hold: true, keys: [
    { t: 0.5, body: { py: -0.66, x: -0.15 }, legL: { x: -1.45, out: 0.12 }, legR: { x: -1.35, out: 0.1 }, armL: { x: -0.2, out: 0.25 }, armR: { x: -0.35, out: 0.2 }, head: { x: 0.2 } } ] },
  sit_chair: { duration: 0.4, hold: true, keys: [
    { t: 0.4, body: { py: -0.42 }, legL: { x: -1.5 }, legR: { x: -1.5 }, armL: { x: -0.55, out: 0.2 }, armR: { x: -0.55, out: 0.2 } } ] },
  crouch: { duration: 0.3, hold: true, keys: [
    { t: 0.3, body: { py: -0.38, x: 0.35 }, legL: { x: -1.0, out: 0.15 }, legR: { x: 1.0, out: 0.15 }, armL: { x: -0.6 }, armR: { x: -0.4 }, head: { x: -0.25 } } ] },
  lie_back: { duration: 0.01, hold: true, keys: [
    { t: 0.01, body: { x: -1.5708, py: 0.2 }, legL: { x: 0, out: 0.08 }, legR: { x: 0, out: 0.05 }, armL: { x: -0.2, out: 0.5 }, armR: { x: -0.1, out: 0.3 }, head: { y: 0.4 } } ] },
  point: { duration: 0.3, hold: true, keys: [ { t: 0.3, armR: { x: -1.55, out: 0.05 }, body: { y: -0.1 } } ] },
  read_book: { duration: 0.35, hold: true, keys: [ { t: 0.35, head: { x: 0.24 }, armL: { x: -0.82, out: -0.08 }, armR: { x: -0.82, out: -0.08 }, body: { x: 0.06 } } ] },
  curious: { duration: 0.35, hold: true, keys: [ { t: 0.35, head: { x: -0.08, y: -0.1 }, armL: { x: -0.25, out: 0.28 }, armR: { x: -0.4, out: 0.1 }, body: { z: -0.04 } } ] },
  reading_note: { duration: 0.35, hold: true, keys: [ { t: 0.35, head: { x: 0.18 }, armR: { x: -0.95, out: -0.1 }, armL: { x: -0.35, out: 0.08 }, body: { x: 0.06 } } ] },
  gentle_talk: { duration: 0.38, hold: true, keys: [ { t: 0.38, head: { x: -0.04 }, armL: { x: -0.28, out: 0.18 }, armR: { x: -0.72, out: 0.08 }, body: { x: -0.04 } } ] },
  shy_smile: { duration: 0.35, hold: true, keys: [ { t: 0.35, head: { y: -0.16, x: 0.04 }, armL: { x: -0.72, out: 0.14 }, armR: { x: -0.62, out: 0.2 }, body: { z: -0.035 } } ] },
  cheerful_finish: { duration: 0.42, hold: true, keys: [ { t: 0.42, head: { y: 0.08 }, armR: { x: -1.0, out: -0.05 }, armL: { x: -0.22, out: 0.3 }, body: { y: -0.04 } } ] },
  reach: { duration: 0.4, hold: true, keys: [ { t: 0.4, armR: { x: -1.35, out: -0.15 }, armL: { x: -0.2 }, body: { x: 0.12 } } ] },
  hold_token: { duration: 0.4, hold: true, keys: [ { t: 0.4, armR: { x: -1.5, out: -0.2 }, armL: { x: -1.2, out: -0.3 }, body: { x: 0.1 }, head: { x: 0.1 } } ] },
  drag_pull: { duration: 0.3, hold: true, keys: [
    { t: 0.3, body: { x: -0.32 }, armR: { x: -1.25, out: -0.1 }, armL: { x: -1.1, out: -0.1 }, head: { y: 0.5 } } ] },
  dragged: { duration: 0.3, hold: true, keys: [
    { t: 0.3, body: { x: -0.35, py: -0.15 }, armL: { x: -1.45 }, armR: { x: -0.1, out: 0.3 }, head: { x: 0.35, z: 0.2 }, legL: { x: -0.5 }, legR: { x: -0.2 } } ] },
  look_up: { duration: 0.4, hold: true, keys: [ { t: 0.4, head: { x: -0.55 }, body: { x: -0.08 } } ] },
  lift: { duration: 0.35, hold: true, keys: [
    { t: 0.35, body: { py: -0.12, x: -0.05 }, armL: { x: -2.95, out: 0.15 }, armR: { x: -2.95, out: 0.15 }, legL: { x: -0.3, out: 0.15 }, legR: { x: 0.3, out: 0.15 }, head: { x: -0.4 } } ] },

  // ---------- one-shot actions ----------
  sword_attack: { duration: 0.6, keys: [
    { t: 0, armR: { x: -0.95, out: 0.15 }, body: { y: 0.25 } },
    { t: 0.2, armR: { x: -2.7, out: 0.35 }, armL: { x: -0.6, out: 0.3 }, body: { y: 0.55, x: -0.1 } },
    { t: 0.34, armR: { x: -0.25, out: -0.35 }, armL: { x: 0.2, out: 0.3 }, body: { y: -0.45, x: 0.2, py: -0.08 }, legL: { x: -0.5 }, legR: { x: 0.35 } },
    { t: 0.6, armR: { x: -0.95, out: 0.15 }, body: { y: 0.25 } } ],
    root: [[0, 0, 0, 0], [0.2, 0, 0, 0.05], [0.34, 0, 0, 0.55], [0.6, 0, 0, 0.6]] },
  sword_slam: { duration: 0.75, keys: [ // heavy two-handed overhead strike (Dantak)
    { t: 0, armR: { x: -1.0 }, armL: { x: -1.0 } },
    { t: 0.3, armR: { x: -3.0, out: -0.2 }, armL: { x: -3.0, out: -0.2 }, body: { x: -0.2 }, head: { x: -0.2 } },
    { t: 0.45, armR: { x: -0.4, out: -0.25 }, armL: { x: -0.4, out: -0.25 }, body: { x: 0.35, py: -0.15 } },
    { t: 0.75, armR: { x: -0.9 }, armL: { x: -0.7 } } ],
    root: [[0, 0, 0, 0], [0.45, 0, 0, 0.4], [0.75, 0, 0, 0.4]] },
  thrown: { duration: 0.9, keys: [ // knocked back off the feet, lands sitting against whatever is behind
    { t: 0, body: { x: 0 } },
    { t: 0.12, body: { x: -0.7, py: 0.1 }, armL: { x: -1.2, out: 0.8 }, armR: { x: -1.2, out: 0.8 }, legL: { x: -0.6 }, legR: { x: -0.9 }, head: { x: 0.4 } },
    { t: 0.55, body: { x: -0.9, py: 0.2 }, armL: { x: -1.6, out: 1.0 }, armR: { x: -1.6, out: 1.0 }, legL: { x: -1.2 }, legR: { x: -1.0 } },
    { t: 0.9, body: { py: -0.66, x: -0.2 }, legL: { x: -1.45, out: 0.1 }, legR: { x: -1.3 }, armL: { x: -0.1, out: 0.35 }, armR: { x: -0.2, out: 0.3 }, head: { x: 0.45, z: 0.25 } } ],
    root: [[0, 0, 0, 0], [0.12, 0, 0.5, -0.6], [0.55, 0, 0.7, -2.2], [0.9, 0, 0, -2.8]] },
  fall: { duration: 0.8, keys: [ // collapse backwards to the ground
    { t: 0 },
    { t: 0.25, body: { py: -0.35, x: 0.2 }, legL: { x: -0.9 }, legR: { x: -0.5 }, head: { x: 0.3 } },
    { t: 0.8, body: { x: -1.5708, py: 0.2 }, legL: { x: -0.1, out: 0.1 }, legR: { x: 0.05 }, armL: { x: -0.4, out: 0.6 }, armR: { x: -0.2, out: 0.4 }, head: { y: 0.3 } } ],
    root: [[0, 0, 0, 0], [0.8, 0, 0, -0.4]] },
  get_up: { duration: 1.0, keys: [
    { t: 0, body: { x: -1.5708, py: 0.2 }, armL: { x: -0.4, out: 0.6 }, armR: { x: -0.2, out: 0.4 } },
    { t: 0.45, body: { py: -0.45, x: 0.3 }, legL: { x: -1.4 }, legR: { x: 1.1 }, armR: { x: 0.3 } },
    { t: 1.0 } ] },
  roar_transform: { duration: 1.2, keys: [ // Dantak's transformation flex
    { t: 0 },
    { t: 0.3, body: { x: 0.3, py: -0.1 }, armL: { x: -0.3, out: 0.3 }, armR: { x: -0.3, out: 0.3 }, head: { x: 0.4 } },
    { t: 0.6, body: { x: -0.3, py: 0.05 }, armL: { x: -0.6, out: 1.4 }, armR: { x: -0.6, out: 1.4 }, head: { x: -0.5 } },
    { t: 1.2, body: { x: -0.1 }, armL: { x: -0.5, out: 0.9 }, armR: { x: -0.5, out: 0.9 }, head: { x: -0.2 } } ] },
  summon: { duration: 0.6, keys: [ // throw an arm forward (summoning a chain)
    { t: 0, armR: { x: -0.4 } },
    { t: 0.2, armR: { x: -0.8, out: 1.1, tw: 0.4 }, body: { y: 0.4 } },
    { t: 0.35, armR: { x: -1.6, out: -0.1 }, body: { y: -0.3, x: 0.15 } },
    { t: 0.6, armR: { x: -1.5, out: 0 }, body: { y: -0.15, x: 0.1 } } ] },
  hit_stagger: { duration: 0.5, keys: [
    { t: 0 }, { t: 0.1, body: { x: -0.35, z: 0.2 }, head: { x: -0.3, z: 0.3 }, armL: { x: -0.6, out: 0.6 }, armR: { x: -0.4, out: 0.5 } }, { t: 0.5 } ],
    root: [[0, 0, 0, 0], [0.1, 0, 0, -0.3], [0.5, 0, 0, -0.45]] },
  grab_arm: { duration: 0.4, keys: [ { t: 0 }, { t: 0.25, armR: { x: -1.4, out: -0.2 }, body: { x: 0.25 } }, { t: 0.4, armR: { x: -1.2 }, body: { x: 0.1 } } ] },
  burst_release: { duration: 0.6, keys: [ // rise from kneeling and fling the arms out (golden fire wave)
    { t: 0, body: { py: -0.27 }, legL: { x: -1.25 }, legR: { x: 0.85 } },
    { t: 0.3, body: { py: -0.05, x: -0.15 }, armL: { x: -0.6, out: 1.3 }, armR: { x: -2.6, out: 0.4 }, head: { x: -0.4 } },
    { t: 0.6, body: { x: -0.05 }, armL: { x: -0.5, out: 1.1 }, armR: { x: -2.4, out: 0.3 }, head: { x: -0.2 } } ] },
};

export const POSE_JOINTS = ['body', 'head', 'armL', 'armR', 'legL', 'legR'];

const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };

/** Pose of a clip at clip-local time tc (seconds). Channels absent from a key fall back to the neutral 0. */
export function sampleClip(name, tc) {
  const clip = CLIPS[name];
  if (!clip) throw new Error(`Unknown clip "${name}"`);
  const keys = clip.keys;
  let t = clip.loop ? tc % clip.duration : Math.min(Math.max(tc, 0), clip.duration);
  let a = keys[0], b = keys[0], u = 0;
  if (keys.length === 1) {
    // Single-key pose clip: blend from neutral over its duration.
    a = { t: 0 }; b = keys[0]; u = smooth(t / Math.max(1e-6, b.t));
  } else if (t <= keys[0].t) { a = b = keys[0]; }
  else if (t >= keys[keys.length - 1].t) { a = b = keys[keys.length - 1]; }
  else for (let i = 0; i < keys.length - 1; i++) if (t <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; u = smooth((t - a.t) / (b.t - a.t)); break; }
  const pose = {};
  for (const j of POSE_JOINTS) {
    const ja = a[j] || {}, jb = b[j] || {};
    const ch = new Set([...Object.keys(ja), ...Object.keys(jb)]);
    if (!ch.size) continue;
    pose[j] = {};
    for (const c of ch) pose[j][c] = (ja[c] ?? 0) + ((jb[c] ?? 0) - (ja[c] ?? 0)) * u;
  }
  return pose;
}

/** Joints a clip touches anywhere (only those are overridden when blending). */
export function clipJoints(name) {
  const s = new Set(); for (const k of CLIPS[name].keys) for (const j of POSE_JOINTS) if (k[j]) s.add(j); return [...s];
}

/** Root-motion offset [dx, dy, dz] (local) at clip-local time tc; persists after the clip ends. */
export function sampleRoot(name, tc) {
  const r = CLIPS[name].root;
  if (!r) return [0, 0, 0];
  const t = Math.min(Math.max(tc, 0), r[r.length - 1][0]);
  for (let i = 0; i < r.length - 1; i++) if (t <= r[i + 1][0]) {
    const u = smooth((t - r[i][0]) / (r[i + 1][0] - r[i][0]));
    return [1, 2, 3].map((k) => r[i][k] + (r[i + 1][k] - r[i][k]) * u);
  }
  return r[r.length - 1].slice(1);
}
export { P };
