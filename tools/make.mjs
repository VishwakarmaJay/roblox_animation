#!/usr/bin/env node
// One-command episode build: validate spec -> render shots (resumable) -> audio -> captions -> assemble -> QA.
//   npm run make                          # preview profile, skip already-valid shots
//   npm run make -- --profile final
//   npm run make -- --shot s02            # force re-render of one shot only
//   npm run make -- --force               # re-render every shot
//   npm run check -- --episode <path>     # validate the spec only (no GPU, no output)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { ROOT, startServer } from './server.mjs';
import { validateEpisode, shotOffsets } from './spec.mjs';
import { FFMPEG, run, countFrames, buildSoundtrack, writeCaptions, validateFinal } from './media.mjs';

const argv = process.argv.slice(2);
const arg = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : dflt; };
const flag = (name) => argv.includes(`--${name}`);

const episodeRel = arg('episode', 'episodes/poc/poc-001/episode.json');
const profileName = arg('profile', 'preview');
const onlyShot = arg('shot', null);
const forceAll = flag('force');
const headed = flag('headed');

const log = (...m) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...m);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

// ---------- hardware sampling (GPU via nvidia-smi, system RAM via os) ----------
function startMonitor() {
  const samples = { gpuMem: [], gpuTemp: [], gpuUtil: [], ramUsed: [] };
  const ramTimer = setInterval(() => samples.ramUsed.push((os.totalmem() - os.freemem()) / 2 ** 20), 500);
  let smi = null;
  try {
    smi = spawn('nvidia-smi', ['--query-gpu=memory.used,temperature.gpu,utilization.gpu', '--format=csv,noheader,nounits', '-lms', '500'], { windowsHide: true });
    smi.stdout.on('data', (d) => {
      for (const line of String(d).trim().split(/\r?\n/)) {
        const [m, t, u] = line.split(',').map((x) => Number(x.trim()));
        if (Number.isFinite(m)) { samples.gpuMem.push(m); samples.gpuTemp.push(t); samples.gpuUtil.push(u); }
      }
    });
    smi.on('error', () => {});
  } catch { /* no NVIDIA tooling: benchmarks will report n/a */ }
  return { samples, stop() { clearInterval(ramTimer); smi?.kill(); } };
}
const stats = (a) => a.length ? { min: Math.min(...a), max: Math.max(...a), avg: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) } : null;

// ---------- shot rendering ----------
async function renderShot(browser, baseUrl, ep, shot, profile, workDir) {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  const qs = new URLSearchParams({ episode: `/${episodeRel}`, shot: shot.id, profile: JSON.stringify(profile) });
  const tBuild = Date.now();
  await page.goto(`${baseUrl}/renderer/index.html?${qs}`);
  await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 60000 });
  const err = await page.evaluate(() => window.__error);
  if (err) throw new Error(`Scene build failed: ${err}\n${consoleErrors.join('\n')}`);
  const info = await page.evaluate(() => window.__info);
  const sceneBuildMs = Date.now() - tBuild;

  const tmp = path.join(workDir, `${shot.id}.partial.mp4`);
  const final = path.join(workDir, `${shot.id}.mp4`);
  const samplesDir = path.join(workDir, 'frames', shot.id);
  fs.mkdirSync(samplesDir, { recursive: true });
  const enc = spawn(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', String(Math.max(12, profile.crf - 6)), '-pix_fmt', 'yuv420p', '-r', '30', tmp], { windowsHide: true });
  let encErr = ''; enc.stderr.on('data', (d) => (encErr += d));
  const encDone = new Promise((res) => enc.on('close', res));

  const gpuMs = [], wallMs = [];
  const keep = new Set([0, Math.floor(info.frameCount / 2), info.frameCount - 1]);
  for (let i = 0; i < info.frameCount; i++) {
    const t0 = performance.now();
    const { ms, png } = await page.evaluate((n) => window.renderFrame(n), i);
    const buf = Buffer.from(png, 'base64');
    if (keep.has(i)) fs.writeFileSync(path.join(samplesDir, `${String(i).padStart(4, '0')}.png`), buf);
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
    gpuMs.push(ms); wallMs.push(performance.now() - t0);
    if (i % 30 === 0) process.stdout.write(`\r    ${shot.id}: frame ${i + 1}/${info.frameCount}`);
  }
  process.stdout.write(`\r    ${shot.id}: frame ${info.frameCount}/${info.frameCount}\n`);
  enc.stdin.end();
  const code = await encDone;
  await page.close();
  if (code !== 0) throw new Error(`Shot encode failed: ${encErr}`);
  if (consoleErrors.length) throw new Error(`Browser errors:\n${consoleErrors.join('\n')}`);

  const got = await countFrames(tmp);
  if (got !== info.frameCount) throw new Error(`Frame count mismatch: got ${got}, expected ${info.frameCount}`);
  fs.renameSync(tmp, final); // atomic publish: a partial file never looks complete
  const avg = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  return {
    frames: info.frameCount, gpu: info.gpu, triangles: info.triangles, drawCalls: info.drawCalls, sceneBuildMs,
    renderSec: +(wallMs.reduce((x, y) => x + y, 0) / 1000).toFixed(2),
    avgFrameMsGpu: avg(gpuMs), avgFrameMsTotal: avg(wallMs), maxFrameMsTotal: +Math.max(...wallMs).toFixed(1),
  };
}

