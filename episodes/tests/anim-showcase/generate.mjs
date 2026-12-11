// Generates episode.json for the animation showcase: Season 1 moments staged with the clip library.
//   node episodes/tests/anim-showcase/generate.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const L = { library: 'ashes-of-dharma' };
const cam = (pos, look, fov = 50, pos2, look2) => ({ fov, keys: [{ t: 0, pos, look }, { t: 3, pos: pos2 || pos, look: look2 || look }] });
const clip = (name, start, extra = {}) => ({ action: 'clip', clip: name, start, ...extra });

const shots = [
  { id: 's01', name: 'Jump down + run (Ep3 S2)', environment: { location: 'vayugram_ruined' },
    characters: { ahan: [
      { action: 'place', at: [-6.5, 1.75, 4], facing: 90 }, clip('crouch', 0, { end: 0.45 }),
      { action: 'jump', from: [-6.5, 1.75, 4], to: [-4.7, 0, 4.2], start: 0.5, end: 1.05, apex: 0.55 },
      { action: 'run', from: [-4.7, 0, 4.2], to: [1.6, 0, 4.6], start: 1.1, end: 2.9 }, clip('sword_ready', 1.1, { blendIn: 0.2 }) ] },
    camera: cam([3.6, 1.6, 7.4], [-5.2, 1.3, 4.0], 50, [3.8, 1.5, 7.2], [-2.0, 1.1, 4.3]) },
  { id: 's02', name: 'Sword duel (Ep3 S2)', environment: { location: 'vayugram_ruined' },
    characters: {
      ahan: [{ action: 'place', at: [-1.2, 0, 4.4], facing: 90 }, clip('sword_ready', 0), clip('sword_attack', 0.6), clip('sword_attack', 1.8, { speed: 1.15 })],
      soldier: [{ action: 'place', at: [0.9, 0, 4.4], facing: -90 }, clip('sword_block', 0.55, { end: 1.3 }), clip('hit_stagger', 2.05), clip('fall', 2.3, { hold: true })] },
    effects: [{ type: 'sparks', at: [0.0, 1.55, 4.4], t0: 0.92, seed: 21 }, { type: 'sparks', at: [0.2, 1.4, 4.4], t0: 2.08, seed: 22, color: '#ffb060' }],
    camera: cam([0.2, 1.7, 9.0], [-0.1, 1.2, 4.4], 50, [0.6, 1.6, 8.6], [0.2, 1.1, 4.4]) },
  { id: 's03', name: 'Dantak throws Ahan into the wall (Ep1 S4)', environment: { location: 'vayugram_burning' },
    characters: {
      ahan: [{ action: 'place', at: [-3.4, 0, 4], facing: 90 }, clip('sword_ready', 0), clip('sword_attack', 0.3), clip('thrown', 1.05, { hold: true })],
      dantak: [{ action: 'place', at: [-1.2, 0, 4], facing: -90 }, clip('sword_block', 0.3, { end: 0.95 }), clip('sword_slam', 0.6, { speed: 1.4 })] },
    effects: [{ type: 'sparks', at: [-2.3, 1.6, 4], t0: 0.64, seed: 23 }, { type: 'debris', at: [-5.9, 0.9, 4], t0: 1.85, seed: 24 },
      { type: 'aura', attach: { character: 'dantak', part: 'root' }, radius: 1.0, height: 2.8, count: 50, light: 10, seed: 25 }],
    camera: cam([0.4, 2.3, 9.4], [-3.9, 1.0, 4.0], 60) },
  { id: 's04', name: 'Mira drags Ahan up to the temple (Ep1 S5)', environment: { location: 'vayugram_burning' },
    characters: {
      mira: [{ action: 'walk', from: [0.15, 0, -14.2], to: [0.15, 0, -18.6], start: 0.1, end: 2.9, backward: true }, clip('drag_pull', 0)],
      ahan: [{ action: 'walk', from: [0.35, 0, -13.2], to: [0.35, 0, -17.6], start: 0.1, end: 2.9 }, clip('dragged', 0)] },
    camera: cam([3.8, 2.6, -13.6], [0.25, 1.2, -15.6], 50, [3.6, 2.6, -15.4], [0.25, 1.2, -17.4]) },
  { id: 's05', name: 'Kneel, meditate, release (Ep4 S4)', environment: { location: 'forgotten_shrine', roots: 0 }, characterStates: { ahan: 'ep4' },
    characters: { ahan: [{ action: 'place', at: [0, 0.75, 0], facing: 0 }, clip('kneel', 0.1, { end: 1.0 }), clip('meditate', 1.0, { end: 1.95 }), clip('burst_release', 1.95, { hold: true })] },
    effects: [{ type: 'fire', attach: { character: 'ahan', part: 'root' }, radius: 0.7, height: 1.8, count: 30, size: 0.12, hot: '#ffd27a', cool: '#ffb52e', gain: 1.3, start: 1.4, fadeIn: 0.4, light: 12, seed: 26 },
      { type: 'burst', at: [0, 0.9, 0], t0: 2.2, duration: 0.8, radius: 3.4, count: 90, light: 35, seed: 27 }],
    camera: cam([0, 1.5, 5.2], [0, 1.2, 0], 50, [0, 1.6, 4.3], [0, 1.4, 0]) },
  { id: 's06', name: 'Dantak transforms + chain (Ep5 S2 / Ep3 S3)', environment: { location: 'vardhan_fortress' }, characterStates: { dantak: 'transformed' },
    characters: {
      dantak: [{ action: 'place', at: [0, 0, -7.5], facing: 0 }, clip('roar_transform', 0.2), clip('summon', 1.7)],
      ahan: [{ action: 'place', at: [0.3, 0, -2.6], facing: 180 }, clip('sword_ready', 0), clip('hit_stagger', 2.1)] },
    effects: [{ type: 'aura', attach: { character: 'dantak', part: 'root' }, radius: 1.1, height: 3, count: 90, light: 18, start: 0.4, seed: 28 },
      { type: 'chain', from: [-0.75, 1.3, -6.9], to: [0.5, 1.3, -2.7], t0: 1.95, extend: 0.25, end: 2.95, seed: 29 },
      { type: 'sparks', at: [0.5, 1.3, -2.7], t0: 2.12, count: 22, color: '#ff5a2a', seed: 30 }],
    camera: cam([4.8, 1.8, -2.2], [0, 1.7, -6.0], 52) },
  { id: 's07', name: 'Beam lift + Mira crouch (Ep1 S2)', environment: { location: 'vayugram_burning' },
    characters: {
      ahan: [{ action: 'run', from: [1.5, 0, 9.5], to: [4.3, 0, 11.6], start: 0, end: 0.9 }, clip('lift', 0.95, { hold: true })],
      mira: [{ action: 'place', at: [3.9, 0, 12.9], facing: -150 }, clip('crouch', 0), clip('look_up', 0.9)] },
    effects: [{ type: 'fire', at: [6.4, 0.4, 12], radius: 1.4, height: 3, count: 110, size: 0.36, gain: 1.15, hot: '#ffb347', cool: '#e0300a', light: 45, seed: 31 }],
    camera: cam([0.4, 1.4, 16.5], [4.2, 1.6, 11.6], 50) },
  { id: 's08', name: 'Mira presses the token into the seal (Ep5 S5)', environment: { location: 'prophecy_chamber', sealGlow: 1.2 }, characterStates: { mira: 'token_glow' },
    characters: { mira: [{ action: 'walk', from: [0.6, 2.4, -19.8], to: [0.15, 2.4, -22.3], start: 0, end: 1.5 }, clip('hold_token', 1.4, { hold: true })] },
    camera: cam([-2.3, 4.3, -20.4], [0.15, 3.9, -22.9], 50) },
];

const ep = {
  id: 'anim-showcase', title: 'Animation showcase', fps: 30,
  characters: [{ id: 'ahan', ...L, state: 'ep2' }, { id: 'mira', ...L, state: 'default' }, { id: 'dantak', ...L, state: 'default' }, { id: 'soldier', ...L, variant: 0 }],
  environment: { ...L, location: 'vayugram_burning' }, props: [],
  shots: shots.map((s) => ({ duration: 3, ...s })),
  dialogue: [],
  captions: shots.map((s) => ({ shot: s.id, start: 0.1, end: 2.9, style: 'hook', text: s.name.toUpperCase() })),
  audio: [{ cue: 'ambience', type: 'wind', start: 0, end: 24, volume: 0.3 }, { cue: 'steps', type: 'footsteps', shot: 's04', character: 'mira', volume: 0.7 }],
  transitions: [],
};
fs.writeFileSync(path.join(here, 'episode.json'), JSON.stringify(ep, null, 2));
console.log(`wrote ${ep.shots.length} shots`);
