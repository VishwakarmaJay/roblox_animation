// Audio showcase = the animation showcase + lip-synced dialogue, synth SFX on every action, and a
// placeholder music bed (to test ducking under speech).
//   node episodes/tests/audio-showcase/generate.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const anim = JSON.parse(fs.readFileSync(path.join(here, '../anim-showcase/episode.json'), 'utf8'));
const SFX = (name) => `assets/audio/sfx/synth/${name}.wav`;
const cat = (shot, sfx, start, volume = 1, extra = {}) => ({ cue: `${shot}_${sfx}_${start}`, type: 'sfx', sfx, shot, start, volume, ...extra });
const fx = (shot, name, start, volume = 1, extra = {}) => ({ cue: `${shot}_${name}_${start}`, type: 'sample', file: SFX(name), shot, start, volume, ...extra });

const ep = {
  ...anim,
  id: 'audio-showcase', title: 'Audio showcase',
  voiceLines: 'ashes-of-dharma-s01',
  dialogue: [
    { shot: 's03', line: 'e1_l4', character: 'ahan', start: 0.05 },
    { shot: 's04', line: 'e1_l5', character: 'mira', start: 0.6 },
    { shot: 's06', line: 'e3_l3', character: 'dantak', start: 0.25 },
    { shot: 's07', line: 'e1_l1', character: 'mira', start: 0.2 },
    { shot: 's07', line: 'e1_l2', character: 'ahan', start: 1.45 },
  ],
  audio: [
    { cue: 'music', type: 'music', track: 'battle', start: 0, end: 24, volume: 0.42, fadeIn: 1.0, fadeOut: 2 },
    { cue: 'wind', type: 'sample', file: SFX('wind_strong'), start: 0, end: 24, loop: true, volume: 0.25 },
    // s01 jump + run
    fx('s01', 'whoosh', 0.5, 0.6), cat('s01', 'body_fall', 1.05, 0.8), { cue: 's01_steps', type: 'footsteps', surface: 'stone', shot: 's01', character: 'ahan', volume: 0.9 },
    // s02 duel
    cat('s02', 'sword_slash', 0.62, 0.7), cat('s02', 'sword_clash', 0.92), cat('s02', 'sword_slash', 1.82, 0.7, { variant: 1 }), cat('s02', 'sword_clash', 2.08, 1, { variant: 2 }), cat('s02', 'body_fall', 2.9, 0.7),
    // s03 throw into the wall
    fx('s03', 'fire_crackle', 0, 0.45, { end: 3 }), cat('s03', 'sword_clash', 0.64, 1, { variant: 3 }), fx('s03', 'whoosh', 1.05, 0.9), cat('s03', 'stone_hit', 1.85), fx('s03', 'drum_hit', 1.85, 0.6),
    // s04 drag
    fx('s04', 'fire_crackle', 0, 0.3, { end: 3 }), fx('s04', 'temple_bell', 1.9, 0.5), { cue: 's04_steps', type: 'footsteps', surface: 'stone', shot: 's04', character: 'mira', volume: 0.6 },
    // s05 meditation + burst
    fx('s05', 'heartbeat', 0.15, 0.9), fx('s05', 'heartbeat', 1.15, 0.75), fx('s05', 'bell_distant', 1.0, 0.7), fx('s05', 'flame_burst', 2.15, 1.1),
    // s06 transformation + chain
    fx('s06', 'roar', 0.25, 0.9), fx('s06', 'armour_crack', 0.5, 0.8), fx('s06', 'chain_rattle', 1.95, 1.0), cat('s06', 'punch', 2.12, 0.8), fx('s06', 'rumble_low', 0, 0.5, { end: 3 }),
    // s07 beam lift
    fx('s07', 'fire_crackle', 0, 0.8, { end: 3 }), { cue: 's07_steps', type: 'footsteps', surface: 'stone', shot: 's07', character: 'ahan', volume: 0.8 }, cat('s07', 'wood_crash', 0.95, 0.6),
    // s08 token into the seal
    cat('s08', 'latch', 1.9, 0.9), fx('s08', 'stone_grind', 2.15, 0.8, { end: 3 }), fx('s08', 'sub_drop', 2.2, 0.45),
  ],
};
fs.writeFileSync(path.join(here, 'episode.json'), JSON.stringify(ep, null, 2));
console.log(`wrote ${ep.shots.length} shots, ${ep.dialogue.length} lines, ${ep.audio.length} cues`);
