// Prop library. Each prop type builds geometry and exposes apply(state).
import * as THREE from 'three';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });

function lantern(def) {
  const g = new THREE.Group();
  const iron = std('#26221f', { metalness: 0.4, roughness: 0.5 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), std('#4a3424'));
  post.position.y = 0.65; post.castShadow = true; g.add(post);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), iron); base.position.y = 1.33; g.add(base);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), iron); cap.position.y = 1.78; g.add(cap);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), iron); top.position.y = 1.86; g.add(top);
  for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), iron);
    bar.position.set(x, 1.55, z); g.add(bar);
  }
  const glowMat = new THREE.MeshStandardMaterial({ color: '#ffcf7a', emissive: '#ffad42', emissiveIntensity: 3 });
  const flame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), glowMat);
  flame.position.y = 1.55; g.add(flame);
  const light = new THREE.PointLight('#ffae55', 9, 0, 2);
  light.position.y = 1.55; light.castShadow = true;
  light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.002; light.shadow.radius = 4;
  g.add(light);
  const baseIntensity = light.intensity;
  return {
    object: g,
    apply(s) {
      light.intensity = baseIntensity * s.light;
      glowMat.emissiveIntensity = 3 * s.light;
      flame.visible = s.light > 0.01;
    },
  };
}

function glowingEyes() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b2f').multiplyScalar(4), fog: false, transparent: true });
  for (const x of [-0.17, 0.17]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.02), m);
    e.position.x = x; g.add(e);
  }
  return {
    object: g,
    apply(s) { m.opacity = s.visible; g.visible = s.visible > 0.001; },
  };
}

export const PROP_TYPES = { lantern, glowing_eyes: glowingEyes };

export function buildProp(def) {
  const factory = PROP_TYPES[def.type];
  if (!factory) throw new Error(`Unknown prop type: ${def.type}`);
  const p = factory(def);
  p.object.position.set(...def.position);
  if (def.rotationY) p.object.rotation.y = def.rotationY;
  return p;
}
