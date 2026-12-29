// The street: a crossroads of tube houses at night, in the rain.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rnd, pick, noise, bytes, canvasTex, modelMaps, Batch } from './util.js';
import { buildHouses } from './houses.js';

export const PLAZA = 22, STREET = 6, LIMIT = 34;
export const std = o => new THREE.MeshStandardMaterial(o);

export function speckle(g, w, h, n, a, dark = 0, light = 255) {
  for (let i = 0; i < n; i++) { const v = (rnd(dark, light)) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(rnd(w), rnd(h), rnd(1, 3), rnd(1, 3)); }
}

export function asphalt(base = '#3b3d40', tint = 0xb8bcc4, rep = [9, 9]) {
  const S = 1024, puddle = (x, y) => noise(x / S * 6 + 3, y / S * 6 + 9, 1) * .7 + noise(x / S * 17, y / S * 17, 4) * .3;
  const color = canvasTex(S, S, g => {
    g.fillStyle = base; g.fillRect(0, 0, S, S); speckle(g, S, S, 26000, .13);
    g.strokeStyle = 'rgba(8,8,10,.7)';
    for (let i = 0; i < 22; i++) { g.lineWidth = rnd(1, 3); g.beginPath(); let x = rnd(S), y = rnd(S); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += rnd(-50, 50), y += rnd(-50, 50)); g.stroke(); }
  }, { repeat: rep });
  const field = (lo, hi) => canvasTex(512, 512, g => {
    const im = g.createImageData(512, 512);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      // fade towards the tile edge so that the repeat has no seam
      const e = Math.min(1, Math.min(x, y, 511 - x, 511 - y) / 60), p = puddle(x * 2, y * 2) * e + .42 * (1 - e);
      const wet = THREE.MathUtils.smoothstep(p, .5, .6), v = (lo + (hi - lo) * wet) + rnd(-14, 14) * (1 - wet), i = (y * 512 + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { srgb: false, repeat: rep });
  return std({ map: color, roughnessMap: field(165, 14), bumpMap: field(150, 90), bumpScale: 1.4, metalness: 0, color: tint });
}

const SIGNS = [['PHỞ ĐÊM', '#ff3b2f'], ['KARAOKE', '#ff4fa3'], ['NHÀ THUỐC', '#41ffb0'], ['TẠP HÓA', '#ffd23f'], ['CÀ PHÊ', '#ff8a3c'], ['NHÀ NGHỈ', '#4fc8ff'], ['SỬA XE', '#fff0c9'], ['BÚN BÒ', '#ff5b3b']];
export function signMat([text, col]) {
  const t = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#0c0a0b'; g.fillRect(0, 0, w, h); g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24);
    g.font = '800 76px "Be Vietnam Pro", "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(text, w / 2, h / 2 + 6, w - 60);
  });
  return std({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 3.2, roughness: .4 });
}

// Vehicles are Tripo models (<name>_data.js + models/). Without them the cars are built from boxes and there are no motorbikes.
export async function loadProps() {
  const one = async name => {
    const [d, maps] = await Promise.all([import(`./${name}_data.js`).then(m => m.default), modelMaps(name)]), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes(d.pos)), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.nor)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bytes(d.uv)), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.idx)), 1));
    return { g, size: d.size, mat: std({ ...maps, metalness: .6, roughness: 1, side: THREE.DoubleSide }) };
  };
  return Object.fromEntries(await Promise.all(['sedan', 'motorbike'].map(async n => [n, await one(n).catch(e => { console.error(n + ' model', e); return null; })])));
}
// Puts copies of one model in the street. items: [Matrix4, tint]
export function place(scene, prop, items) {
  const m = new THREE.InstancedMesh(prop.g, prop.mat, items.length); items.forEach(([x, c], i) => { m.setMatrixAt(i, x); m.setColorAt(i, new THREE.Color(c)); });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m);
}

