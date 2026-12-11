// Episode spec validation. Rejects malformed or inconsistent JSON before any rendering starts.
import { CLIPS } from '../renderer/engine/clips.js';

const ACTIONS = new Set(['place', 'walk', 'run', 'jump', 'clip', 'turn', 'look', 'talk', 'react']);
const PROP_EVENTS = new Set(['flicker', 'off', 'appear', 'unroll', 'drop']);
const CAPTION_STYLES = new Set(['hook', 'dialogue', 'endcard']);
const AUDIO_TYPES = new Set(['wind', 'footsteps', 'electric_crackle', 'sting', 'drone', 'sample', 'music', 'sfx']);
const EFFECTS = new Set(['fire', 'smoke', 'flow', 'stream', 'burst', 'aura', 'chain', 'sparks', 'debris', 'lightning']); // mirrors renderer/engine/effects.js

const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(isNum);

export function validateEpisode(ep) {
  const errors = [];
  const err = (path, msg) => errors.push(`${path}: ${msg}`);
  const need = (obj, key, path, check, msg) => { if (!check(obj?.[key])) err(`${path}.${key}`, msg); };

  need(ep, 'id', '$', (v) => typeof v === 'string' && /^[a-z0-9-]+$/.test(v), 'lowercase id required');
  need(ep, 'title', '$', (v) => typeof v === 'string' && v.length > 0, 'title required');
  need(ep, 'fps', '$', (v) => v === 30, 'fps must be 30');
  for (const k of ['characters', 'props', 'shots', 'dialogue', 'captions', 'audio']) need(ep, k, '$', Array.isArray, 'array required');
  if (errors.length) return { ok: false, errors };

  const charIds = new Set(ep.characters.map((c) => c.id));
  const propIds = new Set(ep.props.map((p) => p.id));
  const shotById = new Map();
  ep.characters.forEach((c, i) => {
    need(c, 'id', `$.characters[${i}]`, (v) => typeof v === 'string', 'id required');
    if (c.library) return; // locked design from a universe library; resolved at render time
    for (const k of ['skin', 'hair', 'shirt', 'pants', 'shoes', 'eyes'])
      if (!/^#[0-9a-fA-F]{6}$/.test(c.colors?.[k] ?? '')) err(`$.characters[${i}].colors.${k}`, 'hex colour required');
  });
  if (!ep.environment || !(ep.environment.preset || (ep.environment.location && ep.environment.library))) err('$.environment', 'preset, or location + library, required');
  ep.props.forEach((p, i) => need(p, 'position', `$.props[${i}]`, isVec3, '[x,y,z] required'));

  let total = 0;
  ep.shots.forEach((s, i) => {
    const P = `$.shots[${i}]`;
    if (shotById.has(s.id)) err(`${P}.id`, 'duplicate shot id');
    shotById.set(s.id, s);
    need(s, 'duration', P, (v) => isNum(v) && v > 0 && v <= 30, 'duration 0-30 s');
    total += s.duration || 0;
    const keys = s.camera?.keys;
    if (!Array.isArray(keys) || keys.length < 1) err(`${P}.camera.keys`, 'at least one key');
    else keys.forEach((k, j) => { if (!isNum(k.t) || !isVec3(k.pos) || !isVec3(k.look)) err(`${P}.camera.keys[${j}]`, 't,pos,look required'); });
    if (!isNum(s.camera?.fov) || s.camera.fov < 10 || s.camera.fov > 100) err(`${P}.camera.fov`, 'fov 10-100');
    for (const [cid, tracks] of Object.entries(s.characters || {})) {
      if (!charIds.has(cid)) err(`${P}.characters.${cid}`, 'unknown character');
      tracks.forEach((tr, j) => {
        const TP = `${P}.characters.${cid}[${j}]`;
        if (!ACTIONS.has(tr.action)) err(TP, `unknown action "${tr.action}"`);
        if (['walk', 'run', 'jump'].includes(tr.action) && (!isVec3(tr.from) || !isVec3(tr.to) || !(tr.end > tr.start))) err(TP, `${tr.action} needs from,to,start<end`);
        if (tr.action === 'clip') {
          if (!CLIPS[tr.clip]) err(TP, `unknown clip "${tr.clip}" (known: ${Object.keys(CLIPS).join(', ')})`);
          if (!isNum(tr.start)) err(TP, 'clip needs start');
        }
        if (['turn', 'talk'].includes(tr.action) && !(tr.end > tr.start)) err(TP, 'start<end required');
        if ('end' in tr && tr.end > s.duration + 1e-6) err(TP, 'ends after shot');
      });
    }
    (s.effects || []).forEach((fx, j) => {
      const FP = `${P}.effects[${j}]`;
      if (!EFFECTS.has(fx.type)) err(FP, `unknown effect "${fx.type}"`);
      if (fx.type === 'chain' && (!isVec3(fx.from) || !isVec3(fx.to))) err(FP, 'chain needs from,to');
      if (fx.attach && !charIds.has(fx.attach.character)) err(FP, `attach: unknown character "${fx.attach.character}"`);
      if (fx.at && !isVec3(fx.at)) err(FP, 'at must be [x,y,z]');
    });
    for (const [pid, evs] of Object.entries(s.props || {})) {
      if (!propIds.has(pid)) err(`${P}.props.${pid}`, 'unknown prop');
      evs.forEach((ev, j) => { if (!PROP_EVENTS.has(ev.event)) err(`${P}.props.${pid}[${j}]`, `unknown event "${ev.event}"`); });
    }
  });
  if (total < 1 || total > 60) err('$.shots', `total duration ${total}s outside 1-60 s (Shorts limit)`);
  // Season episodes declare their format (season.json format.episodeSeconds, e.g. [45, 60]); tests and POCs omit it.
  if (ep.durationRange) {
    const [lo, hi] = ep.durationRange;
    if (!(isNum(lo) && isNum(hi) && lo <= hi)) err('$.durationRange', '[min, max] seconds required');
    else if (total < lo - 1e-6 || total > hi + 1e-6) err('$.shots', `total duration ${+total.toFixed(3)}s outside the season format ${lo}-${hi} s`);
  }

  const inShot = (item, P) => {
    const s = shotById.get(item.shot);
    if (item.shot && !s) return err(P, `unknown shot "${item.shot}"`);
    const dur = s ? s.duration : total;
    if (isNum(item.start) && isNum(item.end) && !(item.end > item.start)) err(P, 'start<end required');
    if (isNum(item.end) && item.end > dur + 1e-6) err(P, `ends at ${item.end}s, past ${dur}s`);
  };
  ep.dialogue.forEach((d, i) => { inShot(d, `$.dialogue[${i}]`); if (!charIds.has(d.character)) err(`$.dialogue[${i}]`, 'unknown character'); if (!d.text) err(`$.dialogue[${i}]`, 'text required'); });
  ep.captions.forEach((c, i) => { inShot(c, `$.captions[${i}]`); if (!CAPTION_STYLES.has(c.style)) err(`$.captions[${i}].style`, 'unknown style'); });
  ep.audio.forEach((a, i) => { inShot(a, `$.audio[${i}]`); if (!AUDIO_TYPES.has(a.type)) err(`$.audio[${i}].type`, `unknown type "${a.type}"`); });

  return { ok: errors.length === 0, errors, totalDuration: total };
}

// Absolute (episode) start time of every shot.
export function shotOffsets(ep) {
  const out = {}; let t = 0;
  for (const s of ep.shots) { out[s.id] = t; t += s.duration; }
  return out;
}
