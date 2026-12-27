// Zombies: one skinned mesh each, animated in code. Looks are Tripo models (<look>_data.js + models/); sculpted ones stand in if a model fails to load.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bossPose } from './boss.js';
import { rnd, pick, noise, bytes, canvasTex, damp, modelMaps, glowMap } from './util.js';

const J = { hips: [0, .95, 0], torso: [0, 1.02, 0], head: [0, 1.5, .03], aL: [.215, 1.41, 0], fL: [.245, 1.13, 0], aR: [-.215, 1.41, 0], fR: [-.245, 1.13, 0], tL: [.1, .93, 0], sL: [.115, .5, 0], tR: [-.1, .93, 0], sR: [-.115, .5, 0], kL: [.12, .09, 0], kR: [-.12, .09, 0] };
const NAMES = Object.keys(J), ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const PARENT = { torso: 'hips', head: 'torso', aL: 'torso', fL: 'aL', aR: 'torso', fR: 'aR', tL: 'hips', sL: 'tL', tR: 'hips', sR: 'tR', kL: 'sL', kR: 'sR' };
const C = c => new THREE.Color(c), BLOOD = C('#2a0303'), GORE = C('#5a0a08');
const g2 = (d, s) => Math.exp(-d / (s * s));

function sculpt(o) {
  const parts = [], seed = rnd(100), skin = C(o.skin), bruise = C('#4c3f4d'), shirt = C(o.shirt), pants = C(o.pants), v = new THREE.Vector3(), c = new THREE.Color();
  const skinAt = p => { c.copy(skin).lerp(bruise, noise(p.x * 13 + seed, p.y * 13, p.z * 13) * .9).multiplyScalar(.45 + noise(p.x * 34, p.y * 34, p.z * 34 + seed) * .45); const k = noise(p.x * 9, p.y * 9 + seed, p.z * 9); if (k > .7) c.lerp(GORE, Math.min(1, (k - .7) * 7)); return c; };
  const cloth = (base, p, tear) => { const n = noise(p.x * 11 + seed, p.y * 9, p.z * 11), d = noise(p.x * 40, p.y * 40, p.z * 40); if (n > tear) return skinAt(p).lerp(GORE, .35); c.copy(base).multiplyScalar(.4 + d * .45); const b = noise(p.x * 6, p.y * 5 + seed, p.z * 6); if (b > .62) c.lerp(BLOOD, Math.min(.92, (b - .62) * 9)); return c; };
  // geo is given in bind pose. colour(p) paints it, weight(p) returns [boneA, boneB, blend].
  const add = (geo, colour, weight, rough = .012) => {
    if (!geo.index) throw new Error('indexed geometry expected');
    const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i); const k = (noise(v.x * 16 + seed, v.y * 16, v.z * 16) - .5) * 2 * rough;
      v.x += nor.getX(i) * k; v.y += nor.getY(i) * k; v.z += nor.getZ(i) * k; pos.setXYZ(i, v.x, v.y, v.z);
      colour(v).toArray(col, i * 3);
      const w = typeof weight === 'string' ? [weight, weight, 0] : weight(v); si[i * 4] = ID[w[0]]; si[i * 4 + 1] = ID[w[1]]; sw[i * 4] = 1 - w[2]; sw[i * 4 + 1] = w[2];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.computeVertexNormals(); parts.push(geo);
  };
  const ball = (x, y, z, a, b, d, s = 18) => new THREE.SphereGeometry(1, s, s).scale(a, b, d).translate(x, y, z);
  const limb = (a, b, r1, r2, seg = 14) => { const g = new THREE.CylinderGeometry(r1, r2, 1, 12, seg), A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(); return g.scale(1, l, 1).translate(0, -l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), D.normalize())).translate(...a); };
  const bend = (a, b, y, s) => p => [a, b, THREE.MathUtils.smoothstep(y - p.y, -s, s)];

  // Torso: broad shoulders, sunken belly
  const t = new THREE.SphereGeometry(1, 30, 30), tp = t.attributes.position;
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), w = .165 + .055 * THREE.MathUtils.smoothstep(y, -.3, .75) + o.fat * g2((y + .3) ** 2, .5); const f = Math.sqrt(Math.max(0, 1 - y * y)), sq = Math.pow(f, .45) / Math.max(f, .001); tp.setXYZ(i, tp.getX(i) * w * sq, 1.2 + y * .29, tp.getZ(i) * (w * .66) * sq - (y > .4 ? .02 : 0)); }
  add(t, p => cloth(shirt, p, .7), p => ['torso', 'hips', THREE.MathUtils.smoothstep(1.06 - p.y, -.06, .1)], .016);
  add(ball(0, .94, 0, .165 + o.fat * .8, .13, .12 + o.fat * .5), p => cloth(pants, p, .82), 'hips');
  add(limb([0, 1.58, .03], [0, 1.42, -.01], .058, .075, 5), skinAt, p => ['torso', 'head', THREE.MathUtils.smoothstep(p.y, 1.44, 1.53)], .008);

  // Head: deep sockets, open jaw, hollow cheeks
  const hd = new THREE.SphereGeometry(1, 44, 40), hp = hd.attributes.position, tag = [];
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const f = Math.max(0, z);
    const eye = g2((Math.abs(x) - .36) ** 2 + (y - .12) ** 2, .2) * f, mouth = g2((x * .8) ** 2 + ((y + .52) * 1.15) ** 2, .2) * f, nose = g2((x * 1.5) ** 2 + ((y + .14) * .8) ** 2, .17) * f, cheek = g2((Math.abs(x) - .62) ** 2 + (y + .3) ** 2, .26) * f, brow = g2((y - .36) ** 2 + (x * .5) ** 2, .15) * f;
    tag[i] = [eye, mouth, noise(x * 5 + seed, y * 5, z * 5), y, z];
    if (y < 0) { x *= 1 + y * .3; z *= 1 + y * .08; y *= 1.14; }
    z += -.24 * eye - .36 * mouth + .13 * nose - .1 * cheek + .07 * brow; x *= 1 - .14 * cheek;
    hp.setXYZ(i, x * .098, 1.655 + y * .128, z * .118 + .035);
  }
  let hi = 0; const hair = C(o.hair);
  add(hd, p => { const [e, m, n, y, z] = tag[hi++]; skinAt(p); c.lerp(C('#120808'), Math.min(1, e * 1.25)); c.lerp(C('#1a0202'), Math.min(1, m * 1.5)); if (m > .1 && m < .5) c.lerp(GORE, .7); if (!o.bald && y > .25 - (z < 0 ? .6 : 0) + n * .5 && z < .72) c.copy(hair).multiplyScalar(.5 + n); return c; }, 'head', .006);
  for (const s of [-1, 1]) add(ball(s * .1, 1.65, .02, .014, .034, .022, 8), skinAt, 'head', .004);
  const tooth = C('#9c9070'); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .0125; add(new THREE.BoxGeometry(.009, .016, .008).translate(x, 1.605, .125 - x * x * 5), () => c.copy(tooth), 'head', 0); if (i % 2) add(new THREE.BoxGeometry(.009, .015, .008).translate(x, 1.565, .112 - x * x * 5), () => c.copy(tooth), 'head', 0); }

  for (const [s, a, f, th, sh] of [[1, 'aL', 'fL', 'tL', 'sL'], [-1, 'aR', 'fR', 'tR', 'sR']]) {
    const cut = rnd(1.1, 1.3), A = J[a], k = 1 + o.fat * 3;
    add(ball(s * .2, 1.405, 0, .072 * k, .075 * k, .07 * k, 12), p => cloth(shirt, p, .75), p => [a, 'torso', THREE.MathUtils.smoothstep(.2 - Math.abs(p.x), -.03, .06)]);
    add(limb([A[0], 1.42, 0], [s * .25, .85, 0], .06 * k, .032 * k, 20), p => p.y > cut + noise(p.x * 60, 1, p.z * 60) * .06 ? cloth(shirt, p, .8) : skinAt(p), bend(a, f, 1.13, .06), .009);
    add(ball(s * .25, .8, .005, .024, .055, .04, 10), p => skinAt(p).lerp(BLOOD, .55), f, .004);
    for (let i = 0; i < 4; i++) add(limb([s * .25, .77, (i - 1.5) * .021], [s * (.235), .665 + Math.abs(i - 1.5) * .012, (i - 1.5) * .027 + .012], .0095, .005, 4), p => skinAt(p).lerp(BLOOD, .7), f, .002);
    const T = J[th], bare = Math.random() < .3 ? .32 : 0;
    add(limb([T[0], .96, 0], [s * .12, .09, 0], .092 * k, .056 * k, 24), p => p.y < bare ? skinAt(p) : cloth(pants, p, .78), bend(th, sh, .5, .07), .011);
    add(ball(s * .12, .055, .05, .052, .055, .125, 12), p => c.copy(C('#17130f')).lerp(BLOOD, noise(p.x * 20, p.y, p.z * 20) * .5), sh, .004);
  }
  return mergeGeometries(parts);
}

