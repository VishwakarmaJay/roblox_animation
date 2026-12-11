#!/usr/bin/env node
// Generate every dialogue line of a season in the locked character voices (Piper, offline),
// plus a mouth-movement envelope (30 fps) for lip sync.
//   npm run voices                         # default season: ashes-of-dharma-s01
//   node tools/voice-lines.mjs --season <id> [--force]
// Output: assets/audio/dialogue/<season>/<id>.wav + manifest.json (durations, envelopes, input hashes).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { ROOT } from './server.mjs';
import { FFMPEG, run } from './media.mjs';

const argv = process.argv.slice(2);
const season = argv.includes('--season') ? argv[argv.indexOf('--season') + 1] : 'ashes-of-dharma-s01';
const force = argv.includes('--force');
const seasonDir = path.join(ROOT, 'creative/seasons', season);
const seasonCfg = JSON.parse(fs.readFileSync(path.join(seasonDir, 'season.json'), 'utf8'));
const dlg = JSON.parse(fs.readFileSync(path.join(seasonDir, 'dialogue.json'), 'utf8'));
const chars = JSON.parse(fs.readFileSync(path.join(ROOT, 'creative/story-bibles', seasonCfg.universe, 'characters.json'), 'utf8')).characters;
const PIPER = path.join(ROOT, 'vendor/piper/piper.exe');
const VOICES = path.join(ROOT, 'vendor/voices');
const outDir = path.join(ROOT, 'assets/audio/dialogue', season);
fs.mkdirSync(outDir, { recursive: true });
const manPath = path.join(outDir, 'manifest.json');
const manifest = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : { lines: {} };

if (!fs.existsSync(PIPER)) throw new Error('Piper not found at vendor/piper (see docs/decisions.md)');

function piper(text, voice, lengthScale, outFile) {
  return new Promise((resolve, reject) => {
    const args = ['-m', path.join(VOICES, `${voice.model}.onnx`), '-f', outFile, '-q', '--length_scale', String(lengthScale)];
    if (voice.speakerId !== null && voice.speakerId !== undefined) args.push('-s', String(voice.speakerId));
    const p = spawn(PIPER, args, { windowsHide: true });
    let e = ''; p.stderr.on('data', (d) => (e += d));
    p.on('close', (c) => (c === 0 && fs.existsSync(outFile) ? resolve() : reject(new Error(`piper failed (${c}): ${e.slice(-300)}`))));
    p.stdin.end(text);
  });
}

// RMS envelope at 30 fps from 8 kHz mono PCM, normalised to 0..1 with a soft knee.
async function envelope(file) {
  const pcm = await new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { windowsHide: true });
    const chunks = []; p.stdout.on('data', (d) => chunks.push(d)); p.on('close', (c) => (c === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error('pcm decode failed'))));
  });
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  const per = Math.round(8000 / 30), env = [];
  for (let i = 0; i < samples.length; i += per) {
    let s = 0; const n = Math.min(per, samples.length - i);
    for (let k = 0; k < n; k++) s += samples[i + k] * samples[i + k];
    env.push(Math.sqrt(s / Math.max(1, n)) / 32768);
  }
  const peak = Math.max(...env, 1e-6);
  return env.map((v) => +Math.min(1, Math.pow(v / peak, 0.7) * 1.1).toFixed(3));
}

const respell = (text) => Object.entries(dlg.pronunciation || {}).reduce((s, [w, r]) => s.replace(new RegExp(`\\b${w}\\b`, 'g'), r), text);
let made = 0, kept = 0;
for (const line of dlg.lines) {
  const ch = chars.find((c) => c.id === line.character);
  if (!ch?.voice || ch.voice.status !== 'locked') throw new Error(`${line.id}: character ${line.character} has no locked voice`);
  const v = ch.voice, tts = respell(line.tts || line.text);
  const lengthScale = +((v.lengthScale ?? 1) * (line.speed ?? 1)).toFixed(3);
  const hash = crypto.createHash('sha256').update(JSON.stringify([tts, v, lengthScale, line.gain ?? 0, 'v1'])).digest('hex').slice(0, 16);
  const wav = path.join(outDir, `${line.id}.wav`);
  if (!force && manifest.lines[line.id]?.hash === hash && fs.existsSync(wav)) { kept++; continue; }
  const raw = path.join(outDir, `${line.id}.raw.wav`);
  await piper(tts, v, lengthScale, raw);
  // Character processing, then loudness-normalise and resample (loudnorm alone outputs 192 kHz).
  const chain = [v.filters, 'silenceremove=start_periods=1:start_threshold=-50dB', 'areverse', 'silenceremove=start_periods=1:start_threshold=-50dB', 'areverse',
    'loudnorm=I=-16:TP=-1.5', `volume=${line.gain ?? 0}dB`, 'aresample=48000', 'apad=pad_dur=0.12'].filter(Boolean).join(',');
  await run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af', chain, '-ac', '1', '-ar', '48000', wav]);
  fs.unlinkSync(raw);
  const env = await envelope(wav);
  manifest.lines[line.id] = { id: line.id, character: line.character, text: line.text, tts, file: path.relative(ROOT, wav).split(path.sep).join('/'), duration: +(env.length / 30).toFixed(3), fps: 30, env, hash };
  made++;
  console.log(`  ${line.id.padEnd(6)} ${line.character.padEnd(7)} ${(env.length / 30).toFixed(2)}s  "${line.text}"`);
}
manifest.season = season; manifest.generated = new Date().toISOString();
fs.writeFileSync(manPath, JSON.stringify(manifest, null, 1));
console.log(`voice lines: ${made} generated, ${kept} unchanged -> ${path.relative(ROOT, manPath)}`);
