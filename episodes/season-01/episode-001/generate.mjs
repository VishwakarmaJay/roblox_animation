// Ashes of Dharma — Episode 1 "The Last Bell" (script.md v1.1). Generates episode.json.
//   node episodes/season-01/episode-001/generate.mjs && npm run make -- --episode episodes/season-01/episode-001/episode.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const voiceManifest = JSON.parse(fs.readFileSync(path.resolve(here, '../../../assets/audio/dialogue/ashes-of-dharma-s01/manifest.json'), 'utf8'));
const L = { library: 'ashes-of-dharma' };
const deg = (r) => +(r * 180 / Math.PI).toFixed(1);
const face = (from, to) => deg(Math.atan2(to[0] - from[0], to[2] - from[2])); // yaw (deg) to look from → to
const cam = (fov, ...keys) => ({ fov, keys: keys.map(([t, pos, look]) => ({ t, pos, look })) });
const clip = (name, start, extra = {}) => ({ action: 'clip', clip: name, start, ...extra });
const place = (at, facing) => ({ action: 'place', at, facing });

// --- Staging positions (Vayugram anchors: beam house front 5.2,0,12; stone wall x=-6.3; bell -5.2,4.8,-25.4) ---
const FIRES = [[-7.95, 12], [-7.75, 25], [-12.5, 2], [-12.5, 7.5], [8.27, 12], [7.65, 25], [12.5, 7.5]];
const AHAN_RESCUE = [4.1, 0, 11.3], MIRA_RESCUE = [3.2, 0, 12.3];
const DANTAK_STOP = [1.2, 0, 8.6];
const BELL = [-5.2, 4.8, -25.4];

// Burning beam: pivots about its base B; centre = B + 1.6·(-sinθ, cosθ). θ>0 tips toward the street (-x).
const B = [5.85, 0.3, 12];
const beamKey = (t, th, ease) => ({ t, pos: [+(B[0] - Math.sin(th) * 1.6).toFixed(3), +(B[1] + Math.cos(th) * 1.6).toFixed(3), B[2]], rot: [0, 0, th], ...(ease ? { ease } : {}) });

const houseFires = FIRES.map(([x, z], i) => ({ type: 'fire', at: [x, 0.4, z], radius: 1.6, height: 3.6, count: 60, size: 0.4, gain: 1.15, hot: '#ffb347', cool: '#e0300a', seed: 100 + i }));
const houseSmoke = FIRES.map(([x, z], i) => ({ type: 'smoke', at: [x, 3.2, z], height: 13, radius: 1.3, size: 1.6, count: 30, color: '#5a4a42', opacity: 0.55, seed: 120 + i }));
const ashToBell = (seed) => ({ type: 'flow', from: [-9, 0, -18, 9, 2.5, -2], target: BELL, count: 450, size: 0.14, swirl: 1.8, life: 2.6, seed });