// Loads a converted model (tools/convert.mjs). Limbs rest hanging straight down, whatever pose the model was made in,
// so the same animation drives both kinds of zombie.
async function loadModel(name, tints) {
  const [d, maps] = await Promise.all([import(`./${name}_data.js`).then(m => m.default), modelMaps(name)]);
  const geo = new THREE.BufferGeometry(), at = (n, a, k, norm) => geo.setAttribute(n, new THREE.BufferAttribute(a, k, norm));
  at('position', new Float32Array(bytes(d.pos)), 3); at('normal', new Int8Array(bytes(d.nor)), 3, true); at('uv', new Float32Array(bytes(d.uv)), 2); at('skinIndex', new Uint8Array(bytes(d.si)), 4); at('skinWeight', new Uint8Array(bytes(d.sw)), 4, true); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.idx)), 1));
  const j = d.joints, V3 = a => new THREE.Vector3(...a), one = new THREE.Vector3(1, 1, 1), q = {}, J2 = { ...j };
  // Straighten each limb: arms hang straight down, legs lose their bend but keep part of their spread.
  const chain = (names, spread) => { for (let i = 0; i + 1 < names.length; i++) { const [a, b] = [names[i], names[i + 1]], dir = V3(j[b]).sub(V3(j[a])), l = dir.length(), rest = new THREE.Vector3(dir.x * spread, dir.y < 0 ? dir.y : -l, 0).normalize(); if (!spread) rest.set(0, -1, 0); q[a] = new THREE.Quaternion().setFromUnitVectors(rest, dir.normalize()); J2[b] = V3(J2[a]).addScaledVector(rest, l).toArray(); } };
  for (const s of 'LR') { chain(['a' + s, 'f' + s, 'h' + s], 0); chain(['t' + s, 's' + s, 'k' + s], .5); }
  const lift = ((j.kL[1] - J2.kL[1]) + (j.kR[1] - J2.kR[1])) / 2; for (const k in J2) J2[k] = [J2[k][0], J2[k][1] + lift, J2[k][2]]; // straight legs are longer: raise the body so the feet stay on the ground
  const glow = GLOW[name] ? { emissiveMap: await glowMap(name), emissive: 0xffffff, emissiveIntensity: GLOW[name] } : {};
  return { name, core: CORES[name], geos: [geo], J: J2, inv: NAMES.map(n => new THREE.Matrix4().compose(V3(j[n]), q[n] || new THREE.Quaternion(), one).invert()), eyes: EYES[name].map(e => e.map((v, i) => v - j.head[i])), mats: tints.map(c => new THREE.MeshStandardMaterial({ ...maps, ...glow, metalness: 0, roughness: 1, color: c })) };
}
const EYES = {"boss": [[-0.065,1.645,0.385],[0.023,1.653,0.39]], "office": [[0.028,1.6,0.076],[-0.042,1.596,0.075]], "cook": [[0.038,1.624,0.193],[-0.045,1.625,0.193]], "courier": [[0.034,1.576,0.127],[-0.054,1.573,0.124]], "walker": [[0.03, 1.645, 0.182], [-0.045, 1.645, 0.193]], "runner": [[0.041, 1.65, 0.231], [-0.039, 1.649, 0.233]], "brute": [[0.035, 1.645, 0.182], [-0.044, 1.642, 0.177]]};

