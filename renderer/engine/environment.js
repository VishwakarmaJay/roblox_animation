// Environment presets. Each preset is a pure function of (spec, seed) -> scene objects.
import * as THREE from 'three';
import { rng } from './timeline.js';
import { buildVayugram } from './locations/vayugram.js';
import { buildTempleChamber, buildEscapePassage, buildForgottenShrine } from './locations/underground.js';
import { buildVardhan, buildTheDeep } from './locations/vardhan.js';
import { buildBookshop } from './locations/bookshop.js';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });

function nightForestPath(scene, env, profile) {
  const rand = rng(env.seed ?? 1);
  const sky = new THREE.Color('#0b1424');
  scene.background = sky;
  scene.fog = new THREE.FogExp2(sky, env.fogDensity ?? 0.06);

  // Lighting: cold moon key from behind, faint hemisphere fill.
  scene.add(new THREE.HemisphereLight('#3a4f7a', '#0c120c', 0.55));
  const moon = new THREE.DirectionalLight('#9db8ff', 1.1);
  moon.position.set(-6, 14, -12);
  moon.castShadow = true;
  moon.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
  Object.assign(moon.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.02;
  scene.add(moon);

  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#dfe8ff').multiplyScalar(2.2), fog: false }));
  moonDisc.position.set(5, 24, -70); scene.add(moonDisc);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), std('#1a2a1f'));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // Stone path tiles.
  const tileMats = ['#41464d', '#3a3f45', '#4a4f55'].map((c) => std(c, { roughness: 0.95 }));
  for (let z = -40; z < 30; z += 0.95) {
    for (const x of [-0.55, 0.45]) {
      const w = 0.8 + rand() * 0.2, d = 0.75 + rand() * 0.15;
      const tile = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), tileMats[Math.floor(rand() * 3)]);
      tile.position.set(x + (rand() - 0.5) * 0.12, 0.03, z + (rand() - 0.5) * 0.1);
      tile.rotation.y = (rand() - 0.5) * 0.12; tile.receiveShadow = true; scene.add(tile);
    }
  }

  // Block trees, both sides of the path.
  const trunkMat = std('#3d2a1d');
  const leafMats = ['#1f3d2a', '#24452f', '#1a3424'].map((c) => std(c));
  for (let i = 0; i < 90; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const x = side * (2.6 + rand() * 12), z = -45 + rand() * 70;
    const h = 2.2 + rand() * 2.5, g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, 0.45), trunkMat);
    trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk);
    let y = h, s = 2.2 + rand() * 1.2;
    const tiers = 2 + Math.floor(rand() * 2);
    for (let k = 0; k < tiers; k++) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), leafMats[Math.floor(rand() * 3)]);
      leaf.position.y = y + s * 0.3; leaf.rotation.y = rand() * Math.PI;
      leaf.castShadow = true; leaf.receiveShadow = true; g.add(leaf);
      y += s * 0.55; s *= 0.68;
    }
    g.position.set(x, 0, z); g.rotation.y = rand() * Math.PI; scene.add(g);
  }

  // Grass tufts and rocks (instanced, cheap).
  const tuft = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), std('#2b4a30'), 700);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 700; i++) {
    let x = (rand() - 0.5) * 30; if (Math.abs(x) < 1.1) x += Math.sign(x || 1) * 1.2;
    e.set((rand() - 0.5) * 0.4, rand() * 3, (rand() - 0.5) * 0.4); q.setFromEuler(e);
    const sc = 0.6 + rand() * 0.9;
    m.compose(new THREE.Vector3(x, 0.12 * sc, -40 + rand() * 65), q, new THREE.Vector3(1, sc, 1));
    tuft.setMatrixAt(i, m);
  }
  tuft.receiveShadow = true; scene.add(tuft);
  for (let i = 0; i < 40; i++) {
    const s = 0.2 + rand() * 0.5, rock = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.6, s * 0.8), std('#50555c'));
    let x = (rand() - 0.5) * 20; if (Math.abs(x) < 1.4) x += Math.sign(x || 1) * 1.5;
    rock.position.set(x, s * 0.25, -40 + rand() * 65); rock.rotation.y = rand() * 3;
    rock.castShadow = true; rock.receiveShadow = true; scene.add(rock);
  }

  // Drifting firefly motes: positions are a pure function of time.
  const N = 90, seeds = [];
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) seeds.push([(rand() - 0.5) * 14, 0.4 + rand() * 3, -18 + rand() * 26, rand() * 10]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({
    color: new THREE.Color('#ffd27a').multiplyScalar(3), size: 0.05, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(motes);

  return {
    update(t) {
      for (let i = 0; i < N; i++) {
        const [x, y, z, p] = seeds[i];
        pos[i * 3] = x + Math.sin(t * 0.4 + p) * 0.4;
        pos[i * 3 + 1] = y + Math.sin(t * 0.7 + p * 1.3) * 0.25;
        pos[i * 3 + 2] = z + Math.cos(t * 0.3 + p) * 0.4;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export const ENVIRONMENT_PRESETS = {
  cozy_bookshop: buildBookshop,
  night_forest_path: nightForestPath,
  vayugram: buildVayugram,
  temple_chamber: buildTempleChamber,
  escape_passage: buildEscapePassage,
  forgotten_shrine: buildForgottenShrine,
  vardhan: buildVardhan,
  the_deep: buildTheDeep,
};

export function buildEnvironment(scene, env, profile) {
  const preset = ENVIRONMENT_PRESETS[env.preset];
  if (!preset) throw new Error(`Unknown environment preset: ${env.preset}`);
  return preset(scene, env, profile);
}
