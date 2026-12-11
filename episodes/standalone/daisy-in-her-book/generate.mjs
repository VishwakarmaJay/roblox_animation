import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const girlAt = (yaw = 0, pose = 'read_book') => [
  { action: 'place', at: [-0.78, 0, 1.65], facing: yaw },
  { action: 'clip', clip: 'sit_chair', start: 0, hold: true },
  { action: 'clip', clip: pose, start: 0.08, hold: true },
];
const boyAt = (yaw = 0, pose = null) => [
  { action: 'place', at: [1.32, 0, 2.25], facing: yaw },
  ...(pose ? [{ action: 'clip', clip: pose, start: 0.15, hold: true }] : []),
  { action: 'look', keys: [[0, -8], [2, 0], [5, 6], [7.5, 0]] },
];
const propsFor = (book = true, noteAt = null, unrollAt = null, listAt = null, listUnroll = null) => ({
  book: book ? [{ event: 'appear', at: 0, fade: 0.1 }] : [],
  note: noteAt === null ? [] : [
    { event: 'appear', at: noteAt, fade: 0.15 },
    { event: 'drop', at: noteAt, height: 0.42, duration: 0.45 },
    ...(unrollAt === null ? [] : [{ event: 'unroll', at: unrollAt, duration: 2.8 }]),
  ],
  list: listAt === null ? [] : [
    { event: 'appear', at: listAt, fade: 0.15 },
    ...(listUnroll === null ? [] : [{ event: 'unroll', at: listUnroll, duration: 2.8 }]),
  ],
});

