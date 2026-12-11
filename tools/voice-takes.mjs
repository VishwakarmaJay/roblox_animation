#!/usr/bin/env node
// Human voice recordings -> production dialogue lines (the release path; Piper TTS is scratch only).
//   node tools/voice-takes.mjs --kit      [--season <id>]   # write the recording kit (lines, direction, filenames)
//   node tools/voice-takes.mjs --status   [--season <id>]   # which lines are human / scratch / missing
//   node tools/voice-takes.mjs            [--season <id>] [--force]   # import takes
//
// Takes:  assets/audio/takes/<season>/<line-id>.<wav|flac|mp3|m4a|ogg>  (alternates: <line-id>_<anything>.<ext>;
//         choose one in takes/<season>/select.json {"e1_l3": "e1_l3_take2.wav"}, else the newest file wins)
// Actors: assets/audio/takes/<season>/actors.json
//         { "mira": { "name": "…", "credit": "Mira — …", "release": true } }   release must be true (signed consent)
// Output: assets/audio/dialogue/<season>/<line-id>.wav + manifest.json entry with source "human" (lip sync envelope,
//         duration). Processing: high-pass, light denoise, de-ess, trim silence, loudness -16 LUFS, 48 kHz mono,
//         plus optional per-character `voice.human.filters` from the universe's characters.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './server.mjs';
import { FFMPEG, run, envelope } from './media.mjs';

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const season = opt('season', 'ashes-of-dharma-s01');
const force = argv.includes('--force');
const seasonDir = path.join(ROOT, 'creative/seasons', season);
const seasonCfg = JSON.parse(fs.readFileSync(path.join(seasonDir, 'season.json'), 'utf8'));
const dlg = JSON.parse(fs.readFileSync(path.join(seasonDir, seasonCfg.dialogueFile || 'dialogue.json'), 'utf8'));
const chars = JSON.parse(fs.readFileSync(path.join(ROOT, 'creative/story-bibles', seasonCfg.universe, 'characters.json'), 'utf8')).characters;
const takesDir = path.join(ROOT, 'assets/audio/takes', season);
const outDir = path.join(ROOT, 'assets/audio/dialogue', season);
const manPath = path.join(outDir, 'manifest.json');
const manifest = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : { lines: {} };
const readJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const AUDIO = /\.(wav|flac|mp3|m4a|ogg)$/i;
const wordsOf = (t) => t.split(/\s+/).filter(Boolean).length;

