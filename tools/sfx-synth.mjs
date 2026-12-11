#!/usr/bin/env node
// Synthesise the studio's own sound-effect library with FFmpeg (no downloads, no licences: ours, CC0-equivalent).
//   npm run sfx            -> assets/audio/sfx/synth/<name>.wav (48 kHz mono, peak-normalised) + index.json
// Each recipe is an FFmpeg lavfi graph; aevalsrc expressions use t (seconds) and random(n).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './server.mjs';
import { FFMPEG, run } from './media.mjs';

const R = 48000;
const ev = (expr, d) => `aevalsrc='${expr}':d=${d}:s=${R}`;
const noise = (c, d, a = 0.8) => `anoisesrc=d=${d}:c=${c}:a=${a}:r=${R}`;

// name: { d: seconds, graph: lavfi chain producing [out]-less mono audio, desc }
const RECIPES = {
  temple_bell: { d: 7, desc: 'Deep bronze temple bell strike with long inharmonic decay',
    graph: ev('0.5*sin(2*PI*98*t)*exp(-0.35*t)+0.42*sin(2*PI*196.5*t)*exp(-0.5*t)+0.3*sin(2*PI*235*t)*exp(-0.7*t)+0.22*sin(2*PI*294*t)*exp(-0.9*t)+0.16*sin(2*PI*412*t)*exp(-1.3*t)+0.1*sin(2*PI*529*t)*exp(-1.8*t)+0.07*sin(2*PI*667*t)*exp(-2.4*t)+0.25*(random(0)-0.5)*exp(-40*t)', 7) + ',aecho=0.8:0.7:120|240:0.3|0.2,lowpass=f=5000' },
  bell_distant: { d: 6, desc: 'Same bell, far away (Ep 4 echo)',
    graph: ev('0.5*sin(2*PI*98*t)*exp(-0.4*t)+0.35*sin(2*PI*196.5*t)*exp(-0.6*t)+0.2*sin(2*PI*235*t)*exp(-0.8*t)+0.12*sin(2*PI*294*t)*exp(-1.1*t)', 6) + ',lowpass=f=900,aecho=0.8:0.9:300|620|900:0.45|0.3|0.2' },
  heartbeat: { d: 1.0, desc: 'One heartbeat (lub-dub)',
    graph: ev('0.9*sin(2*PI*52*t)*exp(-28*t)*lt(t,0.18)+0.65*sin(2*PI*46*(t-0.26))*exp(-30*(t-0.26))*gte(t,0.26)', 1.0) + ',lowpass=f=160' },
  rumble_low: { d: 5, desc: 'Deep earth/stone rumble',
    graph: noise('brown', 5, 0.9) + ",lowpass=f=90,volume='0.4+0.6*sin(PI*t/5)':eval=frame," + 'afade=t=in:d=0.8,afade=t=out:st=3.8:d=1.2' },
  wind_strong: { d: 10, desc: 'Strong gusting wind (loopable bed)',
    graph: noise('brown', 10, 0.9) + ",lowpass=f=700,highpass=f=60,volume='0.45+0.35*sin(2*PI*0.17*t)+0.2*sin(2*PI*0.43*t)':eval=frame" },
  fire_crackle: { d: 8, desc: 'Burning wood: low roar + crackles (loopable bed)',
    graph: `${noise('brown', 8, 0.6)},lowpass=f=400[r];${ev('if(gt(random(1),0.9965),0.9*(random(2)-0.5),0)', 8)},highpass=f=900,lowpass=f=6000,aecho=0.6:0.3:7:0.4[c];[r][c]amix=inputs=2:normalize=0` },
  whoosh: { d: 0.9, desc: 'Fast air whoosh (swings, throws)',
    graph: noise('pink', 0.9, 0.9) + ",bandpass=f=1100:w=900,volume='sin(PI*t/0.9)^2':eval=frame" },
  impact_boom: { d: 2.5, desc: 'Heavy body/stone impact with low boom',
    graph: ev('0.9*sin(2*PI*(70-30*t)*t)*exp(-3*t)+0.5*(random(3)-0.5)*exp(-18*t)', 2.5) + ',lowpass=f=1200' },
  body_thud: { d: 0.6, desc: 'Body hitting ground',
    graph: ev('0.8*sin(2*PI*65*t)*exp(-14*t)+0.4*(random(4)-0.5)*exp(-30*t)', 0.6) + ',lowpass=f=700' },
  sword_clash: { d: 1.2, desc: 'Steel-on-steel clash with metallic ring',
    graph: ev('0.6*(random(5)-0.5)*exp(-60*t)+0.22*sin(2*PI*1873*t)*exp(-5*t)+0.18*sin(2*PI*2931*t)*exp(-6*t)+0.14*sin(2*PI*4417*t)*exp(-8*t)+0.1*sin(2*PI*6229*t)*exp(-10*t)', 1.2) + ',highpass=f=250' },
  sword_swing: { d: 0.5, desc: 'Blade swish',
    graph: noise('white', 0.5, 0.8) + ",bandpass=f=2600:w=1800,volume='sin(PI*t/0.5)^3':eval=frame" },
  chain_rattle: { d: 1.4, desc: 'Iron chain lash and rattle',
    graph: ev('if(gt(random(6),0.997),1,0)*0.5*(sin(2*PI*3100*t)+sin(2*PI*4700*t)+sin(2*PI*2300*t))', 1.4) + ',aecho=0.6:0.4:9|17:0.5|0.3,highpass=f=1200,afade=t=out:st=0.9:d=0.5' },
  chain_crash: { d: 2.0, desc: 'Massive chain slamming a door',
    graph: `${ev('0.9*sin(2*PI*(55-20*t)*t)*exp(-2.5*t)+0.4*(random(7)-0.5)*exp(-12*t)', 2)}[b];${ev('if(gt(random(8),0.993),1,0)*0.4*(sin(2*PI*2900*t)+sin(2*PI*4300*t))*exp(-1.5*t)', 2)},highpass=f=1500[c];[b][c]amix=inputs=2:normalize=0` },
  stone_grind: { d: 3.0, desc: 'Heavy stone door grinding open',
    graph: noise('brown', 3, 0.9) + ",bandpass=f=260:w=300,tremolo=f=23:d=0.6,volume='0.6+0.4*sin(2*PI*0.7*t)':eval=frame,afade=t=in:d=0.2,afade=t=out:st=2.4:d=0.6" },
  mechanism_click: { d: 0.8, desc: 'Metallic latch / token mechanism',
    graph: ev('0.7*sin(2*PI*2200*t)*exp(-60*t)+0.6*sin(2*PI*1500*(t-0.25))*exp(-50*(t-0.25))*gte(t,0.25)+0.5*sin(2*PI*180*(t-0.25))*exp(-20*(t-0.25))*gte(t,0.25)', 0.8) },
  magic_hum: { d: 6, desc: 'Golden energy hum (loopable)',
    graph: ev('0.25*sin(2*PI*220*t+0.6*sin(2*PI*5*t))+0.18*sin(2*PI*330.5*t)+0.12*sin(2*PI*440*t+0.3*sin(2*PI*3*t))+0.08*sin(2*PI*660.7*t)', 6) + ",tremolo=f=0.7:d=0.4" },
  crystal_pulse: { d: 2.0, desc: 'Black crystal pulse: sub thump + glassy shimmer',
    graph: ev('0.8*sin(2*PI*48*t)*exp(-4*t)+0.12*sin(2*PI*1760*t)*exp(-3*t)+0.1*sin(2*PI*2349*t)*exp(-3.5*t)+0.08*sin(2*PI*3136*t)*exp(-4*t)', 2) },
  whispers: { d: 6, desc: 'Eerie whispering texture (no words)',
    graph: noise('pink', 6, 0.8) + ",bandpass=f=1700:w=1200,tremolo=f=6.3:d=0.9,tremolo=f=2.1:d=0.8,aecho=0.7:0.6:80|170:0.4|0.3,volume='0.5+0.5*sin(2*PI*0.25*t)':eval=frame" },
  drum_hit: { d: 3.0, desc: 'Cinematic deep drum hit',
    graph: ev('0.95*sin(2*PI*(62-18*t)*t)*exp(-2.2*t)+0.35*(random(9)-0.5)*exp(-25*t)', 3) + ',lowpass=f=900,aecho=0.8:0.6:90|200:0.35|0.2' },
  thunder: { d: 6, desc: 'Thunder crack and long rumble',
    graph: noise('brown', 6, 1) + ",lowpass=f=400,volume='min(1,12*t)*exp(-0.45*t)':eval=frame,aecho=0.8:0.7:300|700:0.4|0.25" },
  flame_burst: { d: 2.5, desc: 'Divine fire wave: whoosh into roaring flame',
    graph: `${noise('pink', 2.5, 0.9)},bandpass=f=900:w=1400,volume='min(1,6*t)*exp(-1.1*t)':eval=frame[n];${ev('0.6*sin(2*PI*(90-40*t)*t)*exp(-1.8*t)', 2.5)}[b];[n][b]amix=inputs=2:normalize=0` },
  roar: { d: 2.4, desc: 'Monstrous growl/roar (Dantak transformation), synthetic',
    graph: `${ev('0.6*sin(2*PI*(80+25*sin(2*PI*1.3*t))*t)+0.3*sin(2*PI*(121+30*sin(2*PI*1.1*t))*t)', 2.4)},tremolo=f=31:d=0.7[v];${noise('brown', 2.4, 0.8)},bandpass=f=500:w=500[n];[v][n]amix=inputs=2:normalize=0,volume='min(1,4*t)*min(1,(2.4-t)*2)':eval=frame,lowpass=f=2500` },
  armour_crack: { d: 1.2, desc: 'Armour plates cracking/spiking',
    graph: ev('if(gt(random(10),0.996),0.9*(random(11)-0.5),0)+0.3*sin(2*PI*140*t)*exp(-6*t)', 1.2) + ',aecho=0.7:0.5:13|29:0.5|0.3' },
  sub_drop: { d: 3.0, desc: 'Ominous sub-bass drop (reveals, cliffhangers)',
    graph: ev('0.9*sin(2*PI*(70*exp(-0.7*t))*t)*min(1,8*t)*exp(-0.5*t)', 3) },
  ember_fizz: { d: 3.0, desc: 'Soft ember fizz / sparks (loopable)',
    graph: noise('white', 3, 0.35) + ',highpass=f=3500,tremolo=f=13:d=0.8' },
};

const outDir = path.join(ROOT, 'assets/audio/sfx/synth');
fs.mkdirSync(outDir, { recursive: true });
const index = {};
for (const [name, r] of Object.entries(RECIPES)) {
  const file = path.join(outDir, `${name}.wav`);
  const graph = r.graph.includes('[') ? `${r.graph},atrim=0:${r.d},loudnorm=I=-18:TP=-3,aresample=${R}[out]` : `${r.graph},atrim=0:${r.d},loudnorm=I=-18:TP=-3,aresample=${R}[out]`;
  await run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-filter_complex', graph, '-map', '[out]', '-ac', '1', '-ar', String(R), file]);
  index[name] = { file: path.relative(ROOT, file).split(path.sep).join('/'), seconds: r.d, desc: r.desc, licence: 'own (synthesised in tools/sfx-synth.mjs)' };
  process.stdout.write(`${name} `);
}
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index, null, 2));
console.log(`\nsynth sfx: ${Object.keys(index).length} files -> ${path.relative(ROOT, outDir)}`);
