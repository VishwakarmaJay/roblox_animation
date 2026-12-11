// Merge static meshes by material into a handful of draw calls (big win for block-built sets).
// Meshes (or ancestors) flagged userData.dynamic are left alone; the caller adds those separately.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const KEEP = new Set(['position', 'normal', 'uv']);

export function batchStatic(root) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  let source = 0;
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    for (let p = o; p; p = p.parent) if (p.userData.dynamic) return;
    const key = `${o.material.uuid}|${o.castShadow}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o); source++;
  });
  const out = new THREE.Group(); out.name = 'static-batched';
  for (const list of groups.values()) {
    const geos = list.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (!KEEP.has(a)) g.deleteAttribute(a);
      g.applyMatrix4(m.matrixWorld);
      return g;
    });
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(merged, list[0].material);
    mesh.castShadow = list[0].castShadow; mesh.receiveShadow = true;
    out.add(mesh);
  }
  out.userData.stats = { sourceMeshes: source, drawCalls: out.children.length };
  return out;
}

// Collect dynamic subtrees (userData.dynamic) with their world transforms, detached from root.
export function extractDynamic(root) {
  root.updateMatrixWorld(true);
  const found = [];
  root.traverse((o) => { if (o.userData.dynamic && !found.some((f) => isAncestor(f, o))) found.push(o); });
  for (const o of found) {
    const m = o.matrixWorld.clone();
    o.parent.remove(o);
    m.decompose(o.position, o.quaternion, o.scale);
  }
  return found;
}
const isAncestor = (a, b) => { for (let p = b.parent; p; p = p.parent) if (p === a) return true; return false; };
