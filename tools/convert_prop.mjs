// Turns a static Tripo GLB into a data module: centred, standing on the ground, front to +z.
// Usage: node tools/convert_prop.mjs name length [yawDegrees]
import fs from 'fs'; import * as THREE from 'three'; import { readGlb, b64, saveTextures } from './glb.mjs';
const [, , name, len, yaw = 0] = process.argv, glb = await readGlb(`src/${name}.glb`), { j, acc } = glb, P = j.meshes[0].primitives[0], pos = acc(P.attributes.POSITION), nor = acc(P.attributes.NORMAL), uv = acc(P.attributes.TEXCOORD_0), idx = acc(P.indices);
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.rotateY(yaw * Math.PI / 180); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), c = g.boundingBox.getCenter(new THREE.Vector3()), k = len / s.z; g.translate(-c.x, -g.boundingBox.min.y, -c.z).scale(k, k, k);
const n2 = new Int8Array(nor.length), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < nor.length; i += 3) { v.set(nor[i], nor[i + 1], nor[i + 2]).normalize().applyAxisAngle(up, yaw * Math.PI / 180).multiplyScalar(127); n2.set([v.x, v.y, v.z].map(Math.round), i); }
const size = s.multiplyScalar(k).toArray().map(x => +x.toFixed(3));
fs.writeFileSync(`game/js/${name}_data.js`, `// Made by tools/convert_prop.mjs from a Tripo model. Arrays are base64.\nexport default ${JSON.stringify({ size, pos: b64(g.attributes.position.array), nor: b64(n2), uv: b64(uv), idx: b64(new Uint16Array(idx)) }).replace(/,"/g, ',\n"')};\n`);
saveTextures(glb, name); console.log(name, size, idx.length / 3);
