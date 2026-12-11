#!/usr/bin/env node
// Grab frames from a rendered MP4 at given times and tile them into one review image.
//   node tools/contact-sheet.mjs <video.mp4> <out.png> <cols> <t1,t2,...> [tileWidth]
import path from 'node:path';
import { FFMPEG, run } from './media.mjs';

const [video, out, colsArg, timesArg, wArg] = process.argv.slice(2);
if (!video || !out || !timesArg) { console.error('usage: contact-sheet <video> <out.png> <cols> <t1,t2,...> [tileWidth]'); process.exit(2); }
const times = timesArg.split(',').map(Number), cols = Number(colsArg) || 4, W = Number(wArg) || 240, H = Math.round(W * 16 / 9);
const rows = Math.ceil(times.length / cols);
const args = ['-y', '-hide_banner', '-loglevel', 'error'];
for (const t of times) args.push('-ss', String(t), '-i', video);
const parts = times.map((t, i) => `[${i}:v]trim=end_frame=1,scale=${W}:${H},drawtext=text='${t.toFixed(1)}s':x=6:y=h-24:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.6[v${i}]`);
// Pad to a full grid with black tiles.
const n = rows * cols;
for (let i = times.length; i < n; i++) parts.push(`color=c=black:s=${W}x${H}:d=0.04[v${i}]`);
const layout = Array.from({ length: n }, (_, i) => `${(i % cols) * W}_${Math.floor(i / cols) * H}`).join('|');
parts.push(`${Array.from({ length: n }, (_, i) => `[v${i}]`).join('')}xstack=inputs=${n}:layout=${layout}`);
await run(FFMPEG, [...args, '-filter_complex', parts.join(';'), '-frames:v', '1', path.resolve(out)]);
console.log(`contact sheet: ${times.length} frames -> ${out}`);
