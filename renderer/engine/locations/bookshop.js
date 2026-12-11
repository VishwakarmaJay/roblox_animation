import * as THREE from 'three';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...extra });
const box = (scene, size, pos, material, cast = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
};

export function buildBookshop(scene, _env, profile) {
  scene.background = new THREE.Color('#f2cda8');
  scene.fog = new THREE.Fog('#f2cda8', 18, 42);
  scene.add(new THREE.HemisphereLight('#fff0d8', '#67534d', 1.25));
  const sun = new THREE.DirectionalLight('#ffe1aa', 2.1);
  sun.position.set(-5, 8, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), mat('#8a6653'));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.025; floor.receiveShadow = true; scene.add(floor);
  box(scene, [14, 7, 0.35], [0, 3.5, -5.2], mat('#d7b695'));
  box(scene, [0.25, 7, 14], [-7, 3.5, 0], mat('#e4c9a9'));
  box(scene, [0.25, 7, 14], [7, 3.5, 0], mat('#e4c9a9'));
  const glass = new THREE.MeshStandardMaterial({ color: '#b9e4f2', emissive: '#8bc9e8', emissiveIntensity: 0.38, roughness: 0.3 });
  box(scene, [3.2, 3.4, 0.08], [-4.45, 3.25, -5.0], glass, false);
  for (const [x, y, w, h] of [[-4.45, 1.5, 3.55, 0.16], [-4.45, 5.0, 3.55, 0.16], [-6.2, 3.25, 0.16, 3.65], [-2.7, 3.25, 0.16, 3.65], [-4.45, 3.25, 0.12, 3.4]])
    box(scene, [w, h, 0.18], [x, y, -4.88], mat('#f3dfc4'));
  const ray = new THREE.SpotLight('#ffe5b8', 10, 18, Math.PI / 5, 0.65, 1.4);
  ray.position.set(-4.4, 5.8, 0.5); ray.target.position.set(-0.5, 0, 2); scene.add(ray, ray.target);

  const wood = mat('#744b36'), shelf = mat('#98694b');
  for (const x of [-2.6, 0.0, 2.6]) {
    box(scene, [2.25, 4.8, 0.45], [x, 2.45, -4.65], wood);
    for (const y of [0.75, 1.85, 2.95, 4.05]) {
      box(scene, [2.3, 0.13, 0.62], [x, y, -4.28], shelf);
      for (let i = 0; i < 8; i++) {
        const colors = ['#df8298', '#6289a8', '#e4b94e', '#73876b', '#9c718c', '#d68a57'];
        const w = 0.16 + ((i * 7) % 4) * 0.025;
        box(scene, [w, 0.66 + ((i * 3) % 3) * 0.12, 0.12], [x - 0.92 + i * 0.25, y + 0.4, -4.25], mat(colors[(i + Math.round(x * 3)) % colors.length]));
      }
    }
  }
  box(scene, [3.1, 0.14, 1.6], [0.15, 0.58, 1.45], mat('#9b6847'));
  for (const x of [-1.25, 1.55]) for (const z of [0.85, 2.05]) box(scene, [0.14, 0.58, 0.14], [x, 0.29, z], wood);
  box(scene, [0.75, 0.16, 0.75], [-0.78, 0.93, 1.65], shelf);
  box(scene, [0.8, 0.82, 0.12], [-0.78, 1.35, 1.23], wood);
  for (const x of [-1.06, -0.5]) for (const z of [1.37, 1.93]) box(scene, [0.08, 0.92, 0.08], [x, 0.46, z], wood);
  const art = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.6, 0.04), mat('#f1d9a8'));
  art.position.set(0, 3.1, -4.96); scene.add(art);
  return { update() {} };
}
