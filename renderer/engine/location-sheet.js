// Location-sheet renderer: builds one location exactly as episodes will (same lighting,
// bloom and tone mapping), then renders a list of camera views.
// URL params: lib=<locations.json url>, loc=<id>, views=<JSON [{w,h,fov,pos,look}]>, t=<seconds>, shadow=<map size>
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildEnvironment } from './environment.js';

async function init() {
  const p = new URLSearchParams(location.search);
  const lib = await (await fetch(p.get('lib'))).json();
  const base = lib.locations.find((l) => l.id === p.get('loc'));
  if (!base) throw new Error(`No location "${p.get('loc')}"`);
  const loc = { ...base, ...JSON.parse(p.get('params') || '{}') }; // sheet can preview states (door open, eye open...)
  const views = JSON.parse(p.get('views'));
  const t = Number(p.get('t') || 0);
  const maxW = Math.max(...views.map((v) => v.w)), maxH = Math.max(...views.map((v) => v.h));

  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const tBuild = performance.now();
  const env = buildEnvironment(scene, loc, { shadowMapSize: Number(p.get('shadow') || 2048) });
  env.update(t);
  const buildMs = performance.now() - tBuild;

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const target = new THREE.WebGLRenderTarget(maxW, maxH, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(maxW, maxH), 0.55, 0.5, 0.9);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  const out = [];
  for (const v of views) {
    renderer.setSize(v.w, v.h, false); composer.setPixelRatio(1); composer.setSize(v.w, v.h);
    camera.fov = v.fov; camera.aspect = v.w / v.h; camera.updateProjectionMatrix();
    camera.position.set(...v.pos); camera.lookAt(...v.look);
    renderer.info.autoReset = false; renderer.info.reset();
    const t0 = performance.now();
    composer.render(); renderer.getContext().finish();
    const ms = performance.now() - t0;
    const png = canvas.toDataURL('image/png');
    out.push({ ms: +ms.toFixed(1), calls: renderer.info.render.calls, png: png.slice(png.indexOf(',') + 1) });
  }
  window.__result = { buildMs: +buildMs.toFixed(0), stats: env.stats, anchors: env.anchors, views: out };
  window.__ready = true;
}

init().catch((e) => { window.__error = String(e && e.stack || e); });
