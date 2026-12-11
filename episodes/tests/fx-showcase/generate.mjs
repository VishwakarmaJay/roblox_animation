// Generates episode.json for the effects showcase (a visual test of every effect in real locations).
//   node episodes/tests/fx-showcase/generate.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lib = { library: 'ashes-of-dharma' };

// King's Harvest paths: from each miniature village pedestal (same maths as the chamber builder) to the crystal.
const cz = -4, paths = [];
for (let i = 0; i < 7; i++) {
  const a = Math.PI * (0.15 + (i / 6) * 0.7), r = 6.2, px = Math.cos(a) * r, pz = cz + Math.sin(a) * r * 0.9;
  paths.push([[+px.toFixed(2), 0.95, +pz.toFixed(2)], [+(px * 0.45).toFixed(2), 0.12, +(cz + (pz - cz) * 0.45).toFixed(2)], [0, 1.4, cz + 0.4], [0, 2.7, cz]]);
}
const cam = (pos, look, fov = 50, pos2, look2) => ({ fov, keys: [{ t: 0, pos, look }, { t: 3, pos: pos2 || pos, look: look2 || look }] });

const ep = {
  id: 'fx-showcase', title: 'Effects showcase', fps: 30,
  characters: [{ id: 'ahan', ...lib, state: 'ep5' }, { id: 'dantak', ...lib, state: 'default' }],
  environment: { ...lib, location: 'vayugram_burning' }, props: [],
  shots: [
    { id: 's01', name: 'Village fire + smoke', duration: 3, camera: cam([0.5, 1.7, 5.2], [5.8, 3.4, 12], 52, [1.0, 1.8, 6.2], [5.8, 3.8, 12]),
      effects: [
        { type: 'fire', at: [6.4, 0.4, 12], radius: 1.7, height: 3.6, count: 150, size: 0.42, light: 60, gain: 1.15, hot: '#ffb347', cool: '#e0300a', seed: 1 },
        { type: 'fire', at: [5.6, 1.0, 12], radius: 0.25, height: 1.4, count: 26, size: 0.18, seed: 2 },
        { type: 'smoke', at: [6.8, 3.4, 12], height: 12, radius: 1.2, size: 1.5, count: 46, color: '#6a5a52', opacity: 0.6, seed: 3 },
      ] },
    { id: 's02', name: 'Ash rising to the bell', duration: 3, camera: cam([2.2, 1.5, -9.5], [-3, 5.2, -25], 50, [1.8, 1.7, -11], [-3.5, 5.6, -25.4]),
      effects: [{ type: 'flow', from: [-8, 0, -17, 8, 2.5, -5], target: [-5.2, 5.4, -25.4], count: 260, size: 0.09, swirl: 1.6, life: 2.6, seed: 4 }] },
    { id: 's03', name: "The King's Harvest", duration: 3, environment: { location: 'temple_chamber', channels: 2.2 },
      camera: cam([3.0, 1.4, 2.6], [0, 0.8, -4], 50, [2.4, 1.6, 1.6], [0, 1.4, -4]),
      effects: [{ type: 'stream', paths, perPath: 16, speed: 2.0, size: 0.09, seed: 5 }] },
    { id: 's04', name: 'Golden flame burst', duration: 3, environment: { location: 'forgotten_shrine', roots: 1 }, characterStates: { ahan: 'ep4' },
      characters: { ahan: [{ action: 'place', at: [0, 0.75, 0], facing: 0 }] },
      camera: cam([0, 1.7, 6.5], [0, 1.2, 0], 55),
      effects: [
        { type: 'burst', at: [0, 0.8, 0], t0: 0.8, duration: 1.2, radius: 7.5, count: 110, light: 160, seed: 6 },
        { type: 'fire', attach: { character: 'ahan', part: 'root' }, radius: 0.9, height: 2.4, count: 40, size: 0.16, hot: '#fff0b0', cool: '#ffb52e', start: 0.7, fadeIn: 0.25, light: 20, lightColor: '#ffb84a', seed: 7 },
      ] },
    { id: 's05', name: 'Corruption aura + chain', duration: 3, environment: { location: 'vardhan_fortress' },
      characters: { dantak: [{ action: 'place', at: [0, 0, -8.4], facing: 0 }], ahan: [{ action: 'place', at: [0.2, 0, -3.2], facing: 180 }] },
      camera: cam([4.6, 2.0, -2.2], [-0.2, 1.6, -7.0], 50),
      effects: [
        { type: 'aura', attach: { character: 'dantak', part: 'root' }, radius: 1.0, height: 2.8, count: 80, light: 16, seed: 8 },
        { type: 'chain', from: [-0.75, 1.15, -7.7], to: [0.45, 1.35, -3.4], t0: 0.9, extend: 0.3, end: 2.6, sag: 0.5, seed: 9 },
        { type: 'sparks', at: [0.45, 1.35, -3.4], t0: 1.2, count: 24, color: '#ff6a3a', seed: 10 },
      ] },
    { id: 's06', name: 'Sword clash + wall impact', duration: 3, environment: { location: 'vayugram_ruined' },
      camera: cam([-0.6, 1.6, 9.8], [-3.2, 1.2, 4.2], 50),
      effects: [
        { type: 'sparks', at: [-2.2, 1.6, 5.5], t0: 0.5, seed: 11 },
        { type: 'sparks', at: [-2.0, 1.5, 5.4], t0: 1.3, seed: 12 },
        { type: 'debris', at: [-5.6, 0.9, 4.2], t0: 1.9, seed: 13 },
      ] },
    { id: 's07', name: 'Lightning over the fortress', duration: 3, environment: { location: 'vardhan_fortress' },
      camera: cam([0, 3, 30], [0, 14, -20], 58, [0, 3.2, 28], [0, 14.5, -20]),
      effects: [
        { type: 'lightning', from: [4, 58, -50], to: [6, 19, -24], t0: 0.7, duration: 0.45, seed: 14 },
        { type: 'lightning', from: [-10, 55, -45], to: [-7, 16, -24], t0: 2.0, duration: 0.4, seed: 15 },
      ] },
    { id: 's08', name: 'Golden sword flame', duration: 3, environment: { location: 'forgotten_shrine' },
      characters: { ahan: [{ action: 'place', at: [0, 0.75, 0], facing: 20 }] },
      camera: cam([2.0, 2.3, 5.4], [0, 1.8, 0], 46, [1.7, 2.2, 4.8], [0, 1.8, 0]),
      effects: [{ type: 'fire', attach: { character: 'ahan', part: 'weapon' }, shape: 'segment', from: [0, 0.25, 0], to: [0, 1.15, 0], height: 0.35, count: 46, size: 0.08, hot: '#ffd27a', cool: '#ff8a10', gain: 1.3, light: 10, lightColor: '#ffb84a', seed: 16 }] },
  ],
  dialogue: [],
  captions: ['VILLAGE FIRE + SMOKE', 'ASH RISING TO THE BELL', "THE KING'S HARVEST", 'GOLDEN FLAME BURST', 'CORRUPTION AURA + CHAIN', 'SPARKS + DEBRIS', 'LIGHTNING', 'GOLDEN SWORD FLAME']
    .map((text, i) => ({ shot: `s0${i + 1}`, start: 0.1, end: 2.9, style: 'hook', text })),
  audio: [{ cue: 'ambience', type: 'wind', start: 0, end: 24, volume: 0.3 }],
  transitions: [],
};
fs.writeFileSync(path.join(here, 'episode.json'), JSON.stringify(ep, null, 2));
console.log(`wrote ${ep.shots.length} shots`);
