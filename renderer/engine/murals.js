// Original murals painted procedurally as low-res pixel art (scaled up with nearest filtering
// so they match the block style). Deterministic: same variant -> same pixels.
import * as THREE from 'three';
import { rng } from './timeline.js';

const W = 192, H = 120; // painting resolution; displayed blocky

function canvas() { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }
function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const px = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

// Weathered plaster: base colour with deterministic speckle and cracks.
function plaster(ctx, rand, base, dark) {
  px(ctx, 0, 0, W, H, base);
  for (let i = 0; i < 900; i++) px(ctx, rand() * W, rand() * H, 1, 1, rand() < 0.5 ? dark : 'rgba(255,240,210,0.08)');
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); let x = rand() * W, y = rand() * H; ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rand() - 0.5) * 18; y += (rand() - 0.5) * 18; ctx.lineTo(x, y); } ctx.stroke(); }
  px(ctx, 0, 0, W, 4, '#3b2a18'); px(ctx, 0, H - 4, W, 4, '#3b2a18'); px(ctx, 0, 0, 4, H, '#3b2a18'); px(ctx, W - 4, 0, 4, H, '#3b2a18');
  for (let x = 6; x < W - 6; x += 8) px(ctx, x, 5, 4, 2, '#b8862a');
}

function wheel(ctx, cx, cy, r, col) {
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke(); }
  px(ctx, cx - 3, cy - 3, 6, 6, col);
}

// A small kingdom emblem: walls + tower, in its own colour.
function kingdom(ctx, x, y, col, roof) {
  px(ctx, x - 9, y - 3, 18, 9, col); px(ctx, x - 9, y - 6, 3, 3, col); px(ctx, x - 3, y - 6, 3, 3, col); px(ctx, x + 6, y - 6, 3, 3, col);
  px(ctx, x - 3, y - 14, 6, 11, col); px(ctx, x - 4, y - 17, 8, 3, roof); px(ctx, x - 1, y + 1, 2, 5, '#1a120a');
}

function vein(ctx, rand, x0, y0, x1, y1, col, width = 2) {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x0, y0);
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const u = i / n, j = i < n ? (rand() - 0.5) * 10 : 0;
    ctx.lineTo(x0 + (x1 - x0) * u + j, y0 + (y1 - y0) * u + (rand() - 0.5) * 8 * (i < n));
  }
  ctx.stroke();
}

const KINGDOMS = [['#b5452f', '#7a2a1a'], ['#2f6fa5', '#1d4466'], ['#3f8a4a', '#24512b'], ['#a5872f', '#6a561a'], ['#7a3fa5', '#4a2466'], ['#2fa59a', '#1a5f59'], ['#c06a2a', '#7a3f14']];

/**
 * Seven kingdoms bound by the golden wheel (Ep 2).
 * variant: 'veins' — black corruption spreading over several kingdoms (S2)
 *          'revealed' — plus dark lines from every corrupted kingdom to the royal fortress (S4)
 */
export function sevenKingdomsMural(variant = 'veins') {
  const [c, ctx] = canvas(); const rand = rng(21);
  plaster(ctx, rand, '#c9b38a', 'rgba(90,60,30,0.18)');
  const cx = W / 2, cy = H / 2 - 4, R = 40;
  const pts = KINGDOMS.map((_, i) => { const a = -Math.PI / 2 + (i / 7) * Math.PI * 2; return [cx + Math.cos(a) * R * 1.75, cy + Math.sin(a) * R * 0.95]; });
  ctx.strokeStyle = '#c9952e'; ctx.lineWidth = 2;
  for (const [x, y] of pts) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); }
  wheel(ctx, cx, cy, 16, '#d9a53a');
  pts.forEach(([x, y], i) => kingdom(ctx, x, y + 4, KINGDOMS[i][0], KINGDOMS[i][1]));
  const corrupted = [1, 3, 4, 6];
  const vr = rng(33);
  for (const k of corrupted) {
    const [x, y] = pts[k];
    for (let v = 0; v < 4; v++) vein(ctx, vr, x + (vr() - 0.5) * 6, y, x + (vr() - 0.5) * 34, y + (vr() - 0.5) * 26, '#0d0a08', 1 + (v === 0));
    vein(ctx, vr, x, y, cx + (x - cx) * 0.45, cy + (y - cy) * 0.45, '#0d0a08', 2);
  }
  if (variant === 'revealed') {
    // The royal fortress: large dark citadel at the bottom centre, linked to every corrupted kingdom.
    const fx = cx, fy = H - 16;
    px(ctx, fx - 20, fy - 8, 40, 12, '#1a1014'); for (let i = -2; i <= 2; i++) px(ctx, fx + i * 8 - 2, fy - 12, 4, 4, '#1a1014');
    px(ctx, fx - 6, fy - 24, 12, 16, '#1a1014'); px(ctx, fx - 8, fy - 28, 16, 4, '#5a0d0a');
    px(ctx, fx - 2, fy - 20, 4, 4, '#ff2a1a'); // royal sigil eye
    for (const k of corrupted) { const [x, y] = pts[k]; vein(ctx, vr, x, y + 4, fx + (x - fx) * 0.1, fy - 10, '#2a0605', 3); }
  }
  return texture(c);
}