// What every map is built with: a batch for the fixed parts, solids to bump into, cover, barrels, cars and the night sky.
export function kit(scene, props) {
  const B = new Batch(), solids = [], barrels = [], H = Math.PI / 2;
  const solid = (x, z, w, d, h, extra) => { const s = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, ...extra }; solids.push(s); return s; };
  const concrete = std({ color: 0x77756e, roughness: .9 }), dark = std({ color: 0x191a1c, roughness: .6, metalness: .4 }), paint = std({ color: 0xa9a28a, roughness: .7 });
  const glass = std({ color: 0x0a0f12, roughness: .08, metalness: .6 }), rubber = std({ color: 0x0c0c0d, roughness: .9 }), chrome = std({ color: 0x9aa0a5, roughness: .25, metalness: 1 }), tail = std({ color: 0x300000, emissive: 0xff1800, emissiveIntensity: 2.5 });
  const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
  const footprint = (x, z, ry, w, l, h) => { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); solid(x, z, w * c + l * s, l * c + w * s, h); };
  const parked = [];
  function car(x, z, ry, col, burnt, tint) {
    footprint(x, z, ry, 1.9, 4.4, 1.45);
    if (props.sedan) { parked.push([new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), tint]); return; }
    const m = std({ color: col, roughness: burnt ? .95 : .28, metalness: burnt ? .1 : .55 });
    B.base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    B.add(m, rb(1.8, .55, 4.3, .16), 0, .62, 0).add(m, rb(1.72, .2, 1.3, .09), 0, .9, 1.35).add(m, rb(1.72, .2, .8, .09), 0, .9, -1.7);
    B.add(glass, rb(1.52, .56, 2.1, .2), 0, 1.15, -.35).add(m, rb(1.36, .1, 1.5, .05), 0, 1.43, -.4);
    for (const s of [-1, 1]) { B.box(m, .07, .6, .1, s * .73, 1.14, -.2); for (const q of [-1.35, 1.35]) B.cyl(rubber, .34, .34, .24, s * .82, .34, q, 0, 0, H, 20).cyl(chrome, .19, .19, .25, s * .825, .34, q, 0, 0, H, 10); B.box(burnt ? dark : tail, .4, .13, .05, s * .6, .75, -2.14).box(chrome, .42, .15, .05, s * .58, .72, 2.14); }
    B.box(dark, 1.7, .16, .12, 0, .42, 2.15).box(dark, 1.7, .16, .12, 0, .42, -2.15);
    B.base = null;
  }
  const jersey = new THREE.ExtrudeGeometry(new THREE.Shape([[-.32, 0], [.32, 0], [.27, .18], [.12, .4], [.09, .95], [-.09, .95], [-.12, .4], [-.27, .18]].map(p => new THREE.Vector2(...p))), { depth: 2.4, bevelEnabled: false }).translate(0, 0, -1.2);
  const block = (x, z, r) => { B.add(concrete, jersey, x, 0, z, r); r ? solid(x, z, 2.4, .6, .95) : solid(x, z, .6, 2.4, .95); };
  const wood = std({ roughness: .85, map: canvasTex(128, 128, g => { g.fillStyle = '#6e5232'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${rnd(.05, .25)})`; g.fillRect(0, i * 21, 128, 19); g.fillStyle = '#1e140a'; g.fillRect(0, i * 21 + 19, 128, 2); } g.strokeStyle = '#4d3820'; g.lineWidth = 14; g.strokeRect(0, 0, 128, 128); }) });
  const crates = (x, z, n) => { B.box(wood, 1.1, 1.1, 1.1, x, .55, z, .2); if (n > 1) B.box(wood, 1, 1, 1, x + .1, 1.6, z, .7).box(wood, 1.1, 1.1, 1.1, x + 1.25, .55, z + .2, -.1); solid(x + (n > 1 ? .6 : 0), z, n > 1 ? 2.6 : 1.3, 1.4, n > 1 ? 2 : 1.1); };
  const red = std({ color: 0x9c1c12, roughness: .4, metalness: .5 }), band = std({ color: 0xe0b52a, roughness: .5 });
  const barrel = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const bb = new Batch(); bb.cyl(red, .3, .3, .92, 0, .46, 0, 0, 0, 0, 20).cyl(red, .32, .32, .04, 0, .3, 0, 0, 0, 0, 20).cyl(red, .32, .32, .04, 0, .62, 0, 0, 0, 0, 20).cyl(band, .304, .304, .14, 0, .46, 0, 0, 0, 0, 20); bb.build(g);
    scene.add(g); const b = { g, x, z, hp: 60, dead: false }; b.solid = solid(x, z, .62, .62, .95, { barrel: b }); barrels.push(b);
  };
  const beam = (r, h) => new THREE.Mesh(new THREE.ConeGeometry(r, h, 28, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;void main(){float f=dot(n,v);f=f*f/max(dot(n,n)*dot(v,v),1e-5);gl_FragColor=vec4(vec3(1.,.55,.22)*f*pow(clamp(u.y,.0001,1.),2.2)*.16,1.);}' }));
  const sky = (hemi = [0x7596a8, 0x2a221a, 1.15], moonC = 0x8fb4d8) => {
  scene.add(new THREE.HemisphereLight(...hemi));
  const moon = new THREE.DirectionalLight(moonC, .95); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03;
  Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); scene.add(moon, moon.target);

    let bolt = 0, next = 12;
    return { moon, update(dt, p, calm, onThunder) {
      moon.position.set(p.x + 16, 34, p.z + 12); moon.target.position.set(p.x, 0, p.z);
      if ((next -= dt) < 0) { next = rnd(16, 34); if (!calm) bolt = 1; onThunder?.(); }
      bolt = Math.max(0, bolt - dt * 2.4); moon.intensity = .95 + (bolt > .75 || (bolt > .3 && bolt < .55) ? 5 * bolt : 0);
    } };
  };
  return { B, H, solids, barrels, solid, footprint, car, parked, block, crates, barrel, beam, sky, rb, concrete, dark, paint, glass, chrome, rubber, tail, wood, band };
}

export function buildWorld(scene, props = {}) {
  const { B, H, solids, barrels, solid, footprint, car, parked, block, crates, barrel, beam, sky, concrete, dark, paint, chrome, rubber } = kit(scene, props), flick = [];

  const road = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), asphalt());
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true; scene.add(road);

  const signs = SIGNS.map(signMat), tarps = ['#7d2c22', '#22516b', '#5a6630'].map(c => std({ color: c, roughness: .8, side: THREE.DoubleSide }));

  // Zebra crossings and lane marks
  for (const s of [-1, 1]) {
    for (let i = -4; i <= 4; i++) { B.box(paint, .55, .012, 3, i * 1.2, .006, s * 19); B.box(paint, 3, .012, .55, s * 19, .006, i * 1.2); }
    for (let k = 0; k < 5; k++) { B.box(paint, .16, .012, 2, 0, .006, s * (25 + k * 4.5)); B.box(paint, 2, .012, .16, s * (25 + k * 4.5), .006, 0); }
  }

  buildHouses(B, { concrete, dark, paint, signs, tarps, PLAZA, STREET });
  const P = PLAZA, S = STREET;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    solids.push({ x0: a > 0 ? P : -60, x1: a > 0 ? 60 : -P, z0: b > 0 ? S : -60, z1: b > 0 ? 60 : -S, h: 12 });
    solids.push({ x0: a > 0 ? S : -60, x1: a > 0 ? 60 : -S, z0: b > 0 ? P : -60, z1: b > 0 ? 60 : -P, h: 12 });
  }

  // Cars
  car(-9, 5, .25, 0x7f1d18, false, '#ffc4b0'); car(11, -8, H + .15, 0x1c1a19, true, '#1d1816'); car(8, 13, -.2, 0xc9c5b8, false, '#ffffff'); car(-12, -13, H - .2, 0x1f4c57, false, '#b8d0ff'); car(2.8, -30, .1, 0x6b6a30, false, '#ffe9a8'); car(-29, 2.8, H, 0x55595e, false, '#c8c8c8');
  if (props.sedan) place(scene, props.sedan, parked);
  if (props.motorbike) { // some parked by the shops, leaning on their stands, some knocked over
    const [w, h, l] = props.motorbike.size, bikes = [];
    for (const [x, z, ry, down, tint] of [[-12, 20.1, Math.PI, 0, '#ffffff'], [-13.1, 20.2, Math.PI + .12, 0, '#a8c8ff'], [-14.3, 20.1, Math.PI - .08, 0, '#c8c8c8'], [20.1, -11.5, -H, 0, '#ffffff'], [20.2, -12.7, -H + .15, 0, '#d8ffc8'], [-5.4, 11, .7, 1, '#ffffff'], [7.4, -14.6, 2.2, -1, '#a8c8ff'], [-14.5, -4.6, 1.2, 1, '#d0d0d0']]) {
      const roll = down ? down * 1.36 : -.1, at = props.motorbike.g.attributes.position, sn = Math.sin(roll), cs = Math.cos(roll); // parked bikes lean on the side stand (+x)
      let low = 0; for (let i = 0; i < at.count; i++) low = Math.min(low, at.getX(i) * sn + at.getY(i) * cs); // lay it exactly on the road
      bikes.push([new THREE.Matrix4().makeRotationY(ry).setPosition(x, -low - .02, z).multiply(new THREE.Matrix4().makeRotationZ(roll)), tint]);
      const q = down ? -Math.sin(roll) * h / 2 : 0; footprint(x + q * Math.cos(ry), z - q * Math.sin(ry), ry, down ? h * .8 : w * .8, l * .9, down ? .5 : .95);
    }
    place(scene, props.motorbike, bikes);
  }

  // Concrete barriers, crates, food cart, barrels
  for (const [x, z, r] of [[-3, -12, H], [0, -12, H], [14, 3, 0], [14, 6, 0], [-4, 14, H], [-16, 0, 0]]) block(x, z, r);
  for (const [x, z, n] of [[17, -17, 2], [-18, 16, 2], [4, 6, 1], [-6, -4, 1]]) crates(x, z, n);
  B.base = new THREE.Matrix4().makeRotationY(-.4).setPosition(-15, 0, 9);
  B.box(chrome, 1.9, .9, .9, 0, .75, 0).box(tarps[0], 2.4, .06, 1.6, 0, 2.25, .1, 0, .12).cyl(chrome, .28, .28, .5, -.5, 1.4, 0).cyl(chrome, .24, .24, .4, .2, 1.35, 0); for (const q of [-.9, .9]) B.box(dark, .05, 1.9, .05, q, 1.3, -.4).box(dark, .05, 1.9, .05, q, 1.3, .4).cyl(rubber, .3, .3, .07, q * 1.1, .3, 0, 0, 0, H);
  const stool = [std({ color: 0xb3261c, roughness: .45 }), std({ color: 0x1d5fa8, roughness: .45 })];
  for (let i = 0; i < 7; i++) { const x = rnd(-2.6, 2.6), z = rnd(1.4, 3), f = Math.random() < .4; B.cyl(stool[i % 2], .15, .2, .36, x, f ? .19 : .18, z, rnd(6), f ? H : 0, 0, 4); }
  B.base = null; solid(-15, 9, 2, 1.4, 1.2);
  for (const [x, z] of [[-6.6, 8.2], [12.6, -4.9], [6, 16], [-9, -10], [18, 11], [-19, -6], [1.5, 1.5], [3.6, 25], [-3.8, -24]]) {
    barrel(x, z);
  }

  // Street lamps, poles and the tangle of cables
  const lampM = std({ color: 0x221a10, emissive: 0xffa040, emissiveIntensity: 9 }), lampPts = [[-19.5, -8], [19.5, 8], [-8, 19.5], [8, -19.5]], tops = [];
  for (const [x, z] of lampPts) {
    B.cyl(concrete, .11, .17, 7.4, x, 3.7, z); solid(x, z, .4, .4, 7);
    const dx = -Math.sign(x) * (Math.abs(x) > 15), dz = -Math.sign(z) * (Math.abs(z) > 15);
    B.box(dark, dx ? 2 : .08, .08, dz ? 2 : .08, x + dx, 6.9, z + dz).box(dark, .4, .12, .4, x + dx * 1.9, 6.85, z + dz * 1.9).box(lampM, .3, .05, .3, x + dx * 1.9, 6.77, z + dz * 1.9);
    B.box(dark, dx ? .1 : 1.5, .1, dx ? 1.5 : .1, x, 6.4, z).cyl(paint, .2, .2, .55, x + .25, 5.5, z + .2);
    const l = new THREE.PointLight(0xff9a45, 75, 22, 1.8); l.position.set(x + dx * 1.9, 6.4, z + dz * 1.9); scene.add(l); flick.push({ l, base: 75, bad: x === 19.5 }); tops.push([x, z]);
    const cone = beam(3, 6.6);
    cone.position.set(x + dx * 1.9, 3.45, z + dz * 1.9); scene.add(cone);
  }
  const wire = std({ color: 0x070708, roughness: .8 });
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (let k = 0; k < 5; k++) {
    const a = tops[i], b = tops[j], o = rnd(-.6, .6), y = rnd(6.2, 6.6);
    B.add(wire, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0] + o, y, a[1]), new THREE.Vector3((a[0] + b[0]) / 2, y - rnd(1.4, 3), (a[1] + b[1]) / 2 + o), new THREE.Vector3(b[0] + o, y, b[1])), 18, .017, 4));
  }
  // Rubbish
  const paper = std({ color: 0x8f8a7c, roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 90; i++) B.add(paper, new THREE.PlaneGeometry(rnd(.1, .35), rnd(.1, .3)), rnd(-21, 21), .014 + i * .0001, rnd(-21, 21), rnd(6), -H);

  B.build(scene);

  const neonR = new THREE.PointLight(0xff3040, 45, 18, 1.8); neonR.position.set(-13, 4, -19.5); const neonC = new THREE.PointLight(0x3fd8d0, 40, 18, 1.8); neonC.position.set(13, 4, 19.5);
  const fire = new THREE.PointLight(0xff6a1c, 60, 16, 1.7); fire.position.set(11, 2, -8);
  scene.add(neonR, neonC, fire); flick.push({ l: neonR, base: 45, bad: true });

  const weather = sky();
  return {
    solids, barrels, moon: weather.moon, firePos: new THREE.Vector3(11, 1, -8), fog: [0x16262b, .034], limit: [-LIMIT, LIMIT, -LIMIT, LIMIT],
    spots: [26, 30, 34, 38, 42].flatMap(d => [-3.5, 0, 3.5].flatMap(l => [[l, d], [l, -d], [d, l], [-d, l]])),
    update(t, dt, p, calm, onThunder) {
      for (const f of flick) f.l.intensity = f.base * (f.bad && !calm && noise(t * 7, 3, f.base) < .33 ? .12 : 1);
      fire.intensity = 50 + noise(t * 9, 1, 1) * 45; weather.update(dt, p, calm, onThunder);
    },
  };
}
