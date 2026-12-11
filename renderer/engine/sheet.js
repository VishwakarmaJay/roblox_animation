// Model-sheet renderer: lays out characters from a character library in a neutral studio
// so designs can be reviewed and approved before animation.
// URL params: lib=<characters.json url>, layout=<JSON {rows:[[{id,state,variant,yaw,label}]]}>, w, h
import * as THREE from 'three';
import { buildCharacter } from './character.js';
import { evalCharacter } from './timeline.js';

async function init() {
  const p = new URLSearchParams(location.search);
  const lib = await (await fetch(p.get('lib'))).json();
  const layout = JSON.parse(p.get('layout'));
  const W = Number(p.get('w')), H = Number(p.get('h'));
  const byId = Object.fromEntries(lib.characters.map((c) => [c.id, c]));

  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#262a33');
  scene.add(new THREE.HemisphereLight('#c8d4ff', '#3a3226', 1.1));
  const key = new THREE.DirectionalLight('#fff1dd', 2.2); key.position.set(6, 10, 12); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -20, right: 20, top: 12, bottom: -12, near: 1, far: 60 });
  key.shadow.bias = -0.0004; scene.add(key);
  const rim = new THREE.DirectionalLight('#9fb8ff', 1.4); rim.position.set(-8, 6, -10); scene.add(rim);

  const SPACING_X = 2.3, ROW_H = 3.4;
  const rows = layout.rows, cols = Math.max(...rows.map((r) => r.length));
  const slots = [];
  rows.forEach((row, ri) => {
    const y = (rows.length - 1 - ri) * ROW_H;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(cols * SPACING_X + 1, 0.1, 2.2), new THREE.MeshStandardMaterial({ color: '#3b404b', roughness: 0.95 }));
    floor.position.set(0, y - 0.05, 0); floor.receiveShadow = true; scene.add(floor);
    row.forEach((slot, ci) => {
      const def = byId[slot.id];
      if (!def) throw new Error(`No character "${slot.id}" in library`);
      const rig = buildCharacter(def, { state: slot.state, variant: slot.variant });
      const x = (ci - (row.length - 1) / 2) * SPACING_X;
      if (slot.tracks) {
        // Pose sheet: evaluate real animation tracks at slot.time, then re-centre in the slot.
        const st = evalCharacter([{ action: 'place', at: [0, 0, 0], facing: 0 }, ...slot.tracks], slot.time ?? 1);
        st.pos = [x + st.pos[0], y + st.pos[1], st.pos[2] * 0.3];
        st.yaw += slot.yaw || 0;
        rig.apply(st);
      } else rig.apply({ pos: [x, y, 0], yaw: slot.yaw || 0, walk: 0, phase: 0, headYaw: 0, talk: 0, react: 0, time: 0.6 });
      scene.add(rig.root);
      slots.push({ label: slot.label || slot.id, x, y });
    });
  });

  // Fit the whole grid: from below the bottom labels to above the tallest head (+title band).
  const bottom = -0.9, top = (rows.length - 1) * ROW_H + 3.3;
  const needH = (top - bottom) / 2, needW = (cols * SPACING_X) / 2 + 0.3;
  const halfH = Math.max(needH, needW * (H / W)), halfW = halfH * (W / H);
  const midY = (top + bottom) / 2;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 100);
  cam.position.set(0, midY + 0.6, 30); cam.lookAt(0, midY, 0);
  renderer.render(scene, cam);

  // Pixel position under each character, for labels drawn afterwards by FFmpeg.
  const v = new THREE.Vector3();
  window.__slots = slots.map((s) => {
    v.set(s.x, s.y - 0.2, 1.2).project(cam);
    return { label: s.label, px: Math.round((v.x + 1) / 2 * W), py: Math.round((1 - v.y) / 2 * H) };
  });
  const png = canvas.toDataURL('image/png');
  window.__png = png.slice(png.indexOf(',') + 1);
  window.__ready = true;
}

init().catch((e) => { window.__error = String(e && e.stack || e); });