const CORES = { boss: [-.004, .089, 0.244] }, GLOW = { boss: 1.6 }; // weak spot, seen from the torso bone; and models with a glow map

let kit;
// Sends every texture to the graphics card up front, so that no zombie makes the game stutter when it first appears
export const warm = R => { for (const looks of Object.values(kit)) if (Array.isArray(looks)) for (const l of looks) for (const m of l.mats || []) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k]) R.initTexture(m[k]); };
export async function prepareZombies() {
  const bump = canvasTex(256, 256, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = rnd(60, 200) | 0; g.fillStyle = `rgba(${v},${v},${v},.3)`; g.fillRect(rnd(256), rnd(256), rnd(1, 4), rnd(1, 4)); } }, { srgb: false, repeat: [3, 3] });
  const mk = (n, o) => Array.from({ length: n }, () => sculpt({ skin: pick(['#79866a', '#8a8b78', '#6d7a70', '#938873']), shirt: pick(['#6b6f73', '#5b2f2a', '#33505c', '#857a5c', '#3c4a34', '#a39c8d']), pants: pick(['#23282f', '#3a3228', '#2d3430', '#4a4640']), hair: pick(['#0d0b0a', '#1c1410', '#2b2622']), bald: Math.random() < .25, fat: rnd(0, .03), ...o }));
  kit = { eye: [0xffc36b, 0xff3a1a, 0xff1505].map(c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.6) })), eyeG: new THREE.SphereGeometry(.0082, 10, 8) };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, bumpMap: bump, bumpScale: 1.6 }), made = (n, o) => [{ geos: mk(n, o), J, mats: [mat], eyes: [-1, 1].map(s => [s * .035, .17, .106]) }];
  const sculpted = { walker: () => made(5, {}), runner: () => made(3, { fat: -.012, skin: '#96907f', shirt: '#4a1512' }), brute: () => made(2, { fat: .075, skin: '#5f6b52', shirt: '#2c2a26', bald: true }), boss: () => made(1, { fat: .1, skin: '#57485a', shirt: '#57485a', pants: '#15120f', bald: true }) };
  await Promise.all(Object.entries(LOOKS).map(async ([type, looks]) => {
    const got = (await Promise.all(Object.entries(looks).map(([k, tints]) => loadModel(k, tints).catch(e => { console.error(k + ' model', e); return null; })))).filter(Boolean);
    kit[type] = got.length ? got : sculpted[type](); bag[type] = [];
  }));
}
// Every look of a type, with the tints that vary it.
const LOOKS = {
  walker: { walker: ['#c4c4c4', '#a89f92', '#8f9a8c'], office: ['#b4b4b4', '#a39c94'], cook: ['#bcbcbc', '#a8a294'], courier: ['#c4c4c4', '#a4a4a4'] },
  runner: { runner: ['#b4b4b4', '#9a9f96', '#a8988c'] }, brute: { brute: ['#b0b0b0', '#9aa394'] }, boss: { boss: ['#d0d0d0'] },
};
const bag = {}; // looks are dealt like cards, so a group is always mixed
const deal = type => { if (!bag[type].length) bag[type] = kit[type].map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(e => e[1]); return bag[type].pop(); };