/** Prophecy mural (Ep 5): seven kingdoms below, a divine rider on a white horse in a radiant sky. */
export function prophecyMural() {
  const [c, ctx] = canvas(); const rand = rng(57);
  plaster(ctx, rand, '#1f2a3a', 'rgba(0,0,0,0.25)');
  // Radiant disc behind the rider.
  const sx = W / 2, sy = 42;
  for (let r = 34; r > 0; r -= 4) { ctx.fillStyle = `rgba(255,${190 + (34 - r) * 2},80,${0.08 + (34 - r) * 0.012})`; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,215,120,0.5)'; ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 36, sy + Math.sin(a) * 36); ctx.lineTo(sx + Math.cos(a) * 46, sy + Math.sin(a) * 46); ctx.stroke(); }
  // White horse, rearing to the right; head low and forward so nothing reads as a horn.
  const hx = sx - 22, hy = 60, white = '#f2efe6', shade = '#c9c4b6', mane = '#d9c27a';
  px(ctx, hx, hy, 32, 12, white);                // body
  px(ctx, hx + 28, hy - 8, 8, 14, white);        // chest/neck, angled forward
  px(ctx, hx + 33, hy - 12, 13, 7, white);       // head, pointing forward-down (right)
  px(ctx, hx + 44, hy - 9, 3, 4, shade);         // muzzle
  px(ctx, hx + 33, hy - 14, 3, 3, shade);        // ear (short, behind the head)
  px(ctx, hx + 26, hy - 12, 4, 12, mane);        // mane along the neck
  px(ctx, hx + 2, hy + 12, 5, 14, shade); px(ctx, hx + 10, hy + 12, 5, 14, white); // hind legs planted
  px(ctx, hx + 26, hy + 8, 5, 8, white); px(ctx, hx + 30, hy + 4, 10, 5, white);   // forelegs raised
  px(ctx, hx - 7, hy + 1, 8, 4, shade); px(ctx, hx - 10, hy + 4, 4, 9, shade);     // tail
  // Rider: clearly a person — head, torso, legs astride, cape; sword raised up and BACK (left), away from the horse's head.
  const gold = '#e7b545', goldD = '#b8862a', blade = '#fff4cf';
  px(ctx, hx + 12, hy - 18, 11, 18, gold);       // torso
  px(ctx, hx + 13, hy - 28, 9, 10, gold);        // head
  px(ctx, hx + 12, hy - 31, 11, 3, goldD);       // crown band
  px(ctx, hx + 14, hy - 34, 2, 3, goldD); px(ctx, hx + 17, hy - 35, 2, 4, goldD); px(ctx, hx + 20, hy - 34, 2, 3, goldD); // crown points
  px(ctx, hx + 14, hy, 7, 9, goldD);             // leg astride
  px(ctx, hx + 6, hy - 16, 6, 16, goldD);        // cape behind
  // Raised arm going up-left, and the sword continuing up-left.
  for (let i = 0; i < 8; i++) px(ctx, hx + 11 - i, hy - 18 - i * 1.4, 3, 3, gold);
  for (let i = 0; i < 16; i++) px(ctx, hx + 3 - i * 0.9, hy - 30 - i * 1.6, 2, 2, blade);
  px(ctx, hx + 1, hy - 30, 6, 2, goldD);         // hilt guard
  // Seven kingdoms along the bottom, three already darkened.
  KINGDOMS.forEach(([col, roof], i) => {
    const x = 18 + i * ((W - 36) / 6), dark = [1, 3, 5].includes(i);
    kingdom(ctx, x, H - 16, dark ? '#2a2026' : col, dark ? '#5a0d0a' : roof);
  });
  ctx.strokeStyle = '#c9952e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(10, H - 9); ctx.lineTo(W - 10, H - 9); ctx.stroke();
  return texture(c);
}

/** Simple mural plane with a thin frame. Returns { mesh, setTexture(tex) }. */
export function muralPanel(tex, w, h, { emissive = 0.35 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: emissive, roughness: 0.95 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.receiveShadow = false; // flat panel right against a wall: receiving shadows causes stripe artefacts
  return { mesh, mat, setTexture(t) { mat.map = t; mat.emissiveMap = t; mat.needsUpdate = true; } };
}
