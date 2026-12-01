// Shot renderer. Loaded in a browser page; driven frame-by-frame by tools/make.mjs.
// Usage: index.html?episode=<url to episode.json>&shot=<id>&profile=<json>
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { evalCharacter, evalProp, sampleCamera } from './timeline.js';
import { buildCharacter } from './character.js';
import { buildEnvironment } from './environment.js';
import { buildProp } from './props.js';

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
  const env = buildEnvironment(scene, episode.environment, profile);

  const characters = {};
  for (const def of episode.characters) {
    const rig = buildCharacter(def); scene.add(rig.root); characters[def.id] = rig;
    if (!shot.characters?.[def.id]) rig.root.visible = false;
  }
  const props = {};
  for (const def of episode.props) { const p = buildProp(def); scene.add(p.object); props[def.id] = p; }

  const camera = new THREE.PerspectiveCamera(shot.camera.fov, width / height, 0.1, 300);

  // Bloom renders into float targets; MSAA on the composer keeps edges smooth.
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1); composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));
  if (profile.bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.55, 0.5, 0.9));
  composer.addPass(new OutputPass());

  const fps = episode.fps;
  const frameCount = Math.round(shot.duration * fps);

  function renderFrame(i) {
    const t = i / fps;
    env.update(t);
    for (const [id, rig] of Object.entries(characters)) {
      const tracks = shot.characters?.[id];
      if (tracks) rig.apply(evalCharacter(tracks, t));
    }
    for (const [id, p] of Object.entries(props)) p.apply(evalProp(shot.props?.[id], t));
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
