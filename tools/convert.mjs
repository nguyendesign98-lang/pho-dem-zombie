// Turns a Tripo GLB with a Mixamo skeleton into a small data module for the game's 11-bone rig, plus its textures.
// Usage: node tools/convert.mjs src/walker.glb walker
import fs from 'fs'; import * as THREE from 'three'; import { readGlb, b64, saveTextures } from './glb.mjs';
const [, , src, name] = process.argv, H = 1.78;
const glb = await readGlb(src), { j, acc } = glb;
const P = j.meshes[0].primitives[0], at = P.attributes, pos = acc(at.POSITION), nor = acc(at.NORMAL), uv = acc(at.TEXCOORD_0), jo = acc(at.JOINTS_0), we = acc(at.WEIGHTS_0), idx = acc(P.indices), ibm = acc(j.skins[0].inverseBindMatrices);
const N = ['hips', 'torso', 'head', 'aL', 'fL', 'aR', 'fR', 'tL', 'sL', 'tR', 'sR', 'kL', 'kR'], bn = j.skins[0].joints.map(i => j.nodes[i].name.replace('mixamorig:', ''));
const to = b => { const s = b.startsWith('Left') ? 'L' : 'R'; if (b === 'Hips') return [['hips', 1]]; if (/^Spine|Shoulder/.test(b)) return [['torso', 1]]; if (b === 'Neck') return [['torso', .5], ['head', .5]]; if (/^Head/.test(b)) return [['head', 1]]; if (/UpLeg/.test(b)) return [['t' + s, 1]]; if (/Leg/.test(b)) return [['s' + s, 1]]; if (/Foot|Toe/.test(b)) return [['k' + s, 1]]; if (/ForeArm|Hand/.test(b)) return [['f' + s, 1]]; return [['a' + s, 1]]; };
const hip = new THREE.Matrix4().fromArray(ibm, bn.indexOf('Hips') * 16).invert().elements; // centre the hips over the origin
const M = new THREE.Matrix4().makeTranslation(hip[14] * H, 0, -hip[12] * H).multiply(new THREE.Matrix4().makeScale(H, H, H)).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)), v = new THREE.Vector3(), W = {};
bn.forEach((b, i) => { W[b] = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(ibm, i * 16).invert()).applyMatrix4(M).toArray().map(x => +x.toFixed(4)); });
const J = { hips: W.Hips, torso: W.Spine, head: W.Neck, aL: W.LeftArm, fL: W.LeftForeArm, hL: W.LeftHand, aR: W.RightArm, fR: W.RightForeArm, hR: W.RightHand, tL: W.LeftUpLeg, sL: W.LeftLeg, tR: W.RightUpLeg, sR: W.RightLeg, kL: W.LeftFoot, kR: W.RightFoot };
const c = pos.length / 3, p2 = new Float32Array(c * 3), n2 = new Int8Array(c * 3), si = new Uint8Array(c * 4), sw = new Uint8Array(c * 4);
for (let i = 0; i < c; i++) {
  v.fromArray(pos, i * 3).applyMatrix4(M).toArray(p2, i * 3); v.set(-nor[i * 3 + 2], nor[i * 3 + 1], nor[i * 3]).normalize().multiplyScalar(127); n2.set([v.x, v.y, v.z].map(Math.round), i * 3);
  const w = {}; for (let k = 0; k < 4; k++) for (const [b, f] of to(bn[jo[i * 4 + k]])) w[b] = (w[b] || 0) + we[i * 4 + k] * f;
  const l = Object.entries(w).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, e) => a + e[1], 0); let rest = 255; l.forEach(([b, f], k) => { const q = Math.min(rest, Math.round(f / t * 255)); si[i * 4 + k] = N.indexOf(b); sw[i * 4 + k] = q; rest -= q; }); sw[i * 4] += rest;
}
fs.writeFileSync(`game/js/${name}_data.js`, `// Made by tools/convert.mjs from a Tripo model. Arrays are base64.\nexport default ${JSON.stringify({ joints: J, pos: b64(p2), nor: b64(n2), uv: b64(uv), si: b64(si), sw: b64(sw), idx: b64(idx) }).replace(/,"/g, ',\n"')};\n`);
saveTextures(glb, name);
console.log(J, c, idx.length / 3);
