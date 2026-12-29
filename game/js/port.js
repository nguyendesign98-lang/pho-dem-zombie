// The harbour: a container yard at night. Narrow lanes between the stacks, an open square in the middle, the quay with its crane and a ship to the north (-z).
import * as THREE from 'three';
import { rnd, pick, noise, canvasTex } from './util.js';
import { kit, std, speckle, asphalt, signMat, place } from './world.js';

const L = 12.19, W = 2.44, T = 2.59, QUAY = -27; // a forty-foot container, and where the land ends
const LINES = [['#8d3324', 'ĐÔNG HẢI'], ['#1f5570', 'SAO BIỂN'], ['#2f6146', 'LẠC HỒNG'], ['#a3702a', 'CÁ VOI'], ['#6f7473', 'TRÙNG DƯƠNG'], ['#5b2f46', 'HẢI ÂU']];

const rust = (g, w, h, n) => { for (let i = 0; i < n; i++) { const x = rnd(w), y = Math.random() < .5 ? rnd(h * .12) : rnd(h), l = rnd(12, h * .6), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${rnd(58, 100) | 0},36,14,${rnd(.25, .75)})`); q.addColorStop(1, 'rgba(60,30,12,0)'); g.fillStyle = q; g.fillRect(x, y, rnd(2, 13), l); } };
const sideMat = ([col, name], i) => std({ roughness: .5, metalness: .35, map: canvasTex(2048, 440, (g, w, h) => {
  g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 50; k++) { const x = rnd(w), y = rnd(h), r = rnd(30, 220), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${Math.random() < .6 ? '12,12,12' : '220,215,200'},${rnd(.04, .16)})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.fillStyle = 'rgba(236,231,216,.88)'; g.font = '800 190px "Be Vietnam Pro", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = i % 2 ? 'left' : 'center'; g.fillText(name, i % 2 ? 130 : w / 2, h * .5, 1300); g.font = '600 44px "Be Vietnam Pro", Arial, sans-serif'; g.textAlign = 'right'; g.fillText(['DHLU', 'SBNU', 'LHGU', 'CVLU', 'TDGU', 'HAAU'][i] + ' ' + (rnd(100000, 999999) | 0) + ' 45G1', w - 50, 60);
  rust(g, w, h, 150); speckle(g, w, h, 9000, .06); }) });
const doorMat = ([col]) => std({ roughness: .5, metalness: .35, map: canvasTex(256, 272, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.lineWidth = 2; for (const y of [.25, .5, .75]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); } g.fillStyle = 'rgba(236,231,216,.8)'; g.font = '700 15px Arial'; for (let i = 0; i < 6; i++) g.fillRect(150, 34 + i * 13, rnd(40, 88), 6); rust(g, w, h, 34); }) });

// Real corrugation, so that the torch and the lamps draw every fold. Runs along x, faces +z.
function corrugated(len, h, p = .28, d = .04) {
  const pts = []; for (let x = 0; x < len - 1e-3; x += p) pts.push([x, 0], [x + p * .32, 0], [x + p * .5, -d], [x + p * .82, -d]); pts.push([len, 0]);
  const pos = [], uv = []; for (let i = 1; i < pts.length; i++) { const [a, az] = pts[i - 1], [b, bz] = [Math.min(len, pts[i][0]), pts[i][1]]; for (const [x, z, y] of [[a, az, 0], [b, bz, 0], [b, bz, h], [a, az, 0], [b, bz, h], [a, az, h]]) { pos.push(x - len / 2, y - h / 2, z); uv.push(x / len, y / h); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}

export function buildPort(scene, props = {}) {
  const { B, H, solids, barrels, solid, footprint, car, parked, block, crates, barrel, beam, sky, rb, concrete, dark, paint, glass, chrome, rubber, tail, wood } = kit(scene, props), flick = [];
  const side = LINES.map(sideMat), door = LINES.map(doorMat), plain = LINES.map(([c]) => std({ color: new THREE.Color(c).multiplyScalar(.62), roughness: .6, metalness: .35 })), long = corrugated(L - .2, T - .28), short = corrugated(W - .2, T - .28), inner = std({ color: 0x4b4a45, roughness: .8, metalness: .2, side: THREE.DoubleSide }), floor = std({ color: 0x4a3622, roughness: .9 });
  const worn = (col, k) => std({ roughness: .5, metalness: .35, map: canvasTex(128, 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, .07); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 50 + i * 102, w, 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 52 + i * 102, w, 2); for (let x = 8; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, 42 + i * 102, 4, 4); g.fillRect(x, 58 + i * 102, 4, 4); } } rust(g, w, h, k); }) });
  const yellow = worn('#c78a12', 14), white = std({ color: 0xb9bcb8, roughness: .55 }), crane = worn('#3f6a86', 30), lampW = std({ color: 0x2a2a28, emissive: 0xfff0cf, emissiveIntensity: 10 }), beacon = std({ color: 0x300000, emissive: 0xff1608, emissiveIntensity: 9 }), wire = std({ color: 0x08080a, roughness: .8 });
  for (const m of [chrome, wire, lampW, beacon]) m.userData.flat = true;
  const at = (x, y, z, ry, f) => { B.base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); f(); B.base = null; };

  // ---------- ground, quay edge, water
  const land = 90, road = new THREE.Mesh(new THREE.PlaneGeometry(120, land), asphalt('#4a4b49', 0xb4b4ae, [10, 7.5])); road.rotation.x = -H; road.position.z = QUAY + land / 2; road.receiveShadow = true; scene.add(road);
  B.box(concrete, 120, 4, .5, 0, -2, QUAY - .25); for (let x = -58; x < 58; x += 2) B.box(Math.round(x / 2) % 2 ? yellow : dark, 2, .26, .5, x + 1, .13, QUAY + .1);
  solids.push({ x0: -70, x1: 70, z0: -70, z1: QUAY + .4, h: .3 }); // nobody walks off the edge, but shots go over it
  for (let x = -36; x <= 36; x += 9) { B.cyl(dark, .2, .28, .55, x, .3, QUAY + 1, 0, 0, 0, 14).cyl(dark, .34, .3, .16, x, .62, QUAY + 1, 0, 0, 0, 14); solid(x, QUAY + 1, .6, .6, .7); B.add(rubber, new THREE.TorusGeometry(.62, .24, 8, 18), x + 4, -.7, QUAY - .62); }
  const waveMap = canvasTex(256, 256, g => { const im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = x / 256 * 6.2832, b = y / 256 * 6.2832, v = 128 + 26 * Math.sin(a * 3 + Math.sin(b * 2) * 1.6) + 24 * Math.sin(b * 5 + Math.sin(a * 2) * 1.9) + 16 * Math.sin(a * 7 - b * 6), i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, { srgb: false, repeat: [22, 8] });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(160, 50), std({ color: 0x0b1c20, roughness: .09, metalness: .1, bumpMap: waveMap, bumpScale: 3 })); water.rotation.x = -H; water.position.set(0, -2.2, QUAY - 25); scene.add(water);
  // yard markings: bays and a hatched square
  for (const [x, z, w, d] of [[0, -14.6, 24, .14], [0, 14.6, 20, .14], [-11.6, 0, .14, 29], [10.2, 0, .14, 29]]) B.box(yellow, w, .012, d, x, .006, z);
  for (let i = -3; i <= 3; i++) B.box(paint, .16, .012, 3.4, i * 1.1, .006, -11, .7); for (const x of [-9, 9]) for (let k = 0; k < 12; k++) B.box(paint, 1.8, .012, .14, -33 + k * 6, .006, -16 + Math.sign(x) * .3);
  for (const z of [-17.6, -25]) B.box(chrome, 110, .03, .09, 0, .015, z).box(dark, 110, .012, .34, 0, .006, z); // crane rails

  // ---------- containers
  const flatEnd = new THREE.PlaneGeometry(W - .2, T - .28), flat = new THREE.PlaneGeometry(L - .2, T - .28); // far ones are painted, not folded
  function box(x, z, ry, y, c, plainEnds) {
    at(x, y, z, ry, () => { const m = plain[c];
      for (const s of [1, -1]) B.add(side[c], plainEnds ? flat : long, 0, T / 2, s * (W / 2 - .03), s > 0 ? 0 : Math.PI);
      if (!plainEnds) { B.add(door[c], new THREE.PlaneGeometry(W - .2, T - .28), L / 2 - .04, T / 2, 0, H); for (const q of [-.78, -.32, .32, .78]) { B.cyl(chrome, .02, .02, T - .4, L / 2 + .01, T / 2, q, 0, 0, 0, 5).box(chrome, .05, .04, .34, L / 2 + .02, 1.1, q + .1); } }
      B.add(m, plainEnds ? flatEnd : short, -L / 2 + .03, T / 2, 0, -H).box(m, L - .1, .04, W - .1, 0, T - .05, 0);
      for (const s of [-1, 1]) { for (const e of [-1, 1]) B.box(m, .16, T, .16, e * (L / 2 - .08), T / 2, s * (W / 2 - .08)); for (const q of [.09, T - .07]) B.box(m, L, q < 1 ? .18 : .14, .1, 0, q, s * (W / 2 - .05)); for (const q of [.09, T - .07]) B.box(m, .1, q < 1 ? .18 : .14, W, s * (L / 2 - .05), q, 0); } });
  }
  let last = -1; const colour = () => { let c; do c = (Math.random() * LINES.length) | 0; while (c === last); return last = c; };
  function stack(x, z, n, alongZ) { for (let i = 0; i < n; i++) box(x + (i ? rnd(-.12, .12) : 0), z + (i ? rnd(-.12, .12) : 0), (alongZ ? H : 0) + (Math.random() < .5 ? Math.PI : 0), i * T, colour()); alongZ ? solid(x, z, W, L, n * T) : solid(x, z, L, W, n * T); }
  // west: rows running north-south. east: rows running east-west. south: two staggered rows
  for (const [x, z, n] of [[-14, -7, 2], [-14, 10, 3], [-20.5, -4, 3], [-20.5, 13.6, 1], [-27, -7.5, 2], [-27, 9.5, 3], [-33.5, -3.5, 3], [-33.5, 13.5, 2]]) stack(x, z, n, true);
  for (const [x, z, n] of [[17, -10, 3], [17, -3.5, 1], [17, 9.5, 2], [34, -10, 2], [34, -3.5, 3], [34, 3, 1], [34, 9.5, 3], [-5.5, 18, 2], [12, 18, 1], [29, 18, 3], [4.5, 24.8, 3], [21.5, 24.8, 2], [-13, 24.8, 1], [-30, 24.8, 2], [-4, 31.6, 2], [13, 31.6, 3], [-21.5, 31.6, 3]]) stack(x, z, n);
  // two open containers you can run through, lit inside
  const tunnel = (x, z, c, alongZ) => {
    at(x, 0, z, alongZ ? H : 0, () => { const m = plain[c]; for (const s of [1, -1]) { B.add(side[c], long, 0, T / 2, s * (W / 2 - .03), s > 0 ? 0 : Math.PI).box(inner, L - .1, T - .1, .03, 0, T / 2, s * (W / 2 - .09)); for (const e of [-1, 1]) { B.box(m, .16, T, .12, e * (L / 2 - .08), T / 2, s * (W / 2 - .06)); B.box(door[c], .05, T - .25, 1.12, e * (L / 2 + .1), T / 2, s * (W / 2 + .5), -e * s * .25); } }
      B.box(m, L, .1, W, 0, T - .05, 0).box(floor, L, .05, W - .2, 0, .025, 0).box(lampW, .8, .05, .12, -2, T - .13, 0).box(lampW, .8, .05, .12, 3, T - .13, 0); });
    for (const s of [-1, 1]) alongZ ? solid(x + s * (W / 2 - .06), z, .12, L, T) : solid(x, z + s * (W / 2 - .06), L, .12, T);
    const l = new THREE.PointLight(0xfff0cf, 14, 9, 1.8); l.position.set(x, 2.2, z); scene.add(l); flick.push({ l, base: 14, bad: true });
  };
  tunnel(17, 3, 3); // east
  B.build(scene); B.m.clear(); // the yard is done; the rest goes in a second batch, so that both can be culled

  // far stacks and the warehouse close the view
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (let k = 0; k < 3 + (i % 2); k++) box(s * 47.5, -20 + i * 13.2, H, k * T, colour(), true);
  const ware = std({ color: 0x59656a, roughness: .7, metalness: .3 }), gate = std({ color: 0x394348, roughness: .6, metalness: .4 }), wall = corrugated(16, 9, .5, .07);
  for (let i = -3; i < 3; i++) { B.add(ware, wall, i * 16 + 8, 4.5, 44, Math.PI); B.add(gate, corrugated(7, 5.4, .3, .05), i * 16 + 8, 2.7, 43.8, Math.PI).box(yellow, .3, 5.6, .3, i * 16 + 4.3, 2.8, 43.7).box(yellow, .3, 5.6, .3, i * 16 + 11.7, 2.8, 43.7).box(dark, 7.8, .3, .4, i * 16 + 8, 5.6, 43.75); }
  B.box(dark, 96, .4, 1.4, 0, 9.1, 43.6); solids.push({ x0: -70, x1: 70, z0: 43.5, z1: 70, h: 9 }); for (const s of [-1, 1]) solids.push({ x0: s > 0 ? 46.3 : -70, x1: s > 0 ? 70 : -46.3, z0: -70, z1: 70, h: 9 });
  const signs = [['KHO SỐ 7', '#ffd23f'], ['BẾN CẢNG', '#4fc8ff'], ['CĂN TIN', '#ff5b3b']].map(signMat), sign = (m, w, h, x, y, z, ry) => { B.box(dark, w + .2, h + .2, .2, x, y, z, ry); at(x, y, z, ry, () => B.add(m, new THREE.PlaneGeometry(w, h), 0, 0, .12)); };
  sign(signs[0], 6, 1.5, 0, 7.2, 43.5, Math.PI);

  // ---------- the crane over the quay
  const Z0 = -17.6, Z1 = -25, TOP = 19; const strut = (m, a, b, r) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), g = new THREE.BoxGeometry(r, D.length(), r); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize())); B.add(m, g, ...A.addScaledVector(D, .5).toArray()); };
  for (const x of [-7, 7]) { for (const z of [Z0, Z1]) { B.box(crane, .9, TOP - 1, .9, x, TOP / 2 + .5, z).box(yellow, 3, .8, 1, x, .75, z).box(dark, 2.6, .3, .7, x, .3, z); for (const q of [-1, -.35, .35, 1]) B.cyl(dark, .27, .27, .3, x + q, .27, z, 0, H, 0, 14); solid(x, z, 3, 1.1, 1.2); solid(x, z, .9, .9, 18); B.box(beacon, .2, .2, .2, x, TOP + 1.6, z); }
    strut(crane, [x, 8, Z0], [x, 8, Z1], .8); strut(crane, [x, 8, Z0], [x, TOP, Z1], .5); strut(crane, [x, TOP, Z0], [x, TOP, Z1], .9); }
  for (const z of [Z0, Z1]) { strut(crane, [-7, TOP, z], [7, TOP, z], .9); strut(crane, [-7, 8, z], [7, 8, z], .7); }
  for (const x of [-1.6, 1.6]) { strut(crane, [x, TOP + .6, -8], [x, TOP + .6, -56], .5); strut(crane, [x, TOP + 2.2, -8], [x, TOP + 2.2, -56], .3); for (let z = -8; z > -56; z -= 3) { strut(crane, [x, TOP + .6, z], [x, TOP + 2.2, z - 1.5], .16); strut(crane, [x, TOP + 2.2, z - 1.5], [x, TOP + .6, z - 3], .16); } strut(crane, [x, TOP, Z1], [0, TOP + 11, Z1], .5); strut(wire, [0, TOP + 11, Z1], [x, TOP + 2.2, -50], .12); strut(wire, [0, TOP + 11, Z1], [x, TOP + 2.2, -9], .12); }
  for (let z = -8; z >= -56; z -= 6) strut(crane, [-1.6, TOP + .6, z], [1.6, TOP + .6, z], .25); B.box(white, 3.4, 2.4, 5, 0, TOP + 3.6, -13).box(glass, 2, 1.6, 1.8, 2.8, TOP - .8, -24).box(beacon, .3, .3, .3, 0, TOP + 11.3, Z1).box(beacon, .3, .3, .3, 0, TOP + 2.7, -56);
  for (const x of [-1, 1]) for (const z of [-22.2, -20.2]) strut(wire, [x, TOP + .5, z], [x, 12.7, z], .05); B.box(yellow, 5, .35, .5, 0, 12.6, -22).box(yellow, 5, .35, .5, 0, 12.6, -20.4).box(yellow, .6, .4, 2.4, 0, 12.7, -21.2); box(0, -21.2, .05, 9.8, 3);

  // ---------- the ship, moored behind it
  const hull = std({ roughness: .55, metalness: .3, map: canvasTex(2048, 256, (g, w, h) => { g.fillStyle = '#20272c'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b1f18'; g.fillRect(0, 196, w, 60); g.fillStyle = '#b9b5a8'; g.fillRect(0, 190, w, 6); for (let x = 0; x < w; x += 46) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 2, h); } g.fillStyle = '#d8d3c4'; g.font = '800 74px "Be Vietnam Pro", Arial'; g.textAlign = 'center'; g.fillText('SAO ĐÊM 07', 1010, 92); rust(g, w, h, 130); }) });
  B.add(hull, new THREE.PlaneGeometry(92, 11.5), -4, 3.5, -31.4).box(dark, 92, .3, 18, -4, 9.2, -40.4); for (const y of [9.9, 10.5]) B.box(white, 92, .06, .06, -4, y, -31.5); for (let x = -50; x < 42; x += 2.3) B.box(white, .06, 1.2, .06, x, 9.9, -31.5);
  for (let i = 0; i < 5; i++) for (const z of [-34, -36.6, -39.2]) for (let k = 0, n = pick([1, 2, 3, 3]); k < n; k++) if (z === -34 || k === n - 1) box(-42 + i * 12.6, z, 0, 9.4 + k * T, colour(), true);
  const win = std({ color: 0x2a2114, emissive: 0xffcf86, emissiveIntensity: 1.7 }); win.userData.flat = true; B.box(white, 12, 13, 11, 30, 15.8, -39).box(white, 17, 2.6, 5, 30, 23.4, -36.5).box(glass, 16.4, 1.3, .1, 30, 23.6, -33.95).box(std({ color: 0x8d2a1c, roughness: .6 }), 3, 5, 3, 30, 26, -42).box(beacon, .3, .3, .3, 30, 29.5, -38); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) B.box(Math.random() < .5 ? win : glass, .9, .8, .08, 25.4 + x * 1.85, 11.4 + y * 3, -33.46);
  for (const x of [-28, 22]) strut(wire, [x, .6, QUAY + 1], [x + (x < 0 ? -12 : 12), 9, -31.4], .09); // mooring lines
  at(-30, 0, 0, 0, () => { const a = [0, .2, QUAY + 1.6], b = [15, 9.2, -30.6]; for (const o of [-.5, .5]) { strut(white, [a[0], a[1], a[2] + o], [b[0], b[1], b[2] + o], .14); strut(white, [a[0], a[1] + 1, a[2] + o], [b[0], b[1] + 1, b[2] + o], .06); } for (let k = 0; k <= 26; k++) { const t = k / 26; B.box(chrome, .5, .05, 1, a[0] + 15 * t, a[1] + 9 * t, a[2] + (b[2] - a[2]) * t); } }); // gangway

  // ---------- vehicles and cover
  at(-20, 0, -21.4, 0, () => { const c = std({ color: 0xa9331f, roughness: .4, metalness: .4 }); // truck with its load, cab to the left
    B.box(dark, 14.6, .25, 1, 1.6, .95, 0); for (const x of [-6.2, 2.4, 3.7, 5, 6.3]) for (const s of [-1, 1]) B.cyl(rubber, .5, .5, .34, x, .5, s * .95, 0, H, 0, 20).cyl(chrome, .24, .24, .36, x, .5, s * .955, 0, H, 0, 10);
    B.add(c, rb(2.3, 2.5, 2.4, .2), -6.5, 2.1, 0).add(glass, rb(.1, .95, 2.1, .04), -7.66, 2.6, 0).add(glass, rb(1.1, .8, 2.44, .05), -6.7, 2.6, 0).box(dark, .12, .8, 1.8, -7.66, 1.35, 0).box(chrome, .2, .3, 2.4, -7.7, .75, 0); for (const s of [-1, 1]) B.box(lampW, .06, .16, .3, -7.8, 1.05, s * .9).cyl(chrome, .07, .07, 2.4, -5.2, 2.3, s * 1.05, 0, 0, 0, 8).box(tail, .06, .14, .3, 8.9, .95, s * .9); });
  box(-17.6, -21.4, 0, 1.1, 0); solid(-19.3, -21.4, 17, 2.6, 3.7);
  const lift = (x, z, ry) => { at(x, 0, z, ry, () => { B.add(yellow, rb(1.25, .75, 2.1, .12), 0, .75, .2).add(dark, rb(1.2, .5, .5, .1), 0, 1.1, 1.05).box(dark, .5, .12, .5, 0, 1.2, .3).box(dark, .5, .6, .1, 0, 1.5, .58, 0, .12); for (const s of [-1, 1]) { B.box(dark, .06, 1.2, .06, s * .52, 1.7, -.6).box(dark, .06, 1.2, .06, s * .52, 1.7, .8).box(dark, .1, 2.6, .12, s * .32, 1.45, -1.05).box(chrome, .12, .05, 1.15, s * .3, .16, -1.7); for (const q of [-.65, .85]) B.cyl(rubber, .32, .32, .24, s * .6, .32, q, 0, 0, H, 18).cyl(yellow, .15, .15, .25, s * .605, .32, q, 0, 0, H, 10); } B.box(dark, 1.15, .06, 1.5, 0, 2.3, .1).box(dark, .8, .5, .06, 0, .5, -1.14).box(beacon, .12, .12, .12, 0, 2.4, .5); }); footprint(x, z, ry, 1.35, 3.2, 2); };
  lift(6.6, -8.4, .9); lift(-8.2, 20.9, 2);
  const pallet = (x, z, ry, n) => { at(x, 0, z, ry, () => { for (let k = 0; k < 7; k++) B.box(wood, .13, .03, 1.2, -.54 + k * .18, .14, 0); for (const q of [-.5, 0, .5]) B.box(wood, 1.2, .1, .1, 0, .07, q); for (let k = 0; k < n; k++) for (const a of [-.29, .29]) for (const b of [-.29, .29]) B.add(k % 2 ? sack : sack2, rb(.56, .3, .56, .1), a + rnd(-.02, .02), .32 + k * .29, b, rnd(-.06, .06)); }); solid(x, z, 1.35, 1.35, .2 + n * .3); };
  const sack = std({ color: 0x9b8a68, roughness: .95 }), sack2 = std({ color: 0x7d7a6c, roughness: .95 });
  for (const [x, z, r, n] of [[-8.6, 7.4, .2, 3], [-7.1, 8, -.3, 2], [8.3, 11.6, .1, 4], [-24, 1.8, .4, 3], [26.2, -6.8, .2, 2], [2, -18.6, .1, 3]]) pallet(x, z, r, n);
  const reel = (x, z, ry) => { at(x, 1, z, ry, () => { for (const s of [-1, 1]) B.cyl(wood, 1, 1, .1, s * .5, 0, 0, 0, 0, H, 26); B.cyl(rubber, .72, .72, .94, 0, 0, 0, 0, 0, H, 22).cyl(dark, .12, .12, 1.14, 0, 0, 0, 0, 0, H, 10); }); footprint(x, z, ry, 1.2, 1.9, 1.9); };
  reel(-9.3, -2.6, .25); reel(-9.2, -5, -.1); reel(25.8, 6.3, H);
  for (const [x, z, r] of [[3.4, -13, H], [-3.6, 12.6, H], [9, -5.6, 0], [15, -16, H], [-10, -15.5, H]]) block(x, z, r);
  for (const [x, z, n] of [[8.4, -13.6, 2], [-17.2, 21, 2], [22, 14, 1], [-23.8, -14.6, 1]]) crates(x, z, n);
  for (const [x, z] of [[-5.4, 2.6], [6.2, 5.4], [-9.6, -10.4], [1.2, -6.4], [9.4, -.6], [-17.3, 3.4], [25.8, -13.4], [1.6, 21.4], [15.6, -19.4], [-30.2, 2.6]]) barrel(x, z);
  car(14, -21.6, 1.35, 0x1c1a19, true, '#1d1816'); car(27, -20.4, 1.75, 0xc9c5b8, false, '#ffffff'); if (props.sedan) place(scene, props.sedan, parked);
  // guard booth with a lit window
  at(9.9, 0, 21.4, Math.PI, () => { B.box(white, 2.6, 2.7, 2.2, 0, 1.35, 0).box(dark, 3, .12, 2.7, 0, 2.76, 0).box(win, 1.7, 1, .06, 0, 1.75, 1.12).box(dark, .05, 1, .08, 0, 1.75, 1.13).box(dark, 2, .06, .3, 0, 1.2, 1.2); }); solid(9.9, 21.4, 2.6, 2.2, 2.8); sign(signs[2], 1.9, .48, 9.9, 3.1, 20.1, Math.PI); 
  sign(signs[1], 4.6, 1.15, 0, 6.9, Z0 + .5, 0); // on the crane, facing the yard

  // ---------- light: two floodlight masts, two sodium lamps, the burning car
  const mast = (x, z, dx, dz, warm) => {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) strut(dark, [x + a * .45, 0, z + b * .45], [x + a * .14, 13, z + b * .14], .09); for (let y = 0; y < 12.5; y += 1.4) { const w = .45 - .31 * y / 13, v = .45 - .31 * (y + 1.4) / 13; for (const s of [-1, 1]) { strut(dark, [x - w, y, z + s * w], [x + v, y + 1.4, z + s * v], .045); strut(dark, [x + s * w, y, z - w], [x + s * v, y + 1.4, z + v], .045); } } solid(x, z, 1, 1, 13);
    const a = Math.atan2(dx, dz); at(x, 13.1, z, a, () => { B.box(dark, 2.2, .1, .1, 0, 0, .1); for (const q of [-.8, 0, .8]) B.box(dark, .62, .46, .2, q, .1, .2, 0, .6).box(lampW, .54, .38, .04, q, .03, .31, 0, .6); });
    const l = new THREE.PointLight(warm ? 0xffa552 : 0xdfeaf2, 190, 34, 1.7); l.position.set(x + dx * 2, 10.5, z + dz * 2); scene.add(l); flick.push({ l, base: 190 }); const cone = beam(6, 12); cone.position.set(x + dx * 1.4, 6.6, z + dz * 1.4); scene.add(cone);
  };
  mast(-10.4, -13.4, .7, .7, false); mast(10, 13.6, -.7, -.7, true); mast(-24, 19.4, .7, .5, true); mast(28.4, -15.2, -.8, .4, false);
  const paper = std({ color: 0x8f8a7c, roughness: 1, side: THREE.DoubleSide }); for (let i = 0; i < 60; i++) B.add(paper, new THREE.PlaneGeometry(rnd(.1, .3), rnd(.1, .3)), rnd(-34, 34), .014 + i * .0001, rnd(-25, 33), rnd(6), -H);
  B.build(scene);
  const fire = new THREE.PointLight(0xff6a1c, 60, 18, 1.7); fire.position.set(14, 2, -21.6); scene.add(fire);

  const weather = sky([0x7c98a4, 0x2b2a26, 1.2], 0x9fbcd4), spots = [];
  for (let x = -44; x <= 44; x += 3) for (let z = -24; z <= 41; z += 3) if (Math.abs(x) > 23 || z > 26 || (z < -15 && Math.abs(x) > 16)) spots.push([x, z]);
  return {
    solids, barrels, moon: weather.moon, firePos: new THREE.Vector3(14, 1, -21.6), fog: [0x1a282f, .023], limit: [-36, 36, QUAY + .8, 35], spots, hide: true, horn: true,
    update(t, dt, p, calm, onThunder) {
      for (const f of flick) f.l.intensity = f.base * (f.bad && !calm && noise(t * 7, 3, f.base) < .3 ? .15 : 1);
      fire.intensity = 50 + noise(t * 9, 1, 1) * 45; waveMap.offset.set(t * .012, t * .02); weather.update(dt, p, calm, onThunder);
    },
  };
}
