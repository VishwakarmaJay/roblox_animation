#!/usr/bin/env node
// Render location review sheets: a wide layout overview plus vertical 9:16 camera views.
//   npm run locations
//   node tools/location-sheet.mjs --lib creative/story-bibles/<universe>/locations.json [--only <sheet-id>]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT, startServer } from './server.mjs';
import { FFMPEG, run } from './media.mjs';

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const libRel = opt('lib', 'creative/story-bibles/ashes-of-dharma/locations.json');
const only = opt('only', null);

const lib = JSON.parse(fs.readFileSync(path.join(ROOT, libRel), 'utf8'));
const renderCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/render.json'), 'utf8'));
const universe = path.basename(path.dirname(libRel));
const outDir = path.join(ROOT, 'output', 'location-sheets', universe);
fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync('C:/Windows/Fonts/arialbd.ttf', path.join(outDir, 'label.ttf'));
// drawtext: escape '\' and ':', avoid raw quotes; '%' triggers text expansion, so spell it out.
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/%/g, ' pct').replace(/'/g, '\u2019');

const server = await startServer();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: renderCfg.browser.channel, headless: true, args: renderCfg.browser.args });
let failed = false;
try {
  for (const sheet of lib.sheets.filter((s) => !only || s.id === only)) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const views = [sheet.overview, ...sheet.views];
    const qs = new URLSearchParams({ lib: `/${libRel}`, loc: sheet.location, views: JSON.stringify(views), t: sheet.time ?? 0, shadow: 2048, params: JSON.stringify(sheet.params || {}) });
    const t0 = Date.now();
    await page.goto(`${base}/renderer/location.html?${qs}`);
    await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 120000 });
    const err = await page.evaluate(() => window.__error);
    if (err || errors.length) { console.error(`✗ ${sheet.id}: ${err || errors.join('\n')}`); failed = true; await page.close(); continue; }
    const res = await page.evaluate(() => window.__result);
    await page.close();

    const files = res.views.map((v, i) => { const f = `${sheet.id}.v${i}.png`; fs.writeFileSync(path.join(outDir, f), Buffer.from(v.png, 'base64')); return f; });
    const W = sheet.views.reduce((n, v) => n + v.w, 0);
    const label = (txt, size) => `drawtext=fontfile=label.ttf:text='${esc(txt)}':x=14:y=14:fontsize=${size}:fontcolor=white:box=1:boxcolor=0x000000@0.55:boxborderw=8`;
    const parts = [`[0:v]scale=${W}:-2,${label(`${sheet.title} — ${sheet.overview.label}`, 30)}[ov]`];
    sheet.views.forEach((v, i) => parts.push(`[${i + 1}:v]${label(v.label, 20)}[v${i}]`));
    parts.push(`${sheet.views.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${sheet.views.length}[row]`, '[ov][row]vstack=inputs=2[out]');
    const args = ['-y', '-hide_banner', '-loglevel', 'error'];
    files.forEach((f) => args.push('-i', f));
    await run(FFMPEG, [...args, '-filter_complex', parts.join(';'), '-map', '[out]', `${sheet.id}.png`], { cwd: outDir });
    files.forEach((f) => fs.unlinkSync(path.join(outDir, f)));

    const perView = res.views.map((v) => `${v.ms}ms/${v.calls} calls`).join(', ');
    console.log(`✓ ${sheet.id}: build ${res.buildMs} ms, ${res.stats.sourceMeshes} meshes → ${res.stats.drawCalls} batched, ${res.stats.pointLights} point lights, ${res.stats.particles} particles`);
    console.log(`   GPU per view: ${perView}  (total ${Date.now() - t0} ms)`);
    console.log(`   anchors: ${Object.keys(res.anchors).join(', ')}`);
  }
} finally {
  await browser.close(); server.close();
}
process.exit(failed ? 1 : 0);