const episode = {
  id: 'daisy-in-her-book', title: 'The Daisy in Her Book', fps: 30, duration: 45,
  logline: 'A book-loving girl keeps pressed daisies and a very long, very harmless list of things that annoy her.',
  characters: [
    { id: 'girl', asset: 'temporary_chubby_reader', body: 'blocky_humanoid_chubby', accessories: ['hair_long_braid', 'hair_face_frame', 'pink_ribbon', 'aesthetic_cardigan', 'soft_smile'], colors: { skin: '#d9a47e', hair: '#302228', shirt: '#80b8dc', pants: '#f4d75e', shoes: '#f6e8da', eyes: '#37232a' }, voice: 'Microsoft Zira Desktop' },
    { id: 'boy', asset: 'temporary_bookshop_boy', audioRate: 0.88, colors: { skin: '#b97852', hair: '#38271f', shirt: '#6b809d', pants: '#4b5363', shoes: '#302d35', eyes: '#241c20' }, voice: 'Microsoft Zira Desktop' },
    { id: 'narrator', asset: 'offscreen_narrator', colors: { skin: '#d9a679', hair: '#3b2416', shirt: '#2a9d8f', pants: '#2b3a55', shoes: '#1c1c1c', eyes: '#141414' }, voice: 'Microsoft Zira Desktop' },
  ],
  environment: { preset: 'cozy_bookshop', seed: 12 },
  props: [
    { id: 'book', type: 'open_book', position: [-0.45, 0.68, 1.95], rotationY: -0.3 },
    { id: 'note', type: 'note', position: [0.55, 0.68, 1.95], rotationY: 0.08 },
    { id: 'list', type: 'note', position: [0.15, 0.025, 2.65], rotationY: 0.06 },
  ],
  shots: [
    { id: 's01', name: 'A little ritual', duration: 7, camera: { fov: 38, keys: [{ t: 0, pos: [-0.7, 3.0, 7.4], look: [-0.6, 1.2, 1.65] }, { t: 7, pos: [-0.75, 2.55, 6.2], look: [-0.7, 1.2, 1.65] }] }, characters: { girl: [...girlAt(-5), { action: 'clip', clip: 'reach', start: 2.8, end: 3.5, hold: true }] }, props: propsFor(), objects: {} },
    { id: 's02', name: 'The question', duration: 5, camera: { fov: 36, keys: [{ t: 0, pos: [1.45, 2.8, -0.6], look: [1.32, 1.5, 2.25] }, { t: 5, pos: [1.3, 2.45, -0.1], look: [1.32, 1.5, 2.25] }] }, characters: { boy: [{ action: 'place', at: [1.32, 0, 4.5], facing: 0 }, { action: 'walk', from: [1.32, 0, 4.5], to: [1.32, 0, 2.25], start: 0, end: 1.6 }, { action: 'clip', clip: 'curious', start: 1.45, hold: true }] }, props: propsFor(), objects: {} },
    { id: 's03', name: 'A little sunshine', duration: 5, camera: { fov: 34, keys: [{ t: 0, pos: [-0.45, 2.65, 7.4], look: [-0.78, 1.55, 1.65] }, { t: 5, pos: [-0.62, 2.4, 6.4], look: [-0.78, 1.55, 1.65] }] }, characters: { girl: girlAt(0, 'shy_smile') }, props: propsFor(), objects: {} },
    { id: 's04', name: 'The note', duration: 8, camera: { fov: 32, keys: [{ t: 0, pos: [0.2, 3.5, 5.5], look: [0.38, 1.25, 1.35] }, { t: 8, pos: [0.2, 2.8, 4.5], look: [0.38, 1.25, 1.35] }] }, characters: {}, props: propsFor(true, 0.4), objects: {} },
    { id: 's05', name: 'The very long list', duration: 6, camera: { fov: 35, keys: [{ t: 0, pos: [0.15, 7.2, 6.7], look: [0.15, 0, 3.15] }, { t: 6, pos: [0.15, 6.7, 6.2], look: [0.15, 0, 3.15] }] }, characters: {}, props: propsFor(false, null, null, 0.15, 0.45), objects: {} },
    { id: 's06', name: 'Just a silly list', duration: 8, camera: { fov: 34, keys: [{ t: 0, pos: [-0.45, 2.55, 7.0], look: [-0.78, 1.55, 1.65] }, { t: 8, pos: [-0.6, 2.35, 6.25], look: [-0.78, 1.55, 1.65] }] }, characters: { girl: girlAt(0, 'gentle_talk') }, props: propsFor(true), objects: {} },
    { id: 's07', name: 'The pink ribbon', duration: 6, camera: { fov: 31, keys: [{ t: 0, pos: [-0.2, 2.7, 7.0], look: [-0.78, 1.85, 1.65] }, { t: 6, pos: [-0.45, 2.45, 6.0], look: [-0.78, 1.85, 1.65] }] }, characters: { girl: girlAt(0, 'cheerful_finish') }, props: propsFor(true), objects: {} },
  ],
  dialogue: [
    { shot: 's01', character: 'narrator', start: 0.55, end: 5.7, text: 'She loved books. And she saved daisies between the pages.' },
    { shot: 's02', character: 'boy', start: 1.8, end: 4.8, text: 'Why keep a daisy in your book?' },
    { shot: 's03', character: 'girl', start: 0.7, end: 4.5, text: 'So I can keep a little sunshine.' },
    { shot: 's04', character: 'boy', start: 0.8, end: 6.8, text: 'Things I’ll remember: people who say calm down… people who bend book pages…', offscreen: true },
    { shot: 's05', character: 'girl', start: 0.3, end: 2.6, text: 'It’s a very short list.', offscreen: true },
    { shot: 's05', character: 'boy', start: 2.8, end: 5.8, text: 'This is a very long list.', offscreen: true },
    { shot: 's06', character: 'girl', start: 0.2, end: 5.6, text: 'It’s just my silly list of things that annoy me. I don’t do anything with it.' },
    { shot: 's06', character: 'girl', start: 5.75, end: 7.9, text: 'I just remember.' },
    { shot: 's07', character: 'girl', start: 0.65, end: 5.6, text: 'My humour is dark… but with a pink ribbon on it' },
  ],
  captions: [
    { shot: 's01', start: 0.35, end: 2.4, style: 'hook', text: 'A little sunshine, saved between the pages.' },
    { shot: 's07', start: 0.35, end: 6, style: 'endcard', text: 'THE DAISY IN HER BOOK' },
  ],
  audio: [
    { cue: 'bookshop ambience', type: 'wind', start: 0, end: 45, volume: 0.09 },
    { cue: 'warm whimsical score', type: 'music', track: 'wonder', start: 0, end: 45, volume: 0.13, loop: true, fadeIn: 1.2, fadeOut: 1.7 },
    { cue: 'page turn', type: 'sfx', sfx: 'cloth', variant: 1, shot: 's01', start: 2.8, volume: 0.3 },
    { cue: 'note drop', type: 'sfx', sfx: 'cloth', variant: 3, shot: 's04', start: 0.4, volume: 0.36 },
    { cue: 'paper unfurl', type: 'sfx', sfx: 'cloth', variant: 2, shot: 's05', start: 0.45, volume: 0.38 },
  ],
};

fs.writeFileSync(path.join(dir, 'episode.json'), `${JSON.stringify(episode, null, 2)}\n`);
console.log(`Wrote ${path.relative(process.cwd(), path.join(dir, 'episode.json'))}`);