const shots = [
  // ---------------- Scene 1 — The Burning Village (5 s) ----------------
  { id: 'sh01', name: 'S1 aerial: the village burns, the bell rings', duration: 5.0,
    environment: { fogDensity: 0.006 },
    camera: cam(50, [0, [0, 24, 40], [0, 1, 2]], [5, [0, 14, 31], [0, 2.5, -6]]),
    characters: {
      v1: [{ action: 'run', from: [-1.2, 0, -3], to: [1.0, 0, 21], start: 0, end: 5 }],
      v2: [{ action: 'run', from: [1.6, 0, -9], to: [-0.8, 0, 16], start: 0.4, end: 5 }],
      v4: [{ action: 'run', from: [-6, 0, 14.5], to: [5, 0, 15.5], start: 0.2, end: 3.6 }],
      s1: [{ action: 'walk', from: [-2.2, 0, 9.2], to: [1.8, 0, 4.8], start: 0, end: 5, backward: true }, clip('drag_pull', 0)],
      v3: [{ action: 'walk', from: [-2.9, 0, 10.1], to: [1.1, 0, 5.7], start: 0, end: 5 }, clip('dragged', 0)],
      s2: [place([3.6, 0, 1.6], 20), clip('sword_ready', 0)],
    },
    objects: { bellPivot: [{ t: 0, rot: [0, 0, 0] }, { t: 3.2, rot: [0.42, 0, 0] }, { t: 3.85, rot: [-0.3, 0, 0] }, { t: 4.4, rot: [0.2, 0, 0] }, { t: 5, rot: [-0.1, 0, 0] }] },
    effects: [...houseFires, ...houseSmoke] },

  // ---------------- Scene 2 — The Rescue (6 s) ----------------
  { id: 'sh02', name: 'S2 the beam falls; Ahan catches and shoves it', duration: 2.0,
    environment: { fogDensity: 0.006 },
    camera: cam(56, [0, [-1.8, 2.3, 18.6], [3.6, 1.7, 11.8]], [2, [-0.9, 2.2, 17.6], [4.0, 1.7, 11.9]]),
    characters: {
      mira: [place([2.4, 0, 13.6], 95), clip('crouch', 0), clip('look_up', 0.15)],
      ahan: [{ action: 'run', from: [0.6, 0, 9.4], to: AHAN_RESCUE, start: 0, end: 0.72 }, clip('lift', 0.62, { end: 1.15 }), clip('sword_ready', 1.15)],
    },
    objects: { beam: [beamKey(0, 0.15), beamKey(0.78, 0.82, 'in'), beamKey(1.12, 0.78), beamKey(1.55, -0.62), beamKey(2, -0.7)] },
    effects: [
      { type: 'fire', at: [8.27, 0.4, 12], radius: 1.7, height: 3.6, count: 110, size: 0.4, gain: 1.15, hot: '#ffb347', cool: '#b85a21', light: 12, seed: 201 },
      { type: 'smoke', at: [8.4, 3.2, 12], height: 12, radius: 1.3, size: 1.5, count: 36, color: '#5a4a42', opacity: 0.55, seed: 202 },
      { type: 'sparks', at: [3.7, 2.55, 11.9], t0: 0.8, count: 30, color: '#ffb347', seed: 203 },
      { type: 'debris', at: [6.6, 0.4, 12], t0: 1.5, count: 12, color: '#3a2216', seed: 204 },
    ] },
  { id: 'sh03', name: 'S2 close-up: Mira says the village is lost', duration: 1.6,
    environment: { fogDensity: 0.006 },
    // Separate singles preserve vertical readability; no foreground shoulder blocks either face.
    camera: cam(48, [0, [0.5, 2.8, 7.5], [3.2, 1.45, 12.3]], [1.6, [0.5, 2.8, 7.5], [3.2, 1.45, 12.3]]),
    characters: {
      mira: [place(MIRA_RESCUE, face(MIRA_RESCUE, [0.5, 0, 7.5])), clip('reach', 0.1, { end: 1.3 })],
    },
    objects: { beam: [beamKey(0, -0.7)] },
    effects: [
      { type: 'fire', at: [8.27, 0.4, 12], radius: 1.7, height: 3.6, count: 60, size: 0.4, gain: 1.15, hot: '#ffb347', cool: '#b85a21', light: 10, seed: 301 },
      { type: 'smoke', at: [8.4, 3.2, 12], height: 12, radius: 1.3, size: 1.5, count: 20, color: '#5a4a42', opacity: 0.28, seed: 302 },
    ] },
  { id: 'sh03b', name: 'S2 close-up: Ahan promises to stand', duration: 2.4,
    environment: { fogDensity: 0.006 },
    camera: cam(48, [0, [1.3, 2.8, 16.5], [4.1, 1.45, 11.3]], [2.4, [1.3, 2.8, 16.5], [4.1, 1.45, 11.3]]),
    characters: {
      ahan: [place(AHAN_RESCUE, face(AHAN_RESCUE, [1.3, 0, 16.5])), clip('sword_ready', 0)],
    },
    objects: { beam: [beamKey(0, -0.7)] },
    effects: [
      { type: 'fire', at: [8.27, 0.4, 12], radius: 1.7, height: 3.6, count: 60, size: 0.4, gain: 1.15, hot: '#ffb347', cool: '#b85a21', light: 10, seed: 303 },
      { type: 'smoke', at: [8.4, 3.2, 12], height: 12, radius: 1.3, size: 1.5, count: 20, color: '#5a4a42', opacity: 0.28, seed: 304 },
    ] },

  // ---------------- Scene 3 — The Commander (7 s) ----------------
  { id: 'sh04', name: 'S3 Dantak emerges from the smoke; push in to his sigil', duration: 5.4,
    environment: { fogDensity: 0.006 },
    camera: cam(52, [0, [3.1, 0.55, 10.6], [-1.2, 1.7, 4.4]], [2.6, [3.1, 1.1, 12.8], [1.0, 1.4, 8.2]], [5.4, [3.3, 2.1, 12.8], [1.2, 1.0, 8.6]]),
    characters: {
      dantak: [{ action: 'walk', from: [-1.2, 0, 4.4], to: DANTAK_STOP, start: 0, end: 2.6, stride: 1.4 }, clip('sword_raise', 3.4, { blendIn: 0.6 })],
      s1: [{ action: 'walk', from: [-1.5, 0, 12.6], to: [2.2, 0, 12.9], start: 0.6, end: 3.4 }, clip('sword_ready', 3.3)],
      s3: [{ action: 'walk', from: [4.3, 0, 6.0], to: [5.1, 0, 9.3], start: 0.9, end: 3.6 }, clip('sword_ready', 3.5)],

    },
    objects: { beam: [beamKey(0, -0.7)] },
    effects: [
      { type: 'smoke', at: [-1.0, 0.0, 4.6], height: 3.5, radius: 2.4, size: 1.0, count: 6, color: '#4a3e3a', opacity: 0.15, wind: [0.4, 0, 0.3], seed: 401 },
      { type: 'aura', attach: { character: 'dantak', part: 'root' }, radius: 1.0, height: 2.8, count: 60, light: 10, seed: 402 },
      { type: 'fire', at: [8.27, 0.4, 12], radius: 1.7, height: 3.6, count: 70, size: 0.4, gain: 1.15, hot: '#ffb347', cool: '#b85a21', light: 10, seed: 403 },
    ] },
  { id: 'sh05', name: 'S3 Ahan: "Then erase me first!"', duration: 1.6,
    environment: { fogDensity: 0.006 },
    camera: cam(40, [0, [2.4, 1.95, 9.7], [4.1, 1.7, 11.3]], [1.6, [2.6, 1.92, 9.9], [4.1, 1.72, 11.3]]),
    characters: { ahan: [place(AHAN_RESCUE, face(AHAN_RESCUE, DANTAK_STOP)), clip('sword_ready', 0)] },
    effects: [{ type: 'fire', at: [8.27, 0.4, 12], radius: 1.7, height: 3.6, count: 70, size: 0.4, gain: 1.15, hot: '#ffb347', cool: '#b85a21', light: 10, seed: 501 }] },

  // ---------------- Scene 4 — The Defeat (6 s) ----------------
  { id: 'sh06', name: 'S4 Ahan attacks; Dantak blocks and throws him into the wall', duration: 3.4,
    environment: { fogDensity: 0.006 },
    camera: cam(52, [0, [0.4, 2.3, 12.4], [-1.9, 1.25, 4.0]], [3.4, [-0.4, 2.1, 12.0], [-3.0, 1.25, 4.0]]),
    characters: {
      // Ahan starts 3.0 m from the wall face so the 2.8 m throw lands him just in front of it.
      ahan: [place([-3.0, 0, 4], 90), clip('sword_ready', 0), clip('sword_attack', 0.3), clip('thrown', 1.05, { hold: true })],
      dantak: [place([-0.8, 0, 4], -90), clip('sword_block', 0.3, { end: 0.95 }), clip('sword_slam', 0.6, { speed: 1.4 })],
    },
    effects: [
      { type: 'aura', attach: { character: 'dantak', part: 'root' }, radius: 1.0, height: 2.8, count: 50, light: 10, seed: 601 },
      { type: 'sparks', at: [-1.9, 1.6, 4], t0: 0.64, seed: 602 },
      { type: 'debris', at: [-5.9, 0.9, 4], t0: 1.85, seed: 603 },
      { type: 'fire', at: [-7.95, 0.4, 12], radius: 1.6, height: 3.6, count: 60, size: 0.4, gain: 1.15, hot: '#ffb347', cool: '#b85a21', light: 10, seed: 604 },
    ] },
  { id: 'sh07', name: 'S4 close: Ahan slumped against the wall; Mira rushes in', duration: 2.6,
    environment: { fogDensity: 0.006 },
    camera: cam(48, [0, [-1.9, 1.35, 8.8], [-5.5, 0.8, 4.3]], [2.6, [-2.6, 1.5, 8.5], [-5.6, 0.8, 4.3]]),
    characters: {
      ahan: [place([-3.0, 0, 4], 90), clip('thrown', -0.5, { hold: true }), { action: 'look', keys: [[0, 0, 25], [1.4, 20, 30], [2.6, 15, 20]] }],
      // Mira enters from frame-left and turns to kneel beside Ahan, facing him (not the lens).
      // She kneels at Ahan's far side (beyond him from the camera) so both stay visible.
      mira: [{ action: 'run', from: [-7.2, 0, 6.8], to: [-5.2, 0, 3.0], start: 0.2, end: 1.5 }, { action: 'turn', to: face([-5.2, 0, 3.0], [-3.0, 0, 4.0]), start: 1.45, end: 1.8 }, clip('kneel', 1.6), clip('reach', 1.75)],
    },
    effects: [{ type: 'debris', at: [-5.9, 0.9, 4], t0: -0.6, seed: 603 }] },

  // ---------------- Scene 5 — The Temple Bell (6 s) ----------------
  { id: 'sh09', name: 'S5 Mira: "The temple is calling..."', duration: 1.8,
    environment: { fogDensity: 0.006 },
    camera: cam(44, [0, [-5.05, 1.7, 2.55], [-5.15, 1.85, 4.9]], [1.8, [-5.05, 1.72, 2.85], [-5.15, 1.88, 4.9]]),
    characters: { mira: [place([-5.15, 0, 4.9], 180), clip('look_up', 0)] },
    effects: [ashToBell(901)] },
  { id: 'sh08', name: 'S5 the bell rings again by itself; ash flows up to it', duration: 2.0,
    environment: { fogDensity: 0.006 },
    camera: cam(46, [0, [-6.9, 1.1, -17.8], [-5.2, 5.0, -25.2]], [2, [-6.6, 1.6, -19.2], [-5.2, 5.7, -25.4]]),
    objects: { bellPivot: [{ t: 0, rot: [0, 0, 0] }, { t: 0.05, rot: [0.45, 0, 0] }, { t: 0.6, rot: [-0.32, 0, 0] }, { t: 1.1, rot: [0.24, 0, 0] }, { t: 1.6, rot: [-0.16, 0, 0] }, { t: 2, rot: [0.1, 0, 0] }] },
    effects: [ashToBell(801)] },
  { id: 'sh10', name: 'S5 wide: Dantak stares at the bell; Mira hauls Ahan up the steps', duration: 2.2,
    environment: { fogDensity: 0.006 },
    camera: cam(70, [0, [-1.2, 2.2, -9.6], [-1.2, 2.4, -22.0]], [2.2, [-1.2, 2.5, -10.5], [-1.3, 2.7, -22.4]]),
    characters: {
      dantak: [place([0, 0, -14.4], 175), { action: 'turn', to: 192, start: 0, end: 0.6 }, clip('look_up', 0.1)],
      mira: [{ action: 'walk', from: [-1.6, 0, -19.4], to: [-2.3, 1.6, -24.4], start: 0, end: 1.2, backward: true }, clip('drag_pull', 0)],
      ahan: [{ action: 'walk', from: [-1.5, 0, -18.5], to: [-0.7, 1.6, -23.5], start: 0, end: 1.2 }, clip('dragged', 0)],
    },
    objects: { bellPivot: [{ t: 0, rot: [-0.12, 0, 0] }, { t: 0.5, rot: [0.1, 0, 0] }, { t: 1.1, rot: [-0.07, 0, 0] }, { t: 2.2, rot: [0.03, 0, 0] }] },
    effects: [ashToBell(1001), { type: 'aura', attach: { character: 'dantak', part: 'root' }, radius: 0.9, height: 2.6, count: 18, embers: 14, light: 6, seed: 1002 }] },
];