export const TYPES = {
  walker: { hp: 100, speed: [1.5, 2.3], dmg: 12, score: 50, scale: [.97, 1.08], eye: 0, reach: 1.45, pitch: 1 },
  runner: { hp: 70, speed: [4.1, 5], dmg: 9, score: 80, scale: [.94, 1.02], eye: 1, reach: 1.45, pitch: 1.45 },
  brute: { hp: 750, speed: [1.7, 2], dmg: 30, score: 400, scale: [1.42, 1.5], eye: 2, reach: 2.1, pitch: .55 },
  boss: { hp: 7000, speed: [2.1, 2.1], dmg: 28, score: 3000, scale: [1.95, 1.95], eye: 2, reach: 3, pitch: .38, fall: 1.5, girth: .32 },
};

export class Zombie {
  constructor(type, x, z, mult = 1, look) {
    const T = this.T = TYPES[type]; this.type = type; this.scale = rnd(...T.scale); this.speed = rnd(...T.speed); this.hp = T.hp * mult; const K = (look && kit[type].find(k => k.name === look)) || deal(type), J = K.J; this.look = K.name; this.core = new THREE.Vector3(...(K.core || [0, .3, .16])); this.hipY = J.hips[1]; this.skull = new THREE.Vector3(0, K.eyes[0][1], K.eyes[0][2] - .08); // middle of the head, seen from its bone
    const bones = NAMES.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), B = this.b = Object.fromEntries(NAMES.map((n, i) => [n, bones[i]]));
    for (const n of NAMES) { const p = PARENT[n], q = p ? J[p] : [0, 0, 0]; B[n].position.set(J[n][0] - q[0], J[n][1] - q[1], J[n][2] - q[2]); if (p) B[p].add(B[n]); }
    const m = this.mesh = new THREE.SkinnedMesh(pick(K.geos), pick(K.mats)); m.add(B.hips); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones, K.inv?.map(x => x.clone())), K.inv && m.matrixWorld); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    for (const p of K.eyes) { const e = new THREE.Mesh(kit.eyeG, kit.eye[T.eye]); e.position.set(...p); B.head.add(e); }
    this.root = new THREE.Group(); this.root.add(m); this.root.position.set(x, 0, z); this.root.scale.setScalar(this.scale); this.root.rotation.y = rnd(6);
    this.pos = this.root.position; this.ph = rnd(6); this.seed = rnd(100); this.stun = 0; this.atk = 0; this.cool = 0; this.dead = 0; this.alive = true; this.voice = rnd(1, 6); this.limp = type === 'walker' ? rnd(0, .5) : 0; this.reachArm = rnd(.5, 1); this.move = 0; this.flinch = 0; this.vx = this.vz = 0;
  }
  corePos(v) { return this.b.torso.localToWorld(v.copy(this.core)); } // the boss's weak spot
  headPos(v) { return this.b.head.localToWorld(v.copy(this.skull)); }
  die(dirX, dirZ, headOff) {
    this.alive = false; this.dead = .001; this.headOff = headOff; if (headOff) this.b.head.scale.setScalar(.001);
    const f = this.root.rotation.y; this.back = Math.sin(f) * dirX + Math.cos(f) * dirZ < 0 ? -1 : 1;
    this.pose = Array.from({ length: 8 }, () => rnd(-1, 1)); this.vx = dirX * 1.6; this.vz = dirZ * 1.6;
  }
  animate(dt, t) {
    const b = this.b, s = this.seed;
    if (!this.alive) {
      this.dead += dt; const k = Math.min(1, this.dead / (this.T.fall || .62)), e = k * k * (2.4 - 1.4 * k), p = this.pose, q = Math.min(1, this.dead * 3);
      this.mesh.rotation.x = this.back * e * 1.5; this.mesh.position.y = Math.sin(e * 1.57) * .1; this.mesh.rotation.z = p[0] * .2 * e;
      const to = (o, x, z = 0) => { o.rotation.x = damp(o.rotation.x, x, 7, dt); o.rotation.z = damp(o.rotation.z, z, 7, dt); };
      to(b.torso, -this.back * .12, p[1] * .2); to(b.aL, p[2] * .5, .5 + p[3] * .5); to(b.aR, p[4] * .5, -.5 - p[3] * .5); to(b.fL, -.6 * q); to(b.fR, -.3 * q); to(b.tL, -this.back * .1 + p[5] * .15, .2); to(b.tR, p[6] * .15, -.15); to(b.sL, this.back < 0 ? .5 : .1); to(b.sR, .15); to(b.head, p[7] * .5, p[2] * .5);
      if (this.dead > 7) this.root.position.y -= dt * .35;
      return this.dead < 9.5;
    }
    if (this.type === 'boss') { bossPose(this, dt, t); return true; }
    const sp = this.move, run = this.type === 'runner'; this.ph += dt * (run ? 2.5 : 3) * (sp / this.scale) * (run ? 1 : 1.05);
    const w = Math.min(1, sp / 1.2), S = Math.sin(this.ph), CO = Math.cos(this.ph), amp = (run ? .85 : .48) * w;
    this.flinch = Math.max(0, this.flinch - dt * 4); const fl = this.flinch;
    b.tL.rotation.x = -S * amp; b.tR.rotation.x = S * amp * (1 - this.limp); b.sL.rotation.x = .12 + Math.max(0, CO) * amp * 1.4; b.sR.rotation.x = .12 + Math.max(0, -CO) * amp * 1.4 * (1 - this.limp);
    b.hips.position.y = this.hipY - (run ? .06 : .02) + Math.abs(CO) * .035 * w; b.hips.rotation.z = S * .06 * w + this.limp * .1; b.hips.rotation.y = S * .12 * w;
    b.torso.rotation.set((run ? .42 : .2) - fl * .7 + Math.sin(t * 1.3 + s) * .04, -S * .16 * w + fl * .4 * Math.sin(s * 9), Math.sin(t * .9 + s) * .06 - b.hips.rotation.z);
    b.head.rotation.set((run ? -.35 : -.12) + Math.sin(t * 1.7 + s) * .09 - fl * .4, Math.sin(t * .8 + s) * .2, .16 * Math.sin(s) + (noise(t * 6, s, 0) - .5) * .25);
    const swing = this.atk > 0 ? Math.sin(Math.min(1, (1 - this.atk / .75) * 1.25) * Math.PI * 2) : 0, up = run && !this.atk ? -.7 : -1.25 * this.reachArm - .15;
    b.aL.rotation.set(up + Math.sin(t * 2 + s) * .1 + (run ? S * .7 : 0) - swing * .9, 0, .1 - swing * .2); b.aR.rotation.set(up * .9 + Math.cos(t * 1.8 + s) * .1 - (run ? S * .7 : 0) - swing * 1.1, 0, -.12 + swing * .2);
    b.fL.rotation.x = -.35 - (run ? .5 : 0) + Math.sin(t * 2.3 + s) * .1 + Math.max(0, swing) * .3; b.fR.rotation.x = -.25 - (run ? .5 : 0) + Math.cos(t * 2 + s) * .1;
    return true;
  }
}
