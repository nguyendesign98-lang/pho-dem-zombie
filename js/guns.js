// First-person weapons: Tripo models (<gun>_data.js + models/), or guns built from bevelled parts if a model fails to load. Barrels point to -z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Batch, bytes, canvasTex, modelMaps, rnd } from './util.js';

export const GUNS = [
  { id: 'rifle', name: 'Súng trường', mag: 30, reserve: 150, dmg: 36, rate: .092, auto: true, pellets: 1, spread: .012, aim: .0025, kick: .017, reload: 1.9, pos: [.2, -.205, -.4], ads: [0, -.1475, -.34], fov: 50, muzzle: [0, .035, -.62], cap: 300 },
  { id: 'shotgun', name: 'Shotgun', mag: 7, reserve: 28, dmg: 26, rate: .78, auto: false, pellets: 9, spread: .055, aim: .036, kick: .07, reload: 2.3, pos: [.2, -.2, -.42], ads: [0, -.1, -.34], fov: 58, muzzle: [0, .04, -.72], cap: 56 },
  { id: 'pistol', name: 'Súng ngắn', mag: 15, reserve: Infinity, dmg: 32, rate: .15, auto: false, pellets: 1, spread: .014, aim: .003, kick: .024, reload: 1.2, pos: [.17, -.18, -.44], ads: [0, -.099, -.4], fov: 60, muzzle: [0, .055, -.21], cap: Infinity },
];

async function loadGun(id) {
  const [d, maps] = await Promise.all([import(`./${id}_data.js`).then(m => m.default), modelMaps(id)]), mat = new THREE.MeshStandardMaterial({ ...maps, metalness: .7, roughness: 1, side: THREE.DoubleSide }); mat.normalScale.setScalar(.7); if (id === 'rifle') mat.color.setRGB(.34, .25, .15); // the pale stock sits right in the torch beam
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.46, .95, roughnessFactor);'); }; // worn steel, not chrome
  const at = { position: new THREE.BufferAttribute(new Float32Array(bytes(d.pos)), 3), normal: new THREE.BufferAttribute(new Int8Array(bytes(d.nor)), 3, true), uv: new THREE.BufferAttribute(new Float32Array(bytes(d.uv)), 2) };
  return ['body', 'part'].map(k => { const g = new THREE.BufferGeometry(); for (const n in at) g.setAttribute(n, at[n]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d[k])), 1)); return new THREE.Mesh(g, mat); });
}

