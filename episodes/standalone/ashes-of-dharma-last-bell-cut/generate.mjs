import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const source = path.join(root, 'episodes/season-01/episode-001/episode.json');
const ep = JSON.parse(fs.readFileSync(source, 'utf8'));

// A separate editorial pass over the locked episode. Keep the original staging,
// but give Ahan's answer room to land and make every line a human-recording cue.
ep.id = 'ashes-last-bell-directors-cut';
ep.title = 'The Last Bell';
ep.voiceMode = 'human-recordings';
delete ep.voiceLines;
const durations = { sh01: 7, sh02: 4, sh03: 6, sh04: 6.4, sh05: 3.6, sh06: 5.4, sh07: 3.6, sh08: 3, sh09: 2.8, sh10: 3.2 };
for (const shot of ep.shots) {
  const oldDuration = shot.duration;
  shot.duration = durations[shot.id];
  shot.camera.keys.at(-1).t = shot.duration;
  for (const tracks of Object.values(shot.characters || {})) {
    for (const track of tracks) if (track.end === oldDuration) track.end = shot.duration;
  }
}

const lines = [
  { shot: 'sh03', line: 'cut_mira_01', character: 'mira', start: 1.0, end: 2.15, text: 'You came back.' },
  { shot: 'sh03', line: 'cut_ahan_01', character: 'ahan', start: 4.1, end: 5.2, text: 'I heard it.' },
  { shot: 'sh04', line: 'cut_dantak_01', character: 'dantak', start: 2.0, end: 5.0, text: "By King Vairaj's decree, this village is erased." },
  { shot: 'sh05', line: 'cut_ahan_02', character: 'ahan', start: 1.1, end: 2.7, text: 'Then come through me.' },
  { shot: 'sh09', line: 'cut_mira_02', character: 'mira', start: 0.8, end: 2.05, text: 'It rang for you.' },
];
ep.dialogue = lines;
ep.captions = ep.captions.map((c) => c.shot === 'sh01' ? { ...c, end: 4.7 } : c);
for (const a of ep.audio) {
  if (a.cue === 'music_dread') a.end = 26.8;
  if (a.cue === 'music_battle') { a.start = 26.4; a.end = 40.4; a.fadeIn = 0.6; a.fadeOut = 1.4; }
  if (a.cue === 'music_wonder') { a.start = 39.8; a.end = 45; a.fadeIn = 1.2; }
  if (['wind', 'fire'].includes(a.cue)) a.end = 44.7;
}

fs.writeFileSync(path.join(here, 'episode.json'), JSON.stringify(ep, null, 2) + '\n');
console.log(`Wrote ${path.join(here, 'episode.json')} (${ep.shots.reduce((n, s) => n + s.duration, 0)}s)`);
