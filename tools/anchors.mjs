#!/usr/bin/env node
// Print a location's anchors (named positions) as JSON, by building it in the real renderer.
//   node tools/anchors.mjs <location-id> [--lib creative/story-bibles/<universe>/locations.json]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT, startServer } from './server.mjs';

const argv = process.argv.slice(2);
const loc = argv[0];
const libRel = argv.includes('--lib') ? argv[argv.indexOf('--lib') + 1] : 'creative/story-bibles/ashes-of-dharma/locations.json';
if (!loc) { console.error('usage: node tools/anchors.mjs <location-id>'); process.exit(2); }
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/render.json'), 'utf8'));
const server = await startServer();
const browser = await chromium.launch({ channel: cfg.browser.channel, headless: true, args: cfg.browser.args });
try {
  const page = await browser.newPage();
  const qs = new URLSearchParams({ lib: `/${libRel}`, loc, views: JSON.stringify([{ w: 32, h: 32, fov: 50, pos: [0, 5, 10], look: [0, 0, 0] }]), t: 0 });
  await page.goto(`http://127.0.0.1:${server.address().port}/renderer/location.html?${qs}`);
  await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 60000 });
  const err = await page.evaluate(() => window.__error);
  if (err) throw new Error(err);
  console.log(JSON.stringify(await page.evaluate(() => window.__result.anchors), null, 1));
} finally { await browser.close(); server.close(); }