async function main() {
  const tStart = Date.now();
  const renderCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/render.json'), 'utf8'));
  const profile = renderCfg.profiles[profileName];
  if (!profile) throw new Error(`Unknown profile "${profileName}"`);

  // 1. Validate spec.
  const epPath = path.join(ROOT, episodeRel);
  const ep = JSON.parse(fs.readFileSync(epPath, 'utf8'));
  // Voice lines: dialogue entries may reference a pre-generated line by id (text, duration, file come from the manifest).
  let voiceSrc = '';
  if (ep.voiceLines) {
    const manPath = path.join(ROOT, 'assets/audio/dialogue', ep.voiceLines, 'manifest.json');
    if (!fs.existsSync(manPath)) throw new Error(`No voice lines for ${ep.voiceLines}: run npm run voices`);
    voiceSrc = fs.readFileSync(manPath, 'utf8');
    const man = JSON.parse(voiceSrc);
    for (const d of ep.dialogue) {
      if (!d.line) continue;
      const L = man.lines[d.line];
      if (!L) throw new Error(`Unknown voice line "${d.line}"`);
      Object.assign(d, { text: d.text ?? L.text, character: d.character ?? L.character, end: +(d.start + L.duration).toFixed(3), file: L.file });
    }
  }
  const v = validateEpisode(ep);
  if (!v.ok) { console.error('Episode spec invalid:\n  ' + v.errors.join('\n  ')); process.exit(2); }
  const total = v.totalDuration, totalFrames = ep.shots.reduce((n, s) => n + Math.round(s.duration * ep.fps), 0);
  if (onlyShot && !ep.shots.some((s) => s.id === onlyShot)) throw new Error(`No shot "${onlyShot}"`);
  log(`Episode ${ep.id} "${ep.title}" — ${ep.shots.length} shots, ${total}s, profile=${profileName} ${profile.width}x${profile.height}`);
  const spoken = ep.dialogue.reduce((n, d) => n + (Number.isFinite(d.end - d.start) ? d.end - d.start : 0), 0);
  const coverage = +(spoken / total).toFixed(3);
  log(`  dialogue: ${ep.dialogue.length} lines, ${spoken.toFixed(1)}s spoken = ${(coverage * 100).toFixed(0)}% of runtime`);
  if (flag('check')) { log(`Spec valid (${totalFrames} frames, ${ep.dialogue?.length ?? 0} dialogue entries). --check: nothing rendered.`); process.exit(0); }

  const outDir = path.join(ROOT, 'output', ep.id, profileName);
  const workDir = path.join(outDir, 'work');
  fs.mkdirSync(workDir, { recursive: true });
  const manifestPath = path.join(outDir, 'manifest.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { shots: {} };
  const saveManifest = () => fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  // Shot hash covers everything that affects its pixels: shot spec, shared scene data, profile and engine code.
  const engineDir = path.join(ROOT, 'renderer/engine');
  const engineSrc = fs.readdirSync(engineDir, { recursive: true }).map(String).sort()
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(engineDir, f), 'utf8')).join('\n');
  // Referenced universe libraries (locked characters / locations) are part of every shot's inputs.
  const libs = new Set([ep.environment?.library, ...ep.characters.map((c) => c.library)].filter(Boolean));
  const libSrc = [...libs].sort().flatMap((u) => ['characters.json', 'locations.json'].map((f) => {
    const p = path.join(ROOT, 'creative/story-bibles', u, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  })).join('\n');
  const shared = JSON.stringify([ep.characters, ep.props, ep.environment, ep.fps, ep.dialogue]) + libSrc + voiceSrc;
  const hashFor = (s) => sha(JSON.stringify(s) + shared + JSON.stringify(profile) + engineSrc);

  // 2. Decide which shots need rendering.
  const todo = [];
  for (const s of ep.shots) {
    const m = manifest.shots[s.id];
    const file = path.join(workDir, `${s.id}.mp4`);
    const forced = forceAll || onlyShot === s.id;
    const valid = m?.status === 'done' && m.hash === hashFor(s) && fs.existsSync(file) && (await countFrames(file)) === Math.round(s.duration * ep.fps);
    if (forced || !valid) todo.push(s);
    else log(`  ${s.id} up to date — skipped`);
  }

  // 3. Render.
  const monitor = startMonitor();
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  let browser;
  const shotResults = {};
  try {
    if (todo.length) {
      browser = await chromium.launch({ channel: renderCfg.browser.channel, headless: !headed, args: renderCfg.browser.args });
      for (const s of todo) {
        const entry = manifest.shots[s.id] = { ...(manifest.shots[s.id] || {}), status: 'rendering', hash: hashFor(s), startedAt: new Date().toISOString(), error: null };
        entry.retries = 0; saveManifest();
        log(`  rendering ${s.id} (${s.name})`);
        for (let attempt = 0; ; attempt++) {
          try {
            const r = await renderShot(browser, baseUrl, ep, s, profile, workDir);
            Object.assign(entry, r, { status: 'done', finishedAt: new Date().toISOString() });
            shotResults[s.id] = r;
            log(`  ${s.id} done: ${r.frames} frames in ${r.renderSec}s (avg ${r.avgFrameMsTotal} ms/frame, GPU ${r.avgFrameMsGpu} ms) on ${r.gpu}`);
            break;
          } catch (e) {
            entry.retries = attempt + 1; entry.error = String(e.message).slice(0, 2000); saveManifest();
            log(`  ${s.id} FAILED (attempt ${attempt + 1}): ${e.message.split('\n')[0]}`);
            if (attempt >= renderCfg.maxShotRetries) { entry.status = 'failed'; saveManifest(); throw e; }
          }
        }
        saveManifest();
      }
    }
  } finally {
    await browser?.close(); server.close(); monitor.stop();
  }

  // 4. Audio + captions.
  log(ep.voiceMode === 'human-recordings'
    ? '  building soundtrack (music + effects; human dialogue takes pending)'
    : '  building soundtrack (offline TTS + synthesized SFX)');
  const tAudio = Date.now();
  const audio = await buildSoundtrack(ep, workDir, total);
  for (const c of audio.cues) if (c.warning) log(`  WARNING: ${c.warning}`);
  const fontsDir = path.join(workDir, 'fonts'); fs.mkdirSync(fontsDir, { recursive: true });
  const font = 'C:/Windows/Fonts/ariblk.ttf';
  if (fs.existsSync(font)) fs.copyFileSync(font, path.join(fontsDir, 'ariblk.ttf'));
  const captions = writeCaptions(ep, path.join(workDir, 'captions.ass'));
  const audioSec = (Date.now() - tAudio) / 1000;

  // 5. Assemble final MP4 (cuts via concat, captions burned in, vignette, AAC audio).
  log('  assembling final MP4');
  const tAsm = Date.now();
  fs.writeFileSync(path.join(workDir, 'shots.txt'), ep.shots.map((s) => `file '${s.id}.mp4'`).join('\n'));
  const finalName = `${ep.id}_${profileName}.mp4`;
  const finalTmp = path.join(outDir, `${finalName}.partial.mp4`);
  const ex = renderCfg.export;
  await run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'shots.txt', '-i', 'audio.wav',
    '-vf', 'vignette=angle=PI/5,subtitles=captions.ass:fontsdir=fonts',
    '-map', '0:v', '-map', '1:a', '-c:v', ex.videoCodec, '-preset', ex.preset, '-crf', String(profile.crf), '-pix_fmt', ex.pixelFormat,
    '-r', '30', '-c:a', ex.audioCodec, '-b:a', ex.audioBitrate, '-ar', String(ex.audioSampleRate), '-t', String(total),
    '-movflags', '+faststart', path.relative(workDir, finalTmp)], { cwd: workDir });
  const finalPath = path.join(outDir, finalName);
  fs.renameSync(finalTmp, finalPath);
  const assembleSec = (Date.now() - tAsm) / 1000;

  // 6. QA.
  log('  validating output');
  const qa = await validateFinal(finalPath, { width: profile.width, height: profile.height, duration: total, frames: totalFrames, captions });
  for (const c of qa.checks) log(`    ${c.pass ? 'PASS' : 'FAIL'}  ${c.name.padEnd(28)} ${c.detail}`);

  const hw = monitor.samples;
  const report = {
    episode: ep.id, title: ep.title, profile: profileName, resolution: `${profile.width}x${profile.height}`,
    generatedAt: new Date().toISOString(), output: path.relative(ROOT, finalPath), sha256: crypto.createHash('sha256').update(fs.readFileSync(finalPath)).digest('hex'),
    renderedShots: Object.keys(shotResults), skippedShots: ep.shots.map((s) => s.id).filter((id) => !shotResults[id]),
    shots: Object.fromEntries(ep.shots.map((s) => [s.id, manifest.shots[s.id]])),
    benchmark: {
      totalWallSec: +((Date.now() - tStart) / 1000).toFixed(2),
      audioSec: +audioSec.toFixed(2), assembleSec: +assembleSec.toFixed(2),
      gpuMemMiB: stats(hw.gpuMem), gpuTempC: stats(hw.gpuTemp), gpuUtilPct: stats(hw.gpuUtil),
      systemRamUsedMiB: stats(hw.ramUsed.map(Math.round)), fileSizeBytes: qa.sizeBytes,
    },
    dialogue: { lines: ep.dialogue.length, spokenSec: +spoken.toFixed(2), coverage },
    audioCues: audio.cues, captions, qa,
  };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  log(`${qa.pass ? 'QA PASSED' : 'QA FAILED'} — ${path.relative(ROOT, finalPath)} (${(qa.sizeBytes / 1024 / 1024).toFixed(2)} MB) in ${report.benchmark.totalWallSec}s`);
  log(`Report: ${path.relative(ROOT, path.join(outDir, 'report.json'))}`);
  process.exit(qa.pass ? 0 : 1);
}

main().catch((e) => { console.error('\nBUILD FAILED:', e.stack || e); process.exit(1); });