// Episode-relative start of each shot (for music cues).
const at = {}; { let t = 0; for (const s of shots) { at[s.id] = t; t += s.duration; } }
const total = shots.reduce((n, s) => n + s.duration, 0);
const e1l5StartInShot = 0.15;
const e1l5Start = at.sh09 + e1l5StartInShot;
const e1l5End = e1l5Start + voiceManifest.lines.e1_l5.duration;
const battleStart = at.sh06 - 0.2;
const battleEnd = at.sh08 + 0.4;
const battleFadeStart = battleEnd - 0.8;
const musicDipStart = e1l5Start - 0.2;
const musicDipEnd = e1l5End + 0.3;
const dipGain = 0.5 * 10 ** (-2 / 20);
// Split the battle cue at exact source offsets; the short gain dip stays local to e1_l5.
const musicBattle = [
  { cue: 'music_battle_pre_l5', type: 'music', track: 'battle', offset: 18, start: battleStart, end: musicDipStart, volume: 0.5, fadeIn: 0.4, fadeOut: 0.001 },
  { cue: 'music_battle_l5_dip', type: 'music', track: 'battle', offset: 18 + (musicDipStart - battleStart), start: musicDipStart, end: battleFadeStart, volume: dipGain, fadeIn: 0.001, fadeOut: 0.001 },
  { cue: 'music_battle_l5_dip_fade', type: 'music', track: 'battle', offset: 18 + (battleFadeStart - battleStart), start: battleFadeStart, end: musicDipEnd, volume: dipGain, fadeIn: 0.001, fadeOut: 0.8 },
  { cue: 'music_battle_post_l5', type: 'music', track: 'battle', offset: 18 + (musicDipEnd - battleStart), start: musicDipEnd, end: battleEnd, volume: 0.5 * (battleEnd - musicDipEnd) / 0.8, fadeIn: 0.001, fadeOut: battleEnd - musicDipEnd },
];
const sfx = (shot, name, start, volume = 1, extra = {}) => ({ cue: `${shot}_${name}_${start}`, type: 'sfx', sfx: name, shot, start, volume, ...extra });
const synth = (shot, name, start, volume = 1, extra = {}) => ({ cue: `${shot}_${name}_${start}`, type: 'sample', file: `assets/audio/sfx/synth/${name}.wav`, shot, start, volume, ...extra });

