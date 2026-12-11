// Generates pose-sheets.json: every held pose and key frames of every action clip, for review.
//   node assets/animations/pose-sheets.mjs && node tools/model-sheet.mjs --sheets assets/animations/pose-sheets.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const clip = (name, time, extra = {}) => ({ tracks: [{ action: 'clip', clip: name, start: 0, ...extra }], time, yaw: 0.55 });
const slot = (id, label, c, state) => ({ id, state, label, ...c });

const held = ['sword_ready', 'sword_block', 'sword_raise', 'kneel', 'kneel_defeated', 'meditate', 'sit_ground', 'sit_chair', 'crouch',
  'lie_back', 'point', 'reach', 'hold_token', 'drag_pull', 'dragged', 'look_up', 'lift'];
const heldSlots = held.map((n) => slot(n === 'hold_token' || n === 'drag_pull' ? 'mira' : 'ahan', n, clip(n, 1.2), n === 'hold_token' || n === 'drag_pull' ? 'default' : 'ep1'));

const actions = [
  ['ahan', 'sword_attack', 0.2, 'attack: wind-up'], ['ahan', 'sword_attack', 0.34, 'attack: strike'],
  ['dantak', 'sword_slam', 0.3, 'slam: raise'], ['dantak', 'sword_slam', 0.45, 'slam: impact'],
  ['ahan', 'thrown', 0.12, 'thrown: hit'], ['ahan', 'thrown', 0.55, 'thrown: flight'], ['ahan', 'thrown', 0.9, 'thrown: landed'],
  ['ahan', 'fall', 0.3, 'fall: buckle'], ['ahan', 'get_up', 0.45, 'get up: push'],
  ['dantak', 'roar_transform', 0.6, 'transform: roar'], ['dantak', 'summon', 0.35, 'summon: chain'],
  ['ahan', 'hit_stagger', 0.1, 'stagger'], ['ahan', 'burst_release', 0.3, 'burst release'], ['mira', 'grab_arm', 0.25, 'grab arm'],
];
const actionSlots = actions.map(([id, n, t, label]) => slot(id, label, clip(n, t, { hold: true }), id === 'ahan' ? 'ep1' : 'default'));
const loco = [
  slot('ahan', 'run (mid-stride)', { tracks: [{ action: 'run', from: [0, 0, -4], to: [0, 0, 4], start: 0, end: 2 }], time: 0.95, yaw: 1.2 }, 'ep1'),
  slot('mira', 'walk backward', { tracks: [{ action: 'walk', from: [0, 0, 2], to: [0, 0, -2], start: 0, end: 3, backward: true }], time: 1.4, yaw: 1.2 }, 'default'),
  slot('ahan', 'jump (air)', { tracks: [{ action: 'jump', from: [0, 0, -1], to: [0, 0, 1], start: 0, end: 0.8, apex: 0.6 }], time: 0.4, yaw: 1.2 }, 'ep1'),
];

const rows = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const out = {
  library: 'creative/story-bibles/ashes-of-dharma/characters.json',
  sheets: [
    { id: 'anim-01-held-poses', title: 'Animation library — held poses', width: 3400, height: 2300, rows: rows(heldSlots, 9) },
    { id: 'anim-02-action-keys', title: 'Animation library — action key frames + locomotion', width: 3400, height: 2300, rows: rows([...actionSlots, ...loco], 9) },
  ],
};
fs.writeFileSync(path.join(here, 'pose-sheets.json'), JSON.stringify(out, null, 2));
console.log('pose sheets:', out.sheets.map((s) => `${s.id} (${s.rows.flat().length})`).join(', '));