export async function buildGuns() {
  const model = Object.fromEntries(await Promise.all(GUNS.map(async d => [d.id, await loadGun(d.id).catch(e => { console.error(d.id + ' model', e); return null; })])));
  const std = o => new THREE.MeshStandardMaterial(o);
  const worn = canvasTex(128, 128, g => { g.fillStyle = '#888'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { const v = rnd(90, 190) | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(rnd(128), rnd(128), rnd(1, 9), 1); } }, { srgb: false, repeat: [2, 2] });
  const steel = std({ color: 0x3c4046, roughness: .62, metalness: .85, roughnessMap: worn }), poly = std({ color: 0x1b1d1e, roughness: .72 }), tan = std({ color: 0x6a5a40, roughness: .75 }), wood = std({ color: 0x54301a, roughness: .5 }), glove = std({ color: 0x24231f, roughness: .9 }), sleeve = std({ color: 0x1d201a, roughness: 1 }), shell = std({ color: 0x9c1a12, roughness: .5 });
  const dot = new THREE.MeshBasicMaterial({ color: new THREE.Color(8, .5, .2), depthTest: false, transparent: true });
  const tri = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 3, .9) });
  const R = (b, m, w, h, d, x, y, z, rx = 0, r = .006) => b.add(m, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), x, y, z, 0, rx);
  const T = (b, m, r, l, x, y, z, s = 18) => b.cyl(m, r, r, l, x, y, z, 0, Math.PI / 2, 0, s);
  const hand = (b, x, y, z, left) => { // a gloved fist and forearm
    R(b, glove, .062, .085, .075, x, y, z, .2, .025); for (let i = 0; i < 4; i++) R(b, glove, .072, .019, .032, x + (left ? .008 : -.008), y + .03 - i * .021, z - .032, .1, .009);
    const s = left ? -1 : 1, g = new THREE.CapsuleGeometry(.042, .34, 6, 14), q = new THREE.Vector3(s * (left ? .34 : .18), -.55, .72).normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q)); b.add(sleeve, g, x + q.x * .24, y + q.y * .24, z + q.z * .24);
  };
  const out = GUNS.map(d => { const g = new THREE.Group(), mag = new THREE.Group(), slide = new THREE.Group(); g.add(mag, slide); g.visible = false; return { ...d, g, magMesh: mag, slide, ammo: d.mag, left: d.reserve }; });
  { // rifle
    const { g, magMesh, slide } = out[0], b = new Batch(), M = model.rifle, up = M ? .013 : 0;
    if (!M) {
    R(b, steel, .044, .062, .25, 0, .03, 0); R(b, poly, .042, .045, .2, 0, -.012, .01); R(b, tan, .05, .056, .25, 0, .033, -.24, 0, .012);
    for (let i = 0; i < 6; i++) { R(b, poly, .054, .012, .022, 0, .033, -.15 - i * .036); }
    R(b, steel, .022, .012, .46, 0, .068, -.12, 0, .002); for (let i = 0; i < 20; i++) b.box(poly, .024, .006, .01, 0, .076, .09 - i * .022);
    T(b, steel, .0095, .24, 0, .035, -.46); T(b, steel, .015, .075, 0, .035, -.59); for (let i = 0; i < 3; i++) b.box(poly, .032, .008, .01, 0, .035, -.57 - i * .018);
    R(b, tan, .036, .1, .05, 0, -.075, .085, .35, .012); R(b, poly, .012, .006, .06, 0, -.055, .03); T(b, steel, .016, .16, 0, .028, .19); R(b, tan, .036, .085, .15, 0, .005, .27, 0, .014); R(b, poly, .038, .11, .02, 0, -.005, .35);
    R(b, poly, .02, .05, .024, .034, .035, -.33, 0, .008); hand(b, -.005, -.02, -.25, true);
    } else { g.add(M[0]); magMesh.add(M[1]); hand(b, -.005, -.02, -.31, true); }
    // red dot sight
    R(b, poly, .038, .016, .07, 0, .088 + up, .0); for (const s of [-1, 1]) R(b, poly, .005, .052, .036, s * .021, .118 + up, -.01, 0, .002); R(b, poly, .047, .006, .036, 0, .145 + up, -.01, 0, .002);
    hand(b, 0, -.06, .09); b.build(g);
    const dt = new THREE.Mesh(new THREE.CircleGeometry(.0011, 12), dot); dt.position.set(0, .1195 + up, -.01); dt.renderOrder = 9; g.add(dt); out[0].dot = dt; out[0].ads = [0, -.1195 - up, M ? -.37 : -.3];
    if (!M) { const m = new Batch(); R(m, poly, .026, .12, .058, 0, -.085, -.07, -.12); R(m, poly, .026, .07, .056, 0, -.165, -.088, -.28); m.build(magMesh);
    const s = new Batch(); R(s, steel, .03, .012, .03, .024, .045, .04); s.build(slide); }
  }
  { // pump shotgun
    const { g, slide } = out[1], b = new Batch(), M = model.shotgun, s = new Batch();
    if (M) { g.add(M[0]); slide.add(M[1]); T(b, steel, .0135, .24, 0, .013, -.19); b.box(tri, .005, .006, .004, 0, .066, -.6); hand(b, 0, -.04, .14); hand(s, -.005, -.015, -.19, true); out[1].pump = .06; out[1].ads = [0, -.086, -.5]; } else {
    R(b, steel, .046, .07, .22, 0, .02, .02, 0, .01); T(b, steel, .0145, .56, 0, .042, -.36); T(b, steel, .0135, .48, 0, .008, -.33); R(b, steel, .012, .008, .012, 0, .062, -.63); b.box(tri, .005, .008, .004, 0, .068, -.625);
    R(b, wood, .04, .075, .06, 0, -.045, .13, .55, .016); R(b, wood, .038, .08, .24, 0, -.05, .27, .14, .018); R(b, poly, .044, .11, .02, 0, -.045, .4, .1); R(b, poly, .012, .006, .06, 0, -.035, .06); for (let i = 0; i < 4; i++) T(b, shell, .009, .055, -.031, .035 - i * .0, -.03 + i * .024 - .02, 10);
    hand(b, 0, -.05, .13);
    T(s, wood, .026, .15, 0, .008, -.27); for (let i = 0; i < 6; i++) T(s, poly, .0272, .006, 0, .008, -.215 - i * .022); hand(s, -.005, -.03, -.27, true); out[1].ads = [0, -.079, -.42]; }
    b.build(g); s.build(slide);
  }
  { // pistol
    const { g, magMesh, slide } = out[2], b = new Batch(), M = model.pistol; out[2].ads = [0, -.077, -.36];
    if (M) { g.add(M[0]); slide.add(M[1]); } else { R(b, poly, .028, .03, .16, 0, .018, -.09); R(b, poly, .03, .105, .046, 0, -.045, -.005, .22, .01); R(b, poly, .01, .006, .045, 0, -.022, -.055); } hand(b, 0, -.05, 0); hand(b, -.03, -.07, -.012, true); b.build(g);
    const s = new Batch(); if (!M) { R(s, steel, .029, .034, .19, 0, .05, -.095, 0, .005); T(s, steel, .008, .02, 0, .05, -.195); for (let i = 0; i < 5; i++) s.box(poly, .031, .024, .003, 0, .05, -.02 - i * .008); for (const x of [-.008, .008]) R(s, poly, .006, .01, .006, x, .071, -.01, 0, .001); } s.box(tri, .003, M ? .003 : .008, .003, 0, M ? .073 : .071, -.18); s.build(slide);
    const m = new Batch(); R(m, steel, .02, .09, .032, 0, -.055, 0, .22); m.build(magMesh);
  }
  for (const o of out) o.g.traverse(m => { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; });
  return out;
}
