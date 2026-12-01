// Shared, cached materials so identical colours reuse one GPU material.
import * as THREE from 'three';

const cache = new Map();

export function std(color, opts = {}) {
  const key = `std|${color}|${JSON.stringify(opts)}`;
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
  return cache.get(key);
}

export function glow(color, intensity = 3, opts = {}) {
  const key = `glow|${color}|${intensity}|${JSON.stringify(opts)}`;
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4, ...opts }));
  return cache.get(key);
}

export function flat(color, opts = {}) {
  const key = `flat|${color}|${JSON.stringify(opts)}`;
  if (!cache.has(key)) cache.set(key, new THREE.MeshBasicMaterial({ color, ...opts }));
  return cache.get(key);
}