const ep = {
  id: 'aod-s01e01', title: 'The Last Bell', series: 'Ashes of Dharma', season: 1, episode: 1, fps: 30,
  voiceLines: 'ashes-of-dharma-s01',
  characters: [
    { id: 'ahan', ...L, state: 'ep1' }, { id: 'mira', ...L, state: 'default' }, { id: 'dantak', ...L, state: 'default' },
    { id: 's1', ...L, character: 'soldier', variant: 0 }, { id: 's2', ...L, character: 'soldier', variant: 1 }, { id: 's3', ...L, character: 'soldier', variant: 0 },
    { id: 'v1', ...L, character: 'villager', variant: 0 }, { id: 'v2', ...L, character: 'villager', variant: 1 },
    { id: 'v3', ...L, character: 'villager', variant: 2 }, { id: 'v4', ...L, character: 'villager', variant: 3 },
  ],
  environment: { ...L, location: 'vayugram_burning' }, props: [],
  shots,
  dialogue: [
    { shot: 'sh03', line: 'e1_l1', character: 'mira', start: 0.12 },
    { shot: 'sh03b', line: 'e1_l2', character: 'ahan', start: 0.12 },
    { shot: 'sh04', line: 'e1_l3', character: 'dantak', start: 0.4 },
    { shot: 'sh05', line: 'e1_l4', character: 'ahan', start: 0.12 },
    { shot: 'sh09', line: 'e1_l5', character: 'mira', start: e1l5StartInShot },
  ],
  captions: [
    { shot: 'sh01', start: 0.3, end: 4.8, style: 'hook', text: 'THE AGE OF DHARMA IS FALLING...' },
    { shot: 'sh10', start: 1.2, end: 2.2, style: 'endcard', text: 'SOMETHING HAS AWAKENED...' },
  ],
  audio: [
    // Music: dread → battle (fight) → wonder (the bell).
    { cue: 'music_dread', type: 'music', track: 'dread', start: 0, end: at.sh06 + 0.6, volume: 0.42, fadeIn: 1.2, fadeOut: 1.2 },
    ...musicBattle,
    { cue: 'music_wonder', type: 'music', track: 'wonder', offset: 6, start: at.sh08, end: total, volume: 0.5, fadeIn: 0.8, fadeOut: 1.0 },
    // Beds: wind and fire until the bell; the wind "stops suddenly" in Scene 5.
    { cue: 'wind', type: 'sample', file: 'assets/audio/sfx/synth/wind_strong.wav', start: 0, end: at.sh08 + 0.05, loop: true, volume: 0.35, fadeOut: 0.12 },
    { cue: 'fire', type: 'sample', file: 'assets/audio/sfx/synth/fire_crackle.wav', start: 0, end: at.sh08, loop: true, volume: 0.32, fadeOut: 0.3 },
    // sh01
    synth('sh01', 'rumble_low', 0, 0.5), sfx('sh01', 'bell_strike', 3.2, 0.9),
    // sh02
    sfx('sh02', 'door_creak', 0.0, 0.7), { cue: 'sh02_steps', type: 'footsteps', surface: 'dirt', shot: 'sh02', character: 'ahan', volume: 0.9 },
    sfx('sh02', 'wood_crash', 0.8, 0.8), sfx('sh02', 'cloth', 0.62, 0.6), sfx('sh02', 'wood_crash', 1.5, 1.0, { variant: 1 }),
    // sh04
    { cue: 'sh04_steps', type: 'footsteps', surface: 'stone', shot: 'sh04', character: 'dantak', volume: 1.1 },
    synth('sh04', 'drum_hit', 0.2, 0.7), sfx('sh04', 'armour_hit', 0.8, 0.35), sfx('sh04', 'sword_draw', 3.4, 0.8), synth('sh04', 'sub_drop', 3.6, 0.45),
    // sh06
    sfx('sh06', 'sword_slash', 0.38, 0.8), sfx('sh06', 'sword_clash', 0.64), synth('sh06', 'whoosh', 1.0, 0.8), sfx('sh06', 'punch', 1.08, 0.9),
    synth('sh06', 'whoosh', 1.15, 0.6), sfx('sh06', 'stone_hit', 1.85), sfx('sh06', 'body_fall', 1.9, 0.7), synth('sh06', 'drum_hit', 1.85, 0.6),
    // sh07
    { cue: 'sh07_steps', type: 'footsteps', surface: 'stone', shot: 'sh07', character: 'mira', volume: 0.8 }, sfx('sh07', 'cloth', 1.6, 0.6),
    // sh08 – sh10: the bell, ash, dread
    sfx('sh08', 'bell_strike', 0.05, 1.0), synth('sh08', 'rumble_low', 0, 0.55), synth('sh08', 'whispers', 0.3, 0.45),
    synth('sh09', 'whispers', 0, 0.4), synth('sh10', 'sub_drop', 0.15, 0.5), synth('sh10', 'heartbeat', 1.1, 0.6),
  ],
  transitions: shots.slice(1).map((s, i) => ({ from: shots[i].id, to: s.id, type: 'cut' })),
  credits: 'See report.json audioCues[].credit for music credit lines.',
};
fs.writeFileSync(path.join(here, 'episode.json'), JSON.stringify(ep, null, 2));
console.log(`Episode 1: ${shots.length} shots, ${total.toFixed(1)} s, ${ep.dialogue.length} lines, ${ep.audio.length} audio cues`);
