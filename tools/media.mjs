// FFmpeg helpers: audio cue synthesis, offline TTS, captions (ASS), probing and QA.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { footstepTimes } from '../renderer/engine/timeline.js';
import { shotOffsets } from './spec.mjs';

const require = createRequire(import.meta.url);
export const FFMPEG = require('ffmpeg-static');
export const FFPROBE = require('ffprobe-static').path;

export function run(cmd, args, { cwd, input } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, windowsHide: true });
    let out = '', errOut = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (errOut += d));
    p.on('error', reject);
    p.on('close', (code) => code === 0 ? resolve({ out, err: errOut })
      : reject(new Error(`${path.basename(cmd)} exited ${code}\n${errOut.split('\n').slice(-15).join('\n')}`)));
    if (input) p.stdin.end(input);
  });
}

export async function probe(file) {
  const { out } = await run(FFPROBE, ['-v', 'error', '-show_format', '-show_streams', '-count_frames', '-of', 'json', file]);
  return JSON.parse(out);
}

export async function countFrames(file) {
  try {
    const j = await probe(file);
    const v = j.streams.find((s) => s.codec_type === 'video');
    return Number(v?.nb_read_frames ?? 0);
  } catch { return 0; }
}

// Mouth-movement envelope for lip sync: RMS at 30 fps from 8 kHz mono PCM, normalised to 0..1 with a soft knee.
export async function envelope(file) {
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

// Offline Windows SAPI text-to-speech. Text goes via env var to avoid shell escaping.
export async function synthSpeech(text, voice, outFile) {
  const script = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer;` +
    ` try { $s.SelectVoice($env:TTS_VOICE) } catch {}; $s.Rate = 0; $s.SetOutputToWaveFile($env:TTS_OUT); $s.Speak($env:TTS_TEXT); $s.Dispose()`;
  await new Promise((resolve, reject) => {
    const p = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], {
      env: { ...process.env, TTS_TEXT: text, TTS_VOICE: voice || '', TTS_OUT: outFile }, windowsHide: true,
    });
    let e = ''; p.stderr.on('data', (d) => (e += d));
    p.on('close', (c) => (c === 0 && fs.existsSync(outFile) ? resolve() : reject(new Error(`TTS failed: ${e}`))));
  });
}

// Each cue type is an FFmpeg lavfi source graph producing mono audio of `dur` seconds.
const CUE_SOURCES = {
  wind: (dur) => `anoisesrc=d=${dur}:c=brown:a=0.7:r=48000,lowpass=f=380,highpass=f=35,volume='0.55+0.45*sin(2*PI*0.13*t)':eval=frame`,
  footstep: () => `anoisesrc=d=0.16:c=brown:a=1:r=48000,lowpass=f=900,highpass=f=70,afade=t=in:d=0.004,afade=t=out:st=0.015:d=0.14:curve=exp`,
  electric_crackle: (dur) => `anoisesrc=d=${dur}:c=white:a=0.5:r=48000,bandpass=f=2800:w=1800,tremolo=f=17:d=0.95,tremolo=f=5.3:d=0.7`,
  sting: () => `aevalsrc='0.9*sin(2*PI*(58-14*t)*t)*exp(-1.3*t)+0.16*sin(2*PI*622*t)*exp(-1.8*t)+0.14*sin(2*PI*659*t)*exp(-1.8*t)':d=3.2:s=48000`,
  drone: (dur) => `aevalsrc='0.3*sin(2*PI*55*t)*(0.6+0.4*sin(2*PI*0.5*t))+0.14*sin(2*PI*82.4*t+2*sin(2*PI*0.3*t))+0.09*sin(2*PI*116.5*t)':d=${dur}:s=48000,afade=t=in:d=1.2`,
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Build the full episode soundtrack -> work/audio.wav on three buses (sfx, dialogue, music).
// Music is side-chain ducked under dialogue. Returns a cue list for the report.
export async function buildSoundtrack(ep, workDir, total) {
  const offsets = shotOffsets(ep);
  const inputs = []; // { src | file, loop?, delay, volume, label, bus, pre (extra filter chain) }
  const cues = [];
  const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/audio/catalogue.json'), 'utf8'));
  for (const a0 of ep.audio) {
    let a = a0;
    const base = a.shot ? offsets[a.shot] : 0;
    if (a.type === 'footsteps') {
      const shot = ep.shots.find((s) => s.id === a.shot);
      const times = footstepTimes(shot.characters[a.character], ep.fps);
      const steps = a.surface ? catalogue.sfx[`footsteps_${a.surface}`]?.files : null;
      if (a.surface && !steps) throw new Error(`audio cue ${a.cue}: unknown footstep surface "${a.surface}"`);
      times.forEach((t, i) => inputs.push(steps
        ? { file: path.join(ROOT, steps[i % steps.length]), delay: base + t, volume: a.volume * (i % 2 ? 0.85 : 1), label: 'footstep', bus: 'sfx' }
        : { src: CUE_SOURCES.footstep(), delay: base + t, volume: a.volume * (i % 2 ? 0.8 : 1), label: 'footstep', bus: 'sfx' }));
      cues.push({ cue: a.cue, count: times.length, surface: a.surface, at: times.map((t) => +(base + t).toFixed(2)) });
      continue;
    }
    if (a.type === 'sfx') {
      // Catalogue sound by purpose: variant picks among recordings; an optional synth layer is mixed under it.
      const entry = catalogue.sfx[a.sfx];
      if (!entry) throw new Error(`audio cue ${a.cue}: unknown sfx "${a.sfx}"`);
      const file = entry.files[(a.variant ?? 0) % entry.files.length];
      const layer = a.layer === false ? null : entry.layer;
      inputs.push({ file: path.join(ROOT, file), delay: base + (a.start ?? 0), volume: a.volume ?? 1, label: a.cue, bus: 'sfx' });
      if (layer) inputs.push({ file: path.join(ROOT, layer), delay: base + (a.start ?? 0), volume: (a.volume ?? 1) * (a.layerVolume ?? 0.5), label: `${a.cue}_layer`, bus: 'sfx' });
      cues.push({ cue: a.cue, sfx: a.sfx, file, layer, at: +(base + (a.start ?? 0)).toFixed(2) });
      continue;
    }
    if (a.type === 'music' && a.track) {
      const m = catalogue.music[a.track];
      if (!m) throw new Error(`audio cue ${a.cue}: unknown music track "${a.track}"`);
      a = { ...a, file: m.file, credit: m.credit };
    }
    const start = a.start ?? 0;
    const dur = a.end !== undefined ? +(a.end - start).toFixed(3) : undefined;
    if (a.type === 'sample' || a.type === 'music') {
      // { file (repo-relative), start, end?|duration?, loop?, rate? (pitch/speed), fadeIn?, fadeOut?, volume }
      const file = path.join(ROOT, a.file);
      if (!fs.existsSync(file)) throw new Error(`audio cue ${a.cue}: missing file ${a.file}`);
      const d = dur ?? a.duration;
      const pre = [
        a.rate ? `asetrate=48000*${a.rate},aresample=48000` : null,
        a.offset ? `atrim=start=${a.offset},asetpts=PTS-STARTPTS` : null,
        d ? `atrim=0:${d}` : null,
        `afade=t=in:d=${a.fadeIn ?? (a.type === 'music' ? 1.0 : 0.005)}`,
        d ? `afade=t=out:st=${Math.max(0, d - (a.fadeOut ?? (a.type === 'music' ? 1.5 : 0.05)))}:d=${a.fadeOut ?? (a.type === 'music' ? 1.5 : 0.05)}` : null,
      ].filter(Boolean).join(',');
      inputs.push({ file, loop: !!a.loop, delay: base + start, volume: a.volume ?? 1, label: a.cue, bus: a.type === 'music' ? 'music' : 'sfx', pre });
      cues.push({ cue: a.cue, file: a.file, at: +(base + start).toFixed(2), dur: d, credit: a.credit });
      continue;
    }
    inputs.push({ src: CUE_SOURCES[a.type](dur), delay: base + start, volume: a.volume, label: a.cue, bus: 'sfx' });
    cues.push({ cue: a.cue, at: +(base + start).toFixed(2), dur });
  }
  for (const [i, d] of ep.dialogue.entries()) {
    let wav = d.file ? path.join(ROOT, d.file) : null;
    if (!wav) { // legacy: synthesise with Windows SAPI (POC only)
      if (ep.voiceMode === 'human-recordings') {
        cues.push({ cue: d.line || `dialogue_${i}`, character: d.character,
          at: +(offsets[d.shot] + d.start).toFixed(2), recordingRequired: true });
        continue;
      }
      const char = ep.characters.find((c) => c.id === d.character);
      wav = path.join(workDir, `dialogue_${i}.wav`);
      await synthSpeech(d.text, char.voice, wav);
    }
    const spoken = Number((await probe(wav)).format.duration);
    const window = d.end - d.start;
    const speaker = ep.characters.find((c) => c.id === d.character);
    const rate = speaker?.audioRate;
    const pre = rate && rate !== 1 ? `asetrate=48000*${rate},aresample=48000,atempo=${(1 / rate).toFixed(5)}` : undefined;
    inputs.push({ file: wav, pre, delay: offsets[d.shot] + d.start, volume: d.volume ?? (d.file ? 1.0 : 1.6), label: d.line || `dialogue_${i}`, bus: 'dialogue' });
    cues.push({ cue: d.line || `dialogue_${i}`, character: d.character, at: +(offsets[d.shot] + d.start).toFixed(2), dur: +spoken.toFixed(2), lipSyncWindow: +window.toFixed(2),
      warning: !d.file && spoken > window + 0.35 ? `speech ${spoken.toFixed(2)}s longer than talk window ${window.toFixed(2)}s` : undefined });
  }

  const args = ['-y', '-hide_banner'];
  for (const inp of inputs) {
    if (inp.file) { if (inp.loop) args.push('-stream_loop', '-1'); args.push('-i', inp.file); }
    else args.push('-f', 'lavfi', '-i', inp.src);
  }
  const chains = inputs.map((inp, i) =>
    `[${i}:a]aformat=sample_rates=48000:channel_layouts=mono${inp.pre ? ',' + inp.pre : ''},${inp.loop ? `atrim=0:${total},` : ''}volume=${inp.volume.toFixed(3)},adelay=${Math.round(inp.delay * 1000)}:all=1,apad=whole_dur=${total}[a${i}]`);
  const bus = (name) => inputs.map((inp, i) => (inp.bus === name ? `[a${i}]` : '')).join('');
  const graph = [...chains];
  const parts = [];
  for (const name of ['sfx', 'dialogue', 'music']) {
    const ins = bus(name), n = (ins.match(/\[/g) || []).length;
    if (!n) continue;
    graph.push(`${ins}amix=inputs=${n}:normalize=0:duration=longest[${name}]`); parts.push(name);
  }
  // Dialogue priority: music AND the sfx/ambience bus are side-chain ducked under the voice bus, and the voice bus is
  // lifted and evened out, so lines sit ~10 dB over the bed (measured: before this, some lines were <1 dB over it).
  const final = parts.map((p) => `[${p}]`);
  if (parts.includes('dialogue')) {
    const ducked = parts.filter((p) => p !== 'dialogue');
    graph.push(`[dialogue]acompressor=threshold=0.1:ratio=3:attack=5:release=120:makeup=2.4,asplit=${ducked.length + 1}[dlg]${ducked.map((p) => `[key_${p}]`).join('')}`);
    for (const p of ducked) {
      const opts = p === 'music' ? 'threshold=0.015:ratio=10:attack=20:release=450' : 'threshold=0.015:ratio=5:attack=10:release=300';
      graph.push(`[${p}][key_${p}]sidechaincompress=${opts}[${p}d]`);
    }
    for (let i = 0; i < final.length; i++) final[i] = parts[i] === 'dialogue' ? '[dlg]' : `[${parts[i]}d]`;
  }
  graph.push(`${final.join('')}amix=inputs=${final.length}:normalize=0:duration=longest,` +
    `atrim=0:${total},afade=t=in:d=0.3,afade=t=out:st=${total - 0.6}:d=0.6,alimiter=limit=0.89,aformat=channel_layouts=stereo[out]`);
  const graphFile = path.join(workDir, 'audio_graph.txt');
  fs.writeFileSync(graphFile, graph.join(';\n'));
  const out = path.join(workDir, 'audio.wav');
  await run(FFMPEG, [...args, '-filter_complex_script', graphFile, '-map', '[out]', '-ar', '48000', '-t', String(total), out]);
  return { file: out, cues };
}

const assTime = (s) => {
  const cs = Math.round(s * 100), h = Math.floor(cs / 360000), m = Math.floor(cs / 6000) % 60, sec = Math.floor(cs / 100) % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};

// Caption styles (ASS). PlayRes is 1080x1920; libass scales for preview sizes.
export function writeCaptions(ep, file) {
  const offsets = shotOffsets(ep);
  const lines = [];
  const items = [
    ...ep.captions.map((c) => ({ ...c })),
    ...ep.dialogue.map((d) => {
      const shotDur = ep.shots.find((s) => s.id === d.shot).duration;
      return { shot: d.shot, start: d.start, end: Math.min(d.end + 0.4, shotDur), style: 'dialogue', text: d.text };
    }),
  ];
  for (const c of items) {
    const s = offsets[c.shot] + c.start, e = offsets[c.shot] + c.end;
    const fx = c.style === 'endcard' ? '{\\fad(350,0)}' : '{\\fad(150,150)}';
    lines.push({ s, e, line: `Dialogue: 0,${assTime(s)},${assTime(e)},${c.style},,0,0,0,,${fx}${c.text.replace(/\n/g, '\\N')}` });
  }
  lines.sort((a, b) => a.s - b.s);
  const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: hook,Arial Black,64,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,7,3,8,90,90,330,1
Style: dialogue,Arial Black,66,&H0000E6FF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,7,3,2,90,90,560,1
Style: endcard,Arial Black,88,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,3,0,1,8,4,2,60,60,430,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${lines.map((l) => l.line).join('\n')}
`;
  fs.writeFileSync(file, ass);
  return lines.map((l) => ({ start: +l.s.toFixed(2), end: +l.e.toFixed(2) }));
}

// Final QA on the assembled MP4.
export async function validateFinal(file, expect) {
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass, detail });
  let j;
  try { j = await probe(file); add('readable', true, 'ffprobe parsed file'); }
  catch (e) { add('readable', false, String(e.message).slice(0, 200)); return { pass: false, checks }; }
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  const [num, den] = (v?.avg_frame_rate || '0/1').split('/').map(Number);
  const fps = num / den, dur = Number(j.format.duration), frames = Number(v?.nb_read_frames);
  add('resolution', v?.width === expect.width && v?.height === expect.height, `${v?.width}x${v?.height}`);
  add('aspect 9:16', Math.abs(v?.width / v?.height - 9 / 16) < 0.001, (v?.width / v?.height).toFixed(4));
  add('frame rate 30', Math.abs(fps - 30) < 0.01, fps.toFixed(3));
  add('video codec h264', v?.codec_name === 'h264' && v?.pix_fmt === 'yuv420p', `${v?.codec_name} ${v?.pix_fmt}`);
  add('audio aac present', a?.codec_name === 'aac', `${a?.codec_name} ${a?.sample_rate}Hz ${a?.channels}ch`);
  add('duration', Math.abs(dur - expect.duration) < 0.1, `${dur.toFixed(3)}s (expected ${expect.duration}s)`);
  add('frame count', frames === expect.frames, `${frames} (expected ${expect.frames})`);
  const vDur = Number(v?.duration), aDur = Number(a?.duration);
  add('a/v sync (stream lengths)', Math.abs(vDur - aDur) < 0.05, `video ${vDur.toFixed(3)}s, audio ${aDur.toFixed(3)}s`);

  const { err } = await run(FFMPEG, ['-hide_banner', '-i', file, '-vf', 'blackdetect=d=0.2:pix_th=0.04', '-af', 'volumedetect', '-f', 'null', '-']);
  const blacks = [...err.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => `${m[1]}-${m[2]}s`);
  add('no black frames (>=0.2s)', blacks.length === 0, blacks.length ? blacks.join(', ') : 'none');
  const mean = Number(err.match(/mean_volume: (-?[\d.]+) dB/)?.[1]);
  const max = Number(err.match(/max_volume: (-?[\d.]+) dB/)?.[1]);
  add('audio not silent', mean > -45, `mean ${mean} dB, peak ${max} dB`);
  add('audio not clipping', max < -0.1, `peak ${max} dB`);
  add('captions within duration', expect.captions.every((c) => c.start >= 0 && c.end <= expect.duration + 0.01), `${expect.captions.length} captions`);
  return { pass: checks.every((c) => c.pass), checks, sizeBytes: Number(j.format.size) };
}
