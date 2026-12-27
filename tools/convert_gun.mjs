// Turns a Tripo gun GLB into a data module: barrel to -z, sized for the first-person view, moving part split off.
// Usage: node tools/convert_gun.mjs rifle|shotgun|pistol
import fs from 'fs'; import { readGlb, b64, saveTextures } from './glb.mjs';
const name = process.argv[2];
// scale, then move by dy/dz. part(x, y, z) picks the moving triangles in the model's own units (barrel already towards -z).
const G = {
  rifle: { flip: true, k: 1, dy: -.243, dz: -.115, part: (x, y, z) => y < .204 && z < .05 && z > -.1, drop: (x, y, z) => y > .312 && z < -.4 }, // magazine; the front sight goes, it would block the red dot
  shotgun: { k: 1.05, dy: -.111, dz: -.09, part: (x, y, z) => y < .138 && y > .085 && z < .002 && z > -.184 }, // pump
  pistol: { k: .22, dy: -.087, dz: -.085, part: (x, y, z) => y > .567 && z < .4 }, // slide
}[name];
const glb = await readGlb(`src/${name}.glb`), { j, acc } = glb, P = j.meshes[0].primitives[0], pos = acc(P.attributes.POSITION), nor = acc(P.attributes.NORMAL), uv = acc(P.attributes.TEXCOORD_0), idx = acc(P.indices), f = G.flip ? -1 : 1;
for (let i = 0; i < pos.length; i += 3) { pos[i] *= f; pos[i + 2] *= f; nor[i] *= f; nor[i + 2] *= f; }
const body = [], part = []; for (let i = 0; i < idx.length; i += 3) { const t = [...idx.subarray(i, i + 3)], c = k => t.reduce((a, v) => a + pos[v * 3 + k], 0) / 3; if (!G.drop?.(c(0), c(1), c(2))) (G.part(c(0), c(1), c(2)) ? part : body).push(...t); }
for (let i = 0; i < pos.length; i += 3) { pos[i] *= G.k; pos[i + 1] = pos[i + 1] * G.k + G.dy; pos[i + 2] = pos[i + 2] * G.k + G.dz; }
fs.writeFileSync(`game/js/${name}_data.js`, `// Made by tools/convert_gun.mjs from a Tripo model. Arrays are base64.\nexport default ${JSON.stringify({ pos: b64(pos), nor: b64(nor), uv: b64(uv), body: b64(new Uint16Array(body)), part: b64(new Uint16Array(part)) }).replace(/,"/g, ',\n"')};\n`);
saveTextures(glb, name); console.log(name, body.length / 3, part.length / 3);
