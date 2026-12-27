import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = a => a[(Math.random() * a.length) | 0];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Smooth 3D value noise, 0..1
const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(X, Y, Z), h(X + 1, Y, Z), u), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v),
    l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w);
}

export function canvasTex(w, hgt, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = hgt;
  draw(c.getContext('2d'), w, hgt);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 8;
  return t;
}

// Tripo models: arrays come as base64 in <name>_data.js, textures as models/<name>_*.jpg
export const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
export async function modelMaps(name) {
  const L = new THREE.TextureLoader(), [map, normalMap, rm] = await Promise.all(['basecolor', 'normal', 'rm'].map(k => L.loadAsync(new URL(`../models/${name}_${k}.jpg`, import.meta.url).href)));
  for (const t of [map, normalMap, rm]) { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap, roughnessMap: rm, metalnessMap: rm };
}

export async function glowMap(name) { const t = await new THREE.TextureLoader().loadAsync(new URL(`../models/${name}_glow.jpg`, import.meta.url).href); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }

// Collects geometry by material, then merges it, so the whole street costs few draw calls.
export class Batch {
  constructor() { this.m = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    if (this.base) g.applyMatrix4(this.base);
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(g);
    return this;
  }
  box(mat, w, hh, d, x, y, z, ry, rx, rz) { return this.add(mat, new THREE.BoxGeometry(w, hh, d), x, y, z, ry, rx, rz); }
  cyl(mat, r1, r2, hh, x, y, z, ry, rx, rz, seg = 12) { return this.add(mat, new THREE.CylinderGeometry(r1, r2, hh, seg), x, y, z, ry, rx, rz); }
  build(parent, shadow = true) {
    const out = [];
    for (const [mat, list] of this.m) {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.castShadow = shadow && !mat.transparent && !mat.userData.flat; mesh.receiveShadow = true;
      parent.add(mesh); out.push(mesh);
    }
    return out;
  }
}
