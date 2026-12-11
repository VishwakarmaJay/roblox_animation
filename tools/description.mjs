#!/usr/bin/env node
// Build a YouTube description (with every required credit) from an episode + its build report.
//   node tools/description.mjs --episode episodes/season-01/episode-001/episode.json [--profile final] [--allow-scratch-voices]
// Writes output/<id>/<profile>/description.txt. Credits come from the cues actually used in the mix.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './server.mjs';

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const epRel = opt('episode');
if (!epRel) { console.error('usage: node tools/description.mjs --episode <episode.json> [--profile final]'); process.exit(2); }
const profile = opt('profile', 'final');
const ep = JSON.parse(fs.readFileSync(path.join(ROOT, epRel), 'utf8'));
const reportPath = path.join(ROOT, 'output', ep.id, profile, 'report.json');
if (!fs.existsSync(reportPath)) throw new Error(`No build report at ${reportPath}: render the episode first`);
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
if (!report.qa?.pass) throw new Error('QA did not pass: refusing to write a publishable description');

const cues = report.audioCues || [];
const music = [...new Set(cues.map((c) => c.credit).filter(Boolean))];
const usesKenney = cues.some((c) => (c.file || '').includes('/kenney/') || (c.layer || '').includes('/kenney/')) || cues.some((c) => c.surface);
// Voices: production lines must be human recordings (tools/voice-takes.mjs). Scratch TTS blocks a release
// description unless --allow-scratch-voices is given (e.g. for an internal animatic).
const man = ep.voiceLines ? JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/audio/dialogue', ep.voiceLines, 'manifest.json'), 'utf8')) : { lines: {} };
const used = (ep.dialogue || []).filter((d) => d.line).map((d) => man.lines[d.line]).filter(Boolean);
const scratch = used.filter((l) => l.source !== 'human');
if (scratch.length && !argv.includes('--allow-scratch-voices')) {
  console.error(`Refusing: ${scratch.length} line(s) still use scratch TTS (${scratch.map((l) => l.id).join(', ')}). Record and import human takes (node tools/voice-takes.mjs), re-render, or pass --allow-scratch-voices for an internal cut.`);
  process.exit(3);
}
const usesPiper = scratch.length > 0;
const actorCredits = [...new Set(used.filter((l) => l.source === 'human').map((l) => l.credit || `Voice: ${l.actor}`))];
const hook = (ep.captions || []).find((c) => c.style === 'hook')?.text;
const ending = (ep.captions || []).find((c) => c.style === 'endcard')?.text;

const lines = [
  `${ep.series ? `${ep.series} — ` : ''}Episode ${ep.episode ?? ''}: ${ep.title}`.trim(),
  '',
  hook ? hook : null,
  ending ? `${ending}` : null,
  '',
  ep.series ? `#${ep.series.replace(/\s+/g, '')} #Shorts #Animation #BlockAnimation` : '#Shorts #Animation',
  '',
  '— Credits —',
  ...actorCredits,
  ...music.map((m) => `Music: ${m}`),
  usesPiper ? 'Voices generated with Piper TTS using the L2-ARCTIC corpus (CC BY-NC 4.0).' : null,
  usesKenney ? 'Sound effects by Kenney (kenney.nl), CC0.' : null,
  'Original story, characters and 3D animation. Not affiliated with Roblox.',
].filter((l) => l !== null);

const out = path.join(ROOT, 'output', ep.id, profile, 'description.txt');
fs.writeFileSync(out, lines.join('\n') + '\n');
console.log(lines.join('\n'));
console.log(`\n-> ${path.relative(ROOT, out)}`);
