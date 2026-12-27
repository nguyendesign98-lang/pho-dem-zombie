// Vietnamese tube houses, built from parts: plaster walls, windows with grilles and shutters, balconies, water tanks, tin roofs.
import * as THREE from 'three';
import { rnd, pick, canvasTex } from './util.js';

const std = o => new THREE.MeshStandardMaterial(o), H = Math.PI / 2, TILE = 4, chance = p => Math.random() < p;
const COLS = ['#a68a50', '#6c8c78', '#7890a0', '#a3977e', '#9c6a54', '#85847c'];

// One 4 x 4 m tile of old plaster: stains, cracks, and patches that fell off and show the bricks. Drawn with its bump map.
function plaster(col) {
  const S = 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d'); }, g = mk(), b = mk();
  g.fillStyle = col; g.fillRect(0, 0, S, S); b.fillStyle = '#909090'; b.fillRect(0, 0, S, S);
  const wrap = (x, y, r, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -r && x + ox < S + r && y + oy > -r && y + oy < S + r) for (const c of [g, b]) { c.save(); c.translate(x + ox, y + oy); f(c, c === b); c.restore(); } };
  for (let i = 0; i < 46; i++) { const r = rnd(60, 230), d = chance(.65), a = rnd(.05, .2); wrap(rnd(S), rnd(S), r, (c, bump) => { if (bump) return; const q = c.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, d ? `rgba(22,20,14,${a})` : `rgba(235,228,205,${a * .7})`); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(-r, -r, 2 * r, 2 * r); }); }
  for (let i = 0; i < 30; i++) { const l = rnd(120, 420), w = rnd(4, 22), a = rnd(.08, .24); wrap(rnd(S), rnd(S), l, (c, bump) => { if (bump) return; const q = c.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(14,15,10,${a})`); q.addColorStop(1, 'rgba(14,15,10,0)'); c.fillStyle = q; c.fillRect(0, 0, w, l); }); }
  const blob = (r, n = 18) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = r * rnd(.62, 1.05); return [Math.cos(a) * q * 1.25, Math.sin(a) * q]; });
  const path = (c, p, k = 1) => { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x * k, y * k)); c.closePath(); };
  for (let i = 0; i < 9; i++) {
    const r = i < 4 ? rnd(70, 125) : rnd(14, 45), p = blob(r), q = blob(r * .72), tint = Array.from({ length: 400 }, () => rnd(-16, 16) | 0);
    wrap(rnd(S), rnd(S), r * 1.5, (c, bump) => {
      path(c, p); c.fillStyle = bump ? '#5c5c5c' : '#6d6960'; c.fill(); c.lineWidth = 3; c.strokeStyle = bump ? '#b4b4b4' : 'rgba(225,218,196,.5)'; c.stroke();
      if (i > 3) return; path(c, q); c.clip(); c.fillStyle = bump ? '#262626' : '#4d4840'; c.fillRect(-220, -220, 440, 440); let k = 0;
      for (let y = -11; y < 11; y++) for (let x = -5; x < 5; x++) { const t = tint[k++ % 400]; c.fillStyle = bump ? '#505050' : `rgb(${112 + t},${58 + t * .6},${42 + t * .5})`; c.fillRect(x * 58 + (y & 1) * 29 + 2, y * 21 + 2, 53, 17); }
    });
  }
  for (let i = 0; i < 7; i++) { const pts = [[0, 0]]; for (let k = 0; k < 12; k++) pts.push([pts[k][0] + rnd(-26, 26), pts[k][1] + rnd(4, 34)]); wrap(rnd(S), rnd(S), 420, (c, bump) => { c.strokeStyle = bump ? '#303030' : 'rgba(18,16,12,.6)'; c.lineWidth = 1.6; c.beginPath(); pts.forEach(e => c.lineTo(...e)); c.stroke(); }); }
  for (const c of [g, b]) for (let i = 0; i < 9000; i++) { const v = rnd(0, 255) | 0; c.fillStyle = `rgba(${v},${v},${v},${c === b ? .16 : .06})`; c.fillRect(rnd(S), rnd(S), rnd(1, 4), rnd(1, 4)); }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  return std({ map: tex(g, true), bumpMap: tex(b), bumpScale: 3, roughness: .82 });
}

const shutterTex = (col, ad) => canvasTex(512, 512, g => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { const x = rnd(512), y = rnd(512), r = rnd(20, 120), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${chance(.5) ? '92,48,20' : '15,14,12'},${rnd(.08, .3)})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(96,46,16,${rnd(.1, .4)})`; g.fillRect(rnd(512), rnd(330, 512), rnd(2, 16), rnd(10, 120)); }
  if (ad) { g.font = '800 40px "Be Vietnam Pro", Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = ad[1]; g.globalAlpha = .75; ad[0].forEach((t, i) => g.fillText(t, 256, 230 + i * 50, 420)); g.globalAlpha = 1; }
  if (chance(.5)) { g.fillStyle = 'rgba(74,6,6,.85)'; const x = rnd(120, 390); g.beginPath(); g.ellipse(x, 300, 26, 34, 0, 0, 7); g.fill(); for (let k = 0; k < 6; k++) g.fillRect(x + rnd(-40, 40), 300, rnd(3, 8), rnd(40, 190)); }
  for (let y = 0; y < 512; y += 16) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, y, 512, 4); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, y + 6, 512, 3); }
});
const lit = (draw, k = 1.1) => { const t = canvasTex(256, 256, draw); return std({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: k, roughness: .3 }); };
const glow = (g, a, b) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 256, 256); };
const curtains = (g, col, l, r) => { for (const [x0, x1] of [[0, l], [r, 256]]) for (let x = x0; x < x1; x += 7) { g.fillStyle = col; g.globalAlpha = rnd(.55, .95); g.fillRect(x, 0, 7, 256); } g.globalAlpha = 1; };