function takeFor(id) {
  if (!fs.existsSync(takesDir)) return null;
  const select = readJson(path.join(takesDir, 'select.json'), {});
  if (select[id]) { const p = path.join(takesDir, select[id]); if (!fs.existsSync(p)) throw new Error(`select.json: ${select[id]} not found`); return p; }
  const files = fs.readdirSync(takesDir).filter((f) => AUDIO.test(f) && (f.replace(AUDIO, '') === id || f.startsWith(`${id}_`)));
  if (!files.length) return null;
  return files.map((f) => path.join(takesDir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
}

if (argv.includes('--kit')) {
  const byChar = {};
  for (const l of dlg.lines) (byChar[l.character] ??= []).push(l);
  const md = [`# Recording kit — ${seasonCfg.title}`, '',
    `Generated from \`${path.relative(ROOT, seasonDir).split(path.sep).join('/')}/${seasonCfg.dialogueFile || 'dialogue.json'}\`. Do not edit by hand; regenerate with \`node tools/voice-takes.mjs --kit\`.`, '',
    '## How to record', '',
    '- Quiet, soft-furnished room (a wardrobe full of clothes works). Phone or USB mic 15–20 cm from the mouth, slightly off-axis.',
    '- WAV or FLAC preferred (MP3/M4A accepted). One file per line, named exactly as below. Record 2–3 takes: `e1_l3.wav`, `e1_l3_t2.wav` …',
    '- Leave ~0.5 s of silence before and after each take. Do not add effects, music or reverb.',
    '- Act the moment, not the words: read the direction and the context line first. Stay under the max length.',
    '- Put the files in `assets/audio/takes/' + season + '/` and run `node tools/voice-takes.mjs`.',
    '- Every performer must agree in writing that the recordings may be used in this series (set `release: true` in actors.json only after that).', ''];
  for (const [cid, lines] of Object.entries(byChar)) {
    const c = chars.find((x) => x.id === cid);
    md.push(`## ${c?.name ?? cid}`, '', c?.voice?.human?.casting ? `**Casting:** ${c.voice.human.casting}` : '', '',
      '| File | Line | Direction | Max s |', '|---|---|---|---|');
    for (const l of lines) {
      const max = l.maxSeconds ?? +(wordsOf(l.text) / 2.3 + 0.6).toFixed(1);
      md.push(`| \`${l.id}.wav\` | ${l.text.replace(/\|/g, '/')} | ${(l.direction || '').replace(/\|/g, '/')} | ${max} |`);
    }
    md.push('');
  }
  const out = path.join(seasonDir, 'recording-kit.md');
  fs.writeFileSync(out, md.filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n'));
  console.log(`recording kit: ${dlg.lines.length} lines -> ${path.relative(ROOT, out)}`);
  process.exit(0);
}

if (argv.includes('--status')) {
  const counts = { human: 0, scratch: 0, missing: 0 };
  for (const l of dlg.lines) {
    const m = manifest.lines[l.id];
    const st = m?.source === 'human' ? 'human' : m ? 'scratch' : 'missing';
    counts[st]++;
    const pending = st !== 'human' && takeFor(l.id) ? ' (take waiting to import)' : '';
    console.log(`${l.id.padEnd(7)} ${l.character.padEnd(7)} ${st.padEnd(8)} ${m ? m.duration.toFixed(2) + 's' : '     '} ${l.text}${pending}`);
  }
  console.log(`human ${counts.human} · scratch ${counts.scratch} · missing ${counts.missing} of ${dlg.lines.length}`);
  process.exit(0);
}

const actors = readJson(path.join(takesDir, 'actors.json'), {});
fs.mkdirSync(outDir, { recursive: true });
let made = 0, kept = 0, none = 0;
for (const line of dlg.lines) {
  const take = takeFor(line.id);
  if (!take) { none++; continue; }
  const actor = actors[line.character];
  if (!actor?.release) throw new Error(`${line.id}: no signed release for ${line.character} in ${path.relative(ROOT, takesDir)}/actors.json`);
  const ch = chars.find((c) => c.id === line.character);
  const extra = ch?.voice?.human?.filters || null;
  const raw = fs.readFileSync(take);
  const hash = crypto.createHash('sha256').update(raw).update(JSON.stringify([extra, line.gain ?? 0, 'take-v1'])).digest('hex').slice(0, 16);
  const wav = path.join(outDir, `${line.id}.wav`);
  const m = manifest.lines[line.id];
  if (!force && m?.source === 'human' && m.hash === hash && fs.existsSync(wav)) { kept++; continue; }
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06';
  const chain = ['highpass=f=80', 'afftdn=nf=-28', 'deesser=i=0.4', trim, 'areverse', trim, 'areverse', extra,
    'loudnorm=I=-16:TP=-1.5', `volume=${line.gain ?? 0}dB`, 'aresample=48000', 'apad=pad_dur=0.12'].filter(Boolean).join(',');
  await run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', take, '-af', chain, '-ac', '1', '-ar', '48000', wav]);
  const env = await envelope(wav);
  const duration = +(env.length / 30).toFixed(3);
  manifest.lines[line.id] = { id: line.id, character: line.character, text: line.text,
    file: path.relative(ROOT, wav).split(path.sep).join('/'), duration, fps: 30, env, hash,
    source: 'human', actor: actor.name, credit: actor.credit ?? null, take: path.basename(take) };
  made++;
  const max = line.maxSeconds ?? wordsOf(line.text) / 2.3 + 0.6;
  console.log(`  ${line.id.padEnd(7)} ${line.character.padEnd(7)} ${duration.toFixed(2)}s  ${path.basename(take)}${duration > max + 0.3 ? `  WARNING: longer than ${max.toFixed(1)}s budget` : ''}`);
}
manifest.season = season; manifest.generated = new Date().toISOString();
fs.writeFileSync(manPath, JSON.stringify(manifest, null, 1));
console.log(`voice takes: ${made} imported, ${kept} unchanged, ${none} lines without a take -> ${path.relative(ROOT, manPath)}`);
