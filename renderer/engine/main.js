// Shot renderer. Loaded in a browser page; driven frame-by-frame by tools/make.mjs.
// Usage: index.html?episode=<url to episode.json>&shot=<id>&profile=<json>
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { evalCharacter, evalProp, sampleCamera, sampleObjectKeys } from './timeline.js';
import { buildCharacter } from './character.js';
import { buildEnvironment } from './environment.js';
import { buildProp } from './props.js';
import { createEffect } from './effects.js';

async function init() {
  const params = new URLSearchParams(location.search);
  const episode = await (await fetch(params.get('episode'))).json();
  const shot = episode.shots.find((s) => s.id === params.get('shot'));
  if (!shot) throw new Error(`Shot not found: ${params.get('shot')}`);
  const profile = JSON.parse(params.get('profile'));
  const { width, height } = profile;

  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const libCache = {};
  const library = async (universe, file) => {
    const key = `${universe}/${file}`;
    if (!libCache[key]) libCache[key] = await (await fetch(`/creative/story-bibles/${universe}/${file}`)).json();
    return libCache[key];
  };

  // Environment: inline preset, or a named location from a universe library; shot-level overrides win.
  // Merge the shot override FIRST, so a shot can switch to a different location entirely.
  let envDef = { ...episode.environment, ...(shot.environment || {}) };
  if (envDef.location) {
    const locs = await library(envDef.library, 'locations.json');
    const loc = locs.locations.find((l) => l.id === envDef.location);
    if (!loc) throw new Error(`Unknown location ${envDef.location}`);
    const { preset, variant, seed, ...rest } = { ...episode.environment, ...(shot.environment || {}) };
    envDef = { ...loc, ...rest, ...(preset ? { preset } : {}), ...(variant ? { variant } : {}), ...(seed !== undefined ? { seed } : {}) };
  }
  const env = buildEnvironment(scene, envDef, profile);

  // Characters: inline definition, or a locked design from a universe library (+ story state).
  const characters = {};
  for (const def of episode.characters) {
    let full = def;
    if (def.library) {
      const lib = await library(def.library, 'characters.json');
      const base = lib.characters.find((c) => c.id === (def.character || def.id));
      if (!base) throw new Error(`Unknown library character ${def.character || def.id}`);
      full = { ...base, id: def.id };
    }
    const state = shot.characterStates?.[def.id] ?? def.state;
    const rig = buildCharacter(full, { state, variant: def.variant });
    scene.add(rig.root); characters[def.id] = rig;
    if (!shot.characters?.[def.id]) rig.root.visible = false;
  }
  const props = {};
  for (const def of episode.props) { const p = buildProp(def); scene.add(p.object); props[def.id] = p; }
  const effects = (shot.effects || []).map((spec) => createEffect(spec, { scene, characters, env }));

  const camera = new THREE.PerspectiveCamera(shot.camera.fov, width / height, 0.1, 400);

  // Bloom renders into float targets; MSAA on the composer keeps edges smooth.
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1); composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));
  if (profile.bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.55, 0.5, 0.9));
  composer.addPass(new OutputPass());

  const fps = episode.fps;
  const frameCount = Math.round(shot.duration * fps);

  // Dialogue-driven lip sync: every line placed in this shot animates its speaker's mouth from the
  // recorded loudness envelope, so episodes never hand-author talk tracks.
  if (episode.voiceLines) {
    const man = await (await fetch(`/assets/audio/dialogue/${episode.voiceLines}/manifest.json`)).json();
    for (const d of episode.dialogue || []) {
      if (d.shot !== shot.id || !d.line) continue;
      const L = man.lines[d.line];
      if (!L) throw new Error(`Unknown voice line ${d.line}`);
      (shot.characters[d.character] ||= []).push({ action: 'talk', start: d.start, env: L.env, fps: L.fps });
    }
  } else {
    // Plain episode dialogue still drives a procedural mouth and small speaking motion.
    for (const d of episode.dialogue || []) {
      if (d.shot !== shot.id || d.offscreen) continue;
      (shot.characters[d.character] ||= []).push({ action: 'talk', start: d.start, end: d.end });
    }
  }

  function renderFrame(i) {
    const t = i / fps;
    env.update(t);
    for (const [id, rig] of Object.entries(characters)) {
      const tracks = shot.characters?.[id];
      if (tracks) rig.apply(evalCharacter(tracks, t));
    }
    for (const [id, p] of Object.entries(props)) {
      const state = evalProp(shot.props?.[id], t);
      p.apply(state);
      if (p.origin) p.object.position.y = p.origin.y + state.offsetY;
    }
    for (const fx of effects) fx.update(t);
    // Animated set objects exposed by the location (e.g. the falling beam, the bell pivot):
    // shot.objects = { name: [{ t, pos?: [x,y,z], rot?: [x,y,z] }] }, eased between keys.
    for (const [name, keys] of Object.entries(shot.objects || {})) {
      const obj = env.objects?.[name];
      if (!obj) throw new Error(`Location has no animatable object "${name}"`);
      const k = sampleObjectKeys(keys, t);
      if (k.pos) obj.position.set(...k.pos);
      if (k.rot) obj.rotation.set(...k.rot);
    }
    const cam = sampleCamera(shot.camera, t);
    camera.fov = cam.fov; camera.updateProjectionMatrix();
    camera.position.set(...cam.pos); camera.lookAt(...cam.look);
    const t0 = performance.now();
    composer.render();
    const gl = renderer.getContext(); gl.finish();
    return performance.now() - t0;
  }

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  window.__info = {
    frameCount,
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    triangles: 0,
  };
  renderFrame(0);
  window.__info.triangles = renderer.info.render.triangles;
  window.__info.drawCalls = renderer.info.render.calls;

  // Render frame i, return {ms, png(base64)}.
  window.renderFrame = (i) => {
    const ms = renderFrame(i);
    const png = canvas.toDataURL('image/png');
    return { ms, png: png.slice(png.indexOf(',') + 1) };
  };
  window.__ready = true;
}

init().catch((e) => { window.__error = String(e && e.stack || e); });