export function buildHouses(B, { concrete, dark, paint, signs, tarps, PLAZA: P, STREET: S }) {
  const walls = COLS.map(plaster), trim = std({ color: 0x9b9482, roughness: .85 }), steel = std({ color: 0xa9adb0, roughness: .28, metalness: .95 }), pvc = std({ color: 0x8b8f90, roughness: .6 }), rust = std({ color: 0x4a3024, roughness: .85, metalness: .3 }), wire = std({ color: 0x08080a, roughness: .8 }), board = std({ color: 0x5b4630, roughness: .9 });
  const joinery = ['#2f5546', '#33566b', '#5a3b24'].map(c => std({ roughness: .7, map: canvasTex(64, 128, g => { g.fillStyle = c; g.fillRect(0, 0, 64, 128); for (let y = 8; y < 120; y += 7) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(8, y, 48, 3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(8, y + 3, 48, 1); } g.strokeStyle = 'rgba(0,0,0,.4)'; g.strokeRect(1, 1, 62, 126); }) }));
  const glass = std({ color: 0x0b1115, roughness: .08, metalness: .55 }), blind = std({ roughness: .35, metalness: .2, map: canvasTex(128, 128, g => { g.fillStyle = '#10171b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4a463c'; for (let x = 0; x < 58; x += 6) { g.globalAlpha = rnd(.4, .9); g.fillRect(x, 0, 6, 128); } }) });
  const glows = [
    lit(g => { glow(g, '#ffbe68', '#7a4316'); curtains(g, '#8a3b1c', 70, 190); }), lit(g => { glow(g, '#ffd08a', '#8a5420'); curtains(g, '#c08a4a', 50, 226); g.fillStyle = '#1a0d06'; g.beginPath(); g.ellipse(134, 118, 20, 26, .25, 0, 7); g.fill(); g.beginPath(); g.moveTo(84, 256); g.lineTo(98, 160); g.lineTo(168, 150); g.lineTo(188, 256); g.fill(); }), // somebody stands there
    lit(g => { glow(g, '#a9d6e6', '#345a66'); curtains(g, '#dfe8e4', 40, 256); }, .8), lit(g => { glow(g, '#5f86ff', '#141c48'); g.fillStyle = '#c9d8ff'; g.fillRect(70, 150, 90, 50); }, .7),
  ];
  const shop = [lit(g => { glow(g, '#a8834a', '#2e2010'); for (let y = 40; y < 250; y += 42) { for (let x = 8; x < 248; x += rnd(9, 17)) { g.fillStyle = `hsl(${rnd(360)},${rnd(12, 34)}%,${rnd(8, 26)}%)`; g.fillRect(x, y - rnd(14, 28), rnd(7, 13), 30); } g.fillStyle = '#2a1c10'; g.fillRect(0, y, 256, 5); } }, .8), lit(g => { glow(g, '#6fa595', '#16302a'); g.fillStyle = '#17332c'; g.fillRect(0, 170, 256, 86); for (let y = 24; y < 150; y += 36) for (let x = 10; x < 246; x += 20) { g.fillStyle = `rgba(214,236,226,${rnd(.15, .8)})`; g.fillRect(x, y, 13, 20); } }, .6)];
  const AD = ['KHOAN CẮT', 'BÊ TÔNG', '09xx.xxx.xxx'], shutters = [['#5b6a6d', [AD, '#9c1f18']], ['#74634a'], ['#4a5b4d', [['CHO THUÊ', 'NHÀ NÀY'], '#1b2f78']], ['#5d5f66'], ['#6d4436', [AD, '#1a1a1a']]].map(([c, a]) => std({ map: shutterTex(c, a), roughness: .5, metalness: .4 }));
  const tin = std({ roughness: .55, metalness: .5, side: THREE.DoubleSide, map: canvasTex(256, 64, g => { g.fillStyle = '#6f5a4c'; g.fillRect(0, 0, 256, 64); for (let x = 0; x < 256; x += 16) { const q = g.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(.5, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = q; g.fillRect(x, 0, 16, 64); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,48,16,${rnd(.1, .5)})`; g.fillRect(rnd(256), rnd(64), rnd(4, 26), rnd(4, 40)); } }) });
  const tiles = ['#7c3b30', '#48605f', '#8a8676'].map(c => std({ roughness: .22, metalness: .1, map: canvasTex(128, 128, g => { g.fillStyle = '#2a2724'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = c; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); g.fillStyle = `rgba(${chance(.5) ? '0,0,0' : '255,255,255'},${rnd(0, .16)})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } }) }));
  const fan = std({ roughness: .6, map: canvasTex(128, 96, g => { g.fillStyle = '#a19c8c'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#191a1b'; g.beginPath(); g.arc(50, 48, 37, 0, 7); g.fill(); g.strokeStyle = '#7f7c70'; g.lineWidth = 2; for (let r = 8; r < 38; r += 7) { g.beginPath(); g.arc(50, 48, r, 0, 7); g.stroke(); } for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(50, 48); g.lineTo(50 + Math.cos(i * 1.05) * 37, 48 + Math.sin(i * 1.05) * 37); g.stroke(); } g.fillStyle = 'rgba(80,40,12,.35)'; g.fillRect(0, 80, 128, 16); }) });
  const streak = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, map: canvasTex(128, 128, g => { for (let i = 0; i < 26; i++) { const x = rnd(8, 116), l = rnd(30, 124), q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(12,12,8,${rnd(.25, .6)})`); q.addColorStop(1, 'rgba(12,12,8,0)'); g.fillStyle = q; g.fillRect(x, 0, rnd(2, 9), l); } }) });
  const cloth = ['#9d3b34', '#c9c2b0', '#2f4f74', '#7f8a4c', '#b58a3a'].map(c => std({ color: c, roughness: .95, side: THREE.DoubleSide })), leaf = std({ color: 0x2c4a22, roughness: .8, side: THREE.DoubleSide }), pot = std({ color: 0x7a4128, roughness: .85 });

  for (const m of [wire, leaf, pot, glass, blind, streak, board, fan, pvc, rust, steel, ...glows, ...shop, ...tiles, ...joinery, ...shutters, ...cloth]) m.userData.flat = true; // too small, or too flat on the wall, to be worth a shadow

  const wall = (m, w, h, x, y, z, ry = 0) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv, a = Math.random(), b = Math.random(); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / TILE + a, u.getY(i) * h / TILE + b); B.add(m, g, x, y, z, ry); };
  const quad = (m, w, h, x, y, z, ry = 0, rx = 0, rz = 0) => B.add(m, new THREE.PlaneGeometry(w, h), x, y, z, ry, rx, rz);
  const bars = (m, x0, x1, y, h, z, gap = .15, t = .018) => { const n = Math.max(1, Math.round((x1 - x0) / gap)); for (let i = 0; i <= n; i++) B.box(m, t, h, t, x0 + (x1 - x0) * i / n, y, z); };
  const plant = (x, y, z, s = 1) => { B.cyl(pot, .13 * s, .09 * s, .2 * s, x, y + .1 * s, z, 0, 0, 0, 8); for (let i = 0; i < 9; i++) quad(leaf, .09 * s, rnd(.35, .62) * s, x + rnd(-.09, .09) * s, y + .42 * s, z + rnd(-.07, .07) * s, rnd(6), rnd(-.6, .6), rnd(-.6, .6)); };
  const pane = p => (chance(p) ? pick(glows) : chance(.4) ? blind : glass);

  function windowAt(x, y, w, h, o) { // (x,y) is the middle of the opening
    quad(o.on ?? pane(o.lit), w, h, x, y, .012);
    for (const s of [-1, 1]) B.box(trim, .09, h + .18, .16, x + s * (w / 2 + .045), y, .08);
    B.box(trim, w + .3, .1, .2, x, y + h / 2 + .05, .1).box(concrete, w + .34, .08, .28, x, y - h / 2 - .04, .14);
    const n = w > 1.8 ? 3 : 2; for (let i = 0; i <= n; i++) B.box(o.wood, .05, h, .05, x - w / 2 + .025 + (w - .05) * i / n, y, .04);
    for (const q of [-.5, .22, .5]) B.box(o.wood, w, .05, .05, x, y + q * (h - .05), .04);
    quad(streak, w + .2, rnd(.8, 1.5), x, y - h / 2 - .08 - .5, .006);
    if (o.kind === 'shutter') for (const s of [-1, 1]) { const a = rnd(.08, .7), l = w / 2; B.box(o.wood, l, h, .04, x + s * (w / 2 + .09 + Math.cos(a) * l / 2), y, .17 + Math.sin(a) * l / 2, -s * a); }
    if (o.kind === 'grille') { bars(dark, x - w / 2, x + w / 2, y, h, .15); for (const q of [-.42, 0, .42]) B.box(dark, w, .03, .02, x, y + q * h, .15); }
    if (o.kind === 'boards') for (let k = 0; k < 3; k++) B.box(board, w + .3, .17, .04, x + rnd(-.05, .05), y + (k - 1) * h * .3 + rnd(-.06, .06), .19 + k * .012, 0, 0, rnd(-.16, .16));
    if (o.hood) B.add(tin, new THREE.PlaneGeometry(w + .5, .7), x, y + h / 2 + .28, .33, 0, -1.05);
  }
  function balcony(w, y, kind) {
    const W = w - .35, Z = .95; B.box(concrete, W, .16, Z, 0, y, Z / 2).box(trim, W + .06, .07, .08, 0, y + .06, Z); quad(streak, W, .9, 0, y - .5, .006);
    const top = kind === 'cage' ? 2.35 : .95;
    if (kind === 'stone') { for (let x = -W / 2 + .12; x < W / 2; x += .24) B.cyl(trim, .045, .07, .74, x, y + .45, Z - .07, 0, 0, 0, 6); B.box(trim, W, .1, .16, 0, y + .88, Z - .07); for (const s of [-1, 1]) B.box(trim, .14, .9, .14, s * (W / 2 - .07), y + .48, Z - .07).box(trim, .1, .1, Z, s * (W / 2 - .06), y + .88, Z / 2); }
    else {
      const m = kind === 'cage' ? rust : dark; bars(m, -W / 2, W / 2, y + top / 2, top, Z - .04, .16, .02);
      for (const s of [-1, 1]) { for (let z = .15; z < Z - .1; z += .2) B.box(m, .02, top, .02, s * W / 2, y + top / 2, z); B.box(m, .04, .04, Z, s * W / 2, y + top, Z / 2); }
      for (const q of kind === 'cage' ? [.95, 1.65, 2.35] : [.95]) B.box(m, W, .045, .045, 0, y + q, Z - .04);
      if (kind === 'cage') B.add(tin, new THREE.PlaneGeometry(W + .3, 1.25), 0, y + 2.55, .55, 0, -1.35);
    }
    for (let i = rnd(0, 4) | 0; i > 0; i--) plant(rnd(-W / 2 + .3, W / 2 - .3), y + .08, Z - .28, rnd(.8, 1.2));
    if (chance(.45)) { const ly = y + (kind === 'cage' ? 2.1 : 1.95); B.box(wire, W, .015, .015, 0, ly, .6); for (let x = -W / 2 + .3; x < W / 2 - .3; x += rnd(.4, .75)) quad(pick(cloth), rnd(.28, .45), rnd(.45, .8), x, ly - .33, .6 + rnd(-.03, .03), rnd(-.25, .25), 0, rnd(-.05, .05)); }
  }
  function ground(w, sign) {
    const W = w - .62, t = pick(tiles), k = Math.random();
    for (const s of [-1, 1]) B.box(trim, .3, 3.2, .16, s * (w / 2 - .155), 1.6, .07).box(t, .32, 1.15, .18, s * (w / 2 - .155), .58, .08);
    B.box(concrete, w - .02, .26, .34, 0, 3.17, .16).box(dark, W, .3, .2, 0, 2.9, .1).box(concrete, w, .16, 1.1, 0, .08, .55).box(t, w - .3, .02, .5, 0, .17, .3);
    if (k < .62) quad(pick(shutters), W, 2.75, 0, 1.4, .02);
    else if (k < .76) { quad(pick(shop), W, 2.75, 0, 1.4, -.01); B.add(pick(shutters), new THREE.PlaneGeometry(W, 1.5), 0, 2.03, .05); B.box(steel, W, .07, .05, 0, 1.27, .06); } // left half open
    else if (k < .9) { quad(pick(shop), W, 2.75, 0, 1.4, .01); for (let i = 0; i <= 4; i++) B.box(dark, .06, 2.75, .06, -W / 2 + W * i / 4, 1.4, .05); for (const y of [.2, 1.05, 2.1]) B.box(dark, W, .06, .06, 0, y, .05); if (chance(.6)) for (let i = 0; i < 3; i++) B.box(board, W * .8, .18, .03, rnd(-.2, .2), .8 + i * .55, .1, 0, 0, rnd(-.2, .2)); }
    else { quad(glass, W, 2.75, 0, 1.4, .01); bars(rust, -W / 2, W / 2, 1.4, 2.7, .08, .13, .024); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (const y of [.75, 2]) B.box(rust, .02, 1.1, .015, -W / 2 + W * (i + .5) / 9, y, .1, 0, 0, s * .38); } // folding iron gate
    if (!sign && chance(.75)) { if (chance(.5)) B.add(tin, new THREE.PlaneGeometry(w - .3, 1.6), 0, 2.98, .85, 0, -1.2); else B.add(pick(tarps), new THREE.PlaneGeometry(w - .4, 1.7), 0, 2.75, .95, 0, -1.15); for (const s of [-1, 1]) B.box(dark, .03, .03, 1.5, s * (w / 2 - .35), 2.72, .8, 0, .38); }
    if (chance(.4)) plant((w / 2 - .5) * pick([-1, 1]), .16, .36, 1.5);
    if (chance(.5)) B.box(paint, .3, .42, .14, w / 2 - .16, 2.2, .2).box(wire, .03, 1, .03, w / 2 - .16, 2.9, .2);
  }
  function roof(w, h, d) {
    const k = Math.random(); if (d < 2) return;
    if (k < .34) { for (const s of [-.45, .45]) B.box(dark, .06, .9, .7, s, h + .35, -1.7); B.cyl(steel, .52, .52, 1.6, 0, h + 1.3, -1.7, 0, 0, H, 18).cyl(steel, .16, .16, .2, .2, h + 1.86, -1.7); }
    else if (k < .72) { const q = w * rnd(.5, .8); wall(pick(walls), q, 2.2, 0, h + .9, -1.4); B.box(concrete, q - .02, 2.2, 2.4, 0, h + .9, -2.62); B.add(tin, new THREE.PlaneGeometry(q + .7, 3.6), 0, h + 2.2, -2.2, 0, -1.4); quad(pane(.25), .9, .9, 0, h + 1.1, -1.38); }
    if (chance(.4)) { const x = rnd(-1.4, 1.4); B.cyl(dark, .02, .02, 2.4, x, h + 1.2, -.7, 0, 0, 0, 5); for (let i = 0; i < 4; i++) B.box(dark, .9 - i * .15, .02, .02, x, h + 2.3 - i * .18, -.7); }
  }

  let signI = 0;
  // o: { n floors, c colour, side } — a side wall has no shop at street level
  function house(w, d, o) {
    const m = walls[o.c], n = o.n, fh = 3.1, h = 3.3 + n * fh, wood = pick(joinery), kind = pick(['shutter', 'shutter', 'grille', 'grille', 'plain']), wide = !o.side && chance(.3), sign = !o.side && chance(.55), top = h + .75;
    B.box(concrete, w - .1, top - .05, d, 0, top / 2, -d / 2 - .05); if (d > 1) for (const s of [-1, 1]) wall(m, d, top, s * (w / 2 - .02), top / 2, -d / 2, s * H);
    wall(m, w, o.side ? top : top - 3.2, 0, o.side ? top / 2 : 3.2 + (top - 3.2) / 2, 0);
    if (o.side) { B.box(pick(tiles), w, .8, .05, 0, .5, .02).box(concrete, w, .16, 1.1, 0, .08, .55); if (chance(.7)) quad(o.ad, 2.4, 1.2, rnd(-1.2, 1.2), 1.9, .01); } else ground(w, sign);
    for (const s of [-1, 1]) B.box(trim, .2, top - 3.3, .1, s * (w / 2 - .1), 3.3 + (top - 3.3) / 2, .05);
    B.box(trim, w + .06, .16, .4, 0, top, .02).box(trim, w, .1, .26, 0, h + .02, .1);
    for (let f = 0; f < n; f++) {
      const y = 3.3 + f * fh, balc = !o.side && (f > 0 || !sign) && chance(.5); if (f) B.box(trim, w, .14, .2, 0, y, .08);
      const lights = .17, k = chance(.12) ? 'boards' : kind;
      if (balc) {
        const x = (w / 2 - 1.05) * pick([-1, 1]), on = pane(lights); quad(on, 1.05, 2.2, x, y + 1.18, .012); for (const s of [-1, 0, 1]) B.box(wood, .07, 2.2, .07, x + s * .52, y + 1.18, .05); for (const q of [.1, .9, 2.25]) B.box(wood, 1.1, .08, .07, x, y + q, .05); B.box(trim, 1.4, .12, .2, x, y + 2.36, .1);
        windowAt(-x * .85, y + 1.6, 1, 1.3, { on: chance(.6) ? on : undefined, lit: lights, wood, kind: k === 'shutter' ? 'grille' : k }); balcony(w, y + .02, pick(['iron', 'iron', 'stone', 'cage']));
      } else if (wide) windowAt(0, y + 1.7, 2.5, 1.45, { lit: lights, wood, kind: k === 'shutter' ? 'plain' : k, hood: chance(.4) });
      else for (const s of [-1, 1]) if (!o.side || chance(.5)) windowAt(s * w * .235, y + 1.7, o.side ? .9 : 1, 1.45, { lit: lights, wood, kind: k === 'shutter' && w < 4.4 ? pick(['shutter', 'grille']) : k, hood: chance(.25) });
      if (!balc && !(sign && !f) && chance(o.side ? .8 : .45)) { const x = o.side ? 0 : pick([-1, 0, 1]) * (w / 2 - .62), Y = y + .52; B.box(paint, .8, .56, .3, x, Y, .3); B.add(fan, new THREE.PlaneGeometry(.8, .56), x, Y, .456); for (const s of [-.3, .3]) B.box(dark, .04, .04, .45, x + s, Y - .3, .22); B.cyl(pvc, .02, .02, 1.1, x + .45, Y - .5, .05, 0, 0, 0, 5); quad(streak, .8, 1, x, Y - .8, .007); }
    }
    const px = pick([-1, 1]) * (w / 2 - .27); B.cyl(pvc, .055, .055, top - .4, px, top / 2 + .1, .15, 0, 0, 0, 8); for (let y = 1; y < top; y += 2) B.box(dark, .15, .04, .1, px, y, .12);
    if (sign) { const s = signs[signI++ % signs.length]; B.box(dark, w - .5, .95, .16, 0, 3.75, .3).add(s, new THREE.PlaneGeometry(w - .6, .85), 0, 3.75, .385); }
    if (!o.side && chance(.28)) { const s = signs[signI++ % signs.length], x = w / 2 - .4; B.add(s, new THREE.BoxGeometry(2.4, .62, .1), x, 6, 1.35, H, 0, H); for (const y of [5.1, 6.9]) B.box(dark, .04, .04, 1.1, x, y, .55); }
    roof(w, top, d);
  }
  const ads = [[AD, '#8e1b14'], [['THÔNG CỐNG', 'NGHẸT', '09xx.xxx.xxx'], '#1d3f86'], [['CẤM ĐỔ RÁC'], '#8e1b14']].map(([t, c]) => new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, map: canvasTex(512, 256, g => { g.font = '800 62px "Be Vietnam Pro", Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = c; g.globalAlpha = .8; t.forEach((s, i) => g.fillText(s, 256, 150 + (i - (t.length - 1) / 2) * 72, 480)); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) g.fillRect(rnd(512), rnd(256), rnd(1, 7), rnd(1, 4)); }) }));

  // A run starts at (x,z), goes along ang, and faces the street. The corner houses are fixed so that both of their faces match.
  function run(x, z, ang, len, first, last) {
    const old = B.base, plan = first ? [first] : []; let at = first ? first.w : 0; const end = len - (last ? last.w : 0);
    while (at < end - .01) { const left = end - at, w = left < 6.6 ? left / Math.max(1, Math.round(left / 4.4)) : pick([4, 4, 4.4, 4.9]); let c; do c = (Math.random() * COLS.length) | 0; while (c === plan.at(-1)?.c); plan.push({ w, c, n: pick([1, 2, 2, 3, 3]) }); at += w; }
    if (last) plan.push(last); at = 0;
    const L = new THREE.Matrix4().makeRotationY(ang).setPosition(x, 0, z);
    for (const o of plan) { B.base = L.clone().multiply(new THREE.Matrix4().makeTranslation(at + o.w / 2, 0, o === first || o === last ? 0 : -rnd(0, .25))); house(o.w, o.side ? .3 : 6, o); at += o.w; }
    B.base = L; for (let k = 0; k < 4; k++) { const y = 3.35 + k * .07, pts = []; for (let i = 0; i <= len; i += 2) pts.push(new THREE.Vector3(i, y - (i % 4 ? rnd(.08, .3) : 0), .5 + k * .03)); B.add(wire, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), len * 2 | 0, .014, 3)); }
    B.base = old;
  }
  const R = Math.PI, k = P - S, corner = {}; // [front, side] of the house on each corner
  for (const id of ['nw', 'ne', 'sw', 'se', 'wn', 'ws', 'en', 'es']) { const o = { c: (Math.random() * COLS.length) | 0, n: pick([2, 2, 3]) }; corner[id] = [{ ...o, w: 4.4 }, { ...o, w: 6.05, side: true, ad: pick(ads) }]; }
  const f = id => corner[id][0], s = id => corner[id][1];
  run(-P, -P, 0, k, null, f('nw')); run(S, -P, 0, k, f('ne')); run(P, P, R, k, null, f('se')); run(-S, P, R, k, f('sw'));
  run(-P, P, H, k, null, f('ws')); run(-P, -S, H, k, f('wn')); run(P, -P, -H, k, null, f('en')); run(P, S, -H, k, f('es'));
  run(-S, -P, H, 28, s('nw')); run(S, -50, -H, 28, null, s('ne')); run(-S, 50, H, 28, null, s('sw')); run(S, P, -H, 28, s('se'));
  run(-50, -S, 0, 28, null, s('wn')); run(P, -S, 0, 28, s('en')); run(-P, S, R, 28, s('ws')); run(50, S, R, 28, null, s('es'));
}
