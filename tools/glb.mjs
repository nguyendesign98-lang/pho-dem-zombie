// Reads the (meshopt-compressed) GLB files that Tripo exports.
import fs from 'fs'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export async function readGlb(src) {
  const d = fs.readFileSync(src), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), bin = d.subarray(28 + n);
  await MeshoptDecoder.ready;
  const view = i => { const v = j.bufferViews[i], x = v.extensions?.EXT_meshopt_compression; if (!x) return new Uint8Array(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); const o = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(o, x.count, x.byteStride, bin.subarray(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength), x.mode, x.filter); return o; };
  const T = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, S = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const acc = i => { const a = j.accessors[i], A = T[a.componentType], v = j.bufferViews[a.bufferView], b = view(a.bufferView), k = S[a.type], st = v.byteStride || k * A.BYTES_PER_ELEMENT, o = new A(a.count * k), dv = b.buffer; for (let q = 0; q < a.count; q++) o.set(new A(dv.slice((a.byteOffset || 0) + q * st, (a.byteOffset || 0) + q * st + k * A.BYTES_PER_ELEMENT)), q * k); return o; };
  return { j, view, acc };
}
export const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
export const saveTextures = ({ j, view }, name) => { fs.mkdirSync('game/models', { recursive: true }); for (const im of j.images) fs.writeFileSync(`game/models/${name}_${im.name.split('_').pop()}.jpg`, view(im.bufferView)); };
