#!/usr/bin/env node
// Render character model sheets for design review.
//   npm run sheets                                   # default: Ashes of Dharma
//   node tools/model-sheet.mjs --sheets creative/story-bibles/<universe>/model-sheets.json
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT, startServer } from './server.mjs';
import { FFMPEG, run } from './media.mjs';

const argv = process.argv.slice(2);
const sheetsRel = argv[argv.indexOf('--sheets') + 1] && argv.includes('--sheets')
  ? argv[argv.indexOf('--sheets') + 1] : 'creative/story-bibles/ashes-of-dharma/model-sheets.json';

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, sheetsRel), 'utf8'));
const renderCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/render.json'), 'utf8'));
const universe = path.basename(path.dirname(sheetsRel));
const outDir = path.join(ROOT, 'output', 'model-sheets', universe);
fs.mkdirSync(outDir, { recursive: true });
const font = path.join(outDir, 'label.ttf');
fs.copyFileSync('C:/Windows/Fonts/arialbd.ttf', font);

// drawtext needs ':' and '\'' escaped inside text.
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/%/g, ' pct').replace(/'/g, "\u2019");

const server = await startServer();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: renderCfg.browser.channel, headless: true, args: renderCfg.browser.args });
let failed = false;
try {
  for (const sheet of cfg.sheets) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const qs = new URLSearchParams({ lib: `/${cfg.library}`, layout: JSON.stringify({ rows: sheet.rows }), w: sheet.width, h: sheet.height });
    const t0 = Date.now();
    await page.goto(`${base}/renderer/sheet.html?${qs}`);
    await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 60000 });
    const err = await page.evaluate(() => window.__error);
    if (err || errors.length) { console.error(`✗ ${sheet.id}: ${err || errors.join('\n')}`); failed = true; await page.close(); continue; }
    const { png, slots } = await page.evaluate(() => ({ png: window.__png, slots: window.__slots }));
    await page.close();
    const raw = path.join(outDir, `${sheet.id}.raw.png`);
    fs.writeFileSync(raw, Buffer.from(png, 'base64'));
    const fs_ = Math.round(sheet.width / 95);
    const filters = [
      `drawtext=fontfile=label.ttf:text='${esc(sheet.title)}':x=40:y=30:fontsize=${fs_ * 1.6}:fontcolor=white`,
      ...slots.map((s) => `drawtext=fontfile=label.ttf:text='${esc(s.label)}':x=${s.px}-text_w/2:y=${s.py + 8}:fontsize=${fs_}:fontcolor=0xd8dde8:box=1:boxcolor=0x000000@0.45:boxborderw=6`),
    ];
    await run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', path.basename(raw), '-vf', filters.join(','), `${sheet.id}.png`], { cwd: outDir });
    fs.unlinkSync(raw);
    console.log(`✓ ${sheet.id} (${slots.length} figures) in ${Date.now() - t0} ms -> ${path.relative(ROOT, path.join(outDir, sheet.id + '.png'))}`);
  }
} finally {
  await browser.close(); server.close();
}
process.exit(failed ? 1 : 0);
