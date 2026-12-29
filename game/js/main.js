import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { rnd, pick, clamp, damp, canvasTex } from './util.js';
import { buildWorld, loadProps } from './world.js';
import { buildPort } from './port.js';
import { Zombie, prepareZombies, warm } from './zombie.js';
import { Boss } from './boss.js';
import { buildGuns } from './guns.js';
import { UPS, mods, tuneGuns, offer } from './upgrades.js';
import { FX } from './fx.js';
import { audio, sfx } from './audio.js';

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('phodem.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('phodem.' + k, JSON.stringify(v)); } catch { /* storage is optional */ } } };
try { await Promise.race([document.fonts.load('800 40px "Be Vietnam Pro"', 'PHỞ ĐÊM'), new Promise(r => setTimeout(r, 1500))]); } catch { /* fallback font is fine */ }

// ---------- renderer
const R = new THREE.WebGLRenderer({ canvas: $('c'), powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.7; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), FOG = 0x16262b; scene.background = new THREE.Color(FOG); scene.fog = new THREE.FogExp2(FOG, .034);
const MAPS = { pho: { build: buildWorld, best: 'best', info: 'Ngã tư đã thất thủ. Zombie kéo ra từ cả bốn con phố.', mid: 'giữa ngã tư' }, cang: { build: buildPort, best: 'best.cang', info: 'Tàu hàng cập bến lúc nửa đêm, không còn ai sống sót. Lối giữa các dãy container rất hẹp, coi chừng bị dồn vào ngõ cụt.', mid: 'giữa bãi' } };
let map = MAPS[store.get('map', 'pho')] ? store.get('map', 'pho') : 'pho', world; const built = {};
const cam = new THREE.PerspectiveCamera(74, 1, .04, 140); cam.rotation.order = 'YXZ'; scene.add(cam);
const loading = Promise.all([prepareZombies(), buildGuns()]); // everything downloads side by side
const props = await loadProps();
function useMap(k) { // each map is built the first time it is chosen, in a group of its own
  if (world) scene.remove(built[map].group); map = k; if (!built[k]) { const group = new THREE.Group(); built[k] = { group, world: MAPS[k].build(group, props) }; } world = built[k].world; scene.add(built[k].group); scene.background.set(world.fog[0]); scene.fog.color.set(world.fog[0]); scene.fog.density = world.fog[1];
  const pm = new THREE.PMREMGenerator(R), f = scene.fog; scene.fog = null; scene.position.y = -2; scene.environment?.dispose(); scene.environment = pm.fromScene(scene, .015, .1, 120).texture; scene.position.y = 0; scene.fog = f; scene.environmentIntensity = .55; pm.dispose();
}
useMap(map);
const [, guns] = await loading;
const fx = new FX(scene);

const torch = new THREE.SpotLight(0xfff0d8, 15, 42, .56, .65, .62); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -.002; torch.shadow.camera.near = .3; torch.position.set(.12, -.08, -.75); torch.target.position.set(0, -.05, -10); cam.add(torch, torch.target);
const flashL = new THREE.PointLight(0xffb060, 0, 15, 1.7); flashL.position.set(.1, .25, -2.2); const gunL = new THREE.PointLight(0xc4d6dc, .8, 1.8, 2); gunL.position.set(-.3, .35, .1); cam.add(flashL, gunL);
const boomL = new THREE.PointLight(0xff7a2a, 0, 26, 1.5); scene.add(boomL);
const rig = new THREE.Group(); cam.add(rig); for (const g of guns) rig.add(g.g);
const flash = new THREE.Mesh(new THREE.PlaneGeometry(.36, .36), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.6, 1.7, .8), map: canvasTex(128, 128, g => { g.translate(64, 64); for (let i = 0; i < 9; i++) { g.rotate(rnd(.5, .9)); const l = rnd(28, 62), gr = g.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -8); g.lineTo(l, 0); g.lineTo(0, 8); g.fill(); } const r = g.createRadialGradient(0, 0, 0, 0, 0, 30); r.addColorStop(0, '#fff'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); }) })); flash.visible = false; rig.add(flash);

const comp = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .65, 1);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, hurt: { value: 0 }, low: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float t,hurt,low;varying vec2 u;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 d=u-.5;float r=dot(d,d);vec2 o=d*r*(.012+.03*hurt);vec3 c=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);
  float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l),low*.55);c*=mix(vec3(.93,1.02,1.06),vec3(1.07,1.,.93),smoothstep(0.,.5,l));
  c*=1.-smoothstep(.16,.7,r)*.7;c=mix(c,vec3(.1,.002,.001),smoothstep(.1,.55,r)*clamp(hurt*.8+low*.4,0.,.8));c+=(h(u+fract(t))-.5)*.0025;gl_FragColor=vec4(max(c,0.),1.);}` });
// A single NaN or infinite pixel would be smeared over half the screen by the bloom blur, so drop those first.
const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tDiffuse;varying vec2 u;
  bool bad(vec3 c){return any(isnan(c))||any(isinf(c));}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb;if(bad(c)){vec2 p=1./vec2(textureSize(tDiffuse,0));vec3 s=vec3(0.);float n=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 q=texture2D(tDiffuse,u+vec2(x,y)*p*2.).rgb;if(!bad(q)){s+=min(q,vec3(14.));n+=1.;}}c=n>0.?s/n:vec3(0.);}
  gl_FragColor=vec4(min(max(c,vec3(0.)),vec3(14.)),1.);}` });
comp.addPass(new RenderPass(scene, cam)); comp.addPass(clean); comp.addPass(bloom); comp.addPass(grade); comp.addPass(new OutputPass());
let quality = 2, scaleK = 1;
function resize() {
  const w = innerWidth || 1, h = innerHeight || 1, pr = Math.min(devicePixelRatio || 1, [.75, 1, 1.5][quality]) * scaleK;
  R.setPixelRatio(pr); R.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); fx.soft.mat.uniforms.h.value = fx.glow.mat.uniforms.h.value = h * pr * .75;
}
function setQuality(q) { quality = q; scaleK = 1; torch.castShadow = q === 2; bloom.enabled = q > 0; world.moon.castShadow = q > 0; resize(); }
addEventListener('resize', resize);

// ---------- difficulty. grace: seconds without new damage after a hit; mob: how many may strike at the same moment; heal: health that comes back by itself, after `wait` seconds
const LEVELS = [{ dmg: .32, hp: .7, speed: .82, count: .7, boss: .6, grace: .9, mob: 2, heal: 100, wait: 3 }, { dmg: .5, hp: .85, speed: .9, count: .8, boss: .8, grace: .6, mob: 2, heal: 100, wait: 4 }, { dmg: 1, hp: 1, speed: 1, count: 1, boss: 1, grace: 0, mob: 99, heal: 50, wait: 7 }];
let LV = LEVELS[store.get('lv', 0)] || LEVELS[0];
// ---------- state
const P = { pos: V(0, 0, 6), vel: V(0, 0, 0), y: 0, vy: 0, yaw: 0, pitch: 0, hp: 100, since: 9, bob: 0 };
let state = 'menu', zs = [], items = [], wave = 0, toSpawn = [], spawnT = 0, rest = 0, score = 0, kills = 0, heads = 0, best = store.get(MAPS[map].best, 0), sens = store.get('sens', 1);
let gi = 0, gun = guns[0], fireT = 0, reloadT = 0, swapT = 0, trigger = false, fresh = false, aiming = false, ads = 0, recoil = 0, kickP = 0, kickY = 0, shake = 0, hurt = 0, sway = [0, 0], heat = 0, stepD = 0, beatT = 0, locked = false, free = false, edge = [0, 0], torchOn = true;
let ups = {}, M = mods(ups), cards = [], owed = false, cardT = 0; // upgrades taken, the numbers they give, the cards on the table
const keys = {}, tmp = V(0, 0, 0), t1 = V(0, 0, 0), t2 = V(0, 0, 0), ray = new THREE.Ray(), box = new THREE.Box3();

// ---------- collision and path finding (a flow field towards the player)
function push(p, r) {
  for (const s of world.solids) {
    if (s.gone || p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue;
    const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d > r) continue;
    if (d > 1e-4) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else { const a = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], m = a.indexOf(Math.min(...a)); if (m === 0) p.x = s.x0 - r; else if (m === 1) p.x = s.x1 + r; else if (m === 2) p.z = s.z0 - r; else p.z = s.z1 + r; }
  }
}
const N = 100, grid = new Uint8Array(N * N), dist = new Int16Array(N * N), queue = new Int32Array(N * N), cell = v => clamp(Math.floor(v + 50), 0, N - 1);
function bakeGrid() { for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const X = x - 49.5, Z = z - 49.5; grid[z * N + x] = world.solids.some(s => !s.gone && X > s.x0 - .45 && X < s.x1 + .45 && Z > s.z0 - .45 && Z < s.z1 + .45) ? 1 : 0; } }
function flow() {
  dist.fill(-1); let a = 0, b = 0; const s = cell(P.pos.z) * N + cell(P.pos.x); dist[s] = 0; queue[b++] = s;
  while (a < b) { const i = queue[a++], x = i % N, z = (i / N) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const j = Z * N + X; if (dist[j] < 0 && !grid[j]) { dist[j] = dist[i] + 1; queue[b++] = j; } } }
}
function steer(p, o) {
  const x = cell(p.x), z = cell(p.z), here = dist[z * N + x]; let bd = here < 0 ? 1e9 : here, bx = 0, bz = 0;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const d = dist[Z * N + X]; if (d < 0) continue; if (dx && dz && (grid[z * N + X] || grid[Z * N + x])) continue; const c = d + (dx && dz ? .4 : 0); if (c < bd) { bd = c; bx = X - 49.5 - p.x; bz = Z - 49.5 - p.z; } }
  if ((!bx && !bz) || (here >= 0 && here < 3)) { bx = P.pos.x - p.x; bz = P.pos.z - p.z; } const l = Math.hypot(bx, bz) || 1; o.x = bx / l; o.z = bz / l;
}
bakeGrid();

// ---------- waves
const seen = (x, z) => { const dx = P.pos.x - x, dz = P.pos.z - z, n = Math.ceil(Math.hypot(dx, dz)); for (let i = 1; i < n; i++) if (grid[cell(z + dz * i / n) * N + cell(x + dx * i / n)]) return false; return true; };
function spawn(type, look) {
  const free = world.spots.filter(([x, z]) => dist[cell(z) * N + cell(x)] > 0), far = free.filter(([x, z]) => { const d = Math.hypot(x - P.pos.x, z - P.pos.z); return d > 21 && d < 46; }), dark = world.hide ? far.filter(e => !seen(...e)) : far, [x, z] = pick([dark, far, free, world.spots].find(l => l.length)); // out of sight where there is cover
  const q = new Zombie(type, x + rnd(-1, 1), z + rnd(-1, 1), type === 'boss' ? .6 + wave * .08 : 1 + Math.max(0, wave - 1) * .07, look); q.speed *= type === 'boss' ? 1 : LV.speed; q.hp *= type === 'boss' ? LV.boss : LV.hp; q.root.rotation.y = Math.atan2(P.pos.x - x, P.pos.z - z); scene.add(q.root); zs.push(q); if (type === 'boss') boss.begin(q);
}
const boss = new Boss({ P, scene, fx, sfx, spawn, drop, explode, harm, say, get barrels() { return world.barrels; }, pan: z => pan(z), shake: v => { shake = Math.max(shake, v); }, free: (x, z) => !grid[cell(z) * N + cell(x)] });
function nextWave() {
  wave++; rest = 0; const led = wave % 5 === 0, n = Math.round((led ? 6 + wave : 5 + wave * 4) * LV.count); toSpawn = Array.from({ length: n }, () => wave > 1 && Math.random() < Math.min(.45, .1 + wave * .05) ? 'runner' : 'walker'); if (led) toSpawn.unshift('boss'); else for (let i = 0; i < Math.floor(wave / 3); i++) toSpawn.splice(rnd(n / 2, n) | 0, 0, 'brute');
  spawnT = 0; say('Đợt ' + wave, led ? 'Kẻ cầm đầu đã tới. Bắn vào lõi đỏ trên ngực, nhảy qua sóng chấn động.' : wave === 1 ? 'Nhắm vào đầu để hạ nhanh hơn. Bắn thùng đỏ để gây nổ.' : wave === 2 ? 'Có những con biết chạy.' : wave % 3 === 0 ? 'Có thứ gì đó to lớn đang tới.' : 'Chúng đông hơn rồi.'); sfx.wave(); hud();
}
function drop(kind, x, z) {
  const g = new THREE.Group(), med = kind === 'med', c = new THREE.Mesh(new THREE.BoxGeometry(.42, .26, .3), new THREE.MeshStandardMaterial({ color: med ? 0xd8d4c8 : 0x4a5230, roughness: .6 })), e = new THREE.MeshBasicMaterial({ color: med ? new THREE.Color(3, .15, .1) : new THREE.Color(2.4, 1.4, .3) });
  c.castShadow = true; g.add(c); for (const [w, h] of med ? [[.2, .06], [.06, .2]] : [[.3, .05]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .27, h), e); m.scale.y = 1.02; g.add(m); }
  const p = V(x, .3, z); push(p, .4); g.position.copy(p); scene.add(g); items.push({ g, kind, life: 40 });
}
function barrelsBack() { for (const b of world.barrels) { b.dead = b.solid.gone = false; b.fuse = 0; b.hp = 60; b.g.visible = true; } bakeGrid(); }
function reset() {
  ups = {}; tune(); owed = false; closeCards(); boss.clear(); for (const z of zs) scene.remove(z.root); for (const i of items) scene.remove(i.g); zs = []; items = []; barrelsBack();
  Object.assign(P, { hp: 100, yaw: 0, pitch: 0, since: 9, y: 0, vy: 0 }); P.pos.set(0, 0, 8); P.vel.set(0, 0, 0); for (const g of guns) { g.ammo = g.mag; g.left = g.reserve; } wave = score = kills = heads = 0; toSpawn = []; rest = 1.2; reloadT = hurt = shake = ads = 0; swap(0, true); flow(); hud();
}

// ---------- upgrades between waves
function tune() { M = mods(ups); tuneGuns(guns, ups); }
function openCards() {
  owed = false; cards = offer(ups, wave % 5 === 0); state = 'pick'; trigger = aiming = false; cardT = performance.now(); msgT = 0; $('msg').style.opacity = 0; body.classList.add('pick'); $('pick').hidden = false; $('pickh').textContent = wave % 5 === 0 ? 'Phần thưởng hạ trùm' : 'Chọn một nâng cấp';
  $('cards').replaceChildren(...cards.map((k, i) => { const u = UPS[k], n = ups[k] || 0, e = document.createElement('button'), add = (tag, text, c) => { const x = document.createElement(tag); x.textContent = text; if (c) x.className = c; e.append(x); }; e.type = 'button'; e.className = u.tone; add('b', u.name); add('span', u.text(n)); add('small', u.max < 9 ? (n ? `Đang có ${n} trên ${u.max} cấp` : `Mới, tối đa ${u.max} cấp`) : 'Có thể chọn nhiều lần'); add('kbd', i + 1); e.onclick = () => choose(i); return e; }));
  sfx.draw(); document.exitPointerLock?.();
}
function closeCards() { $('pick').hidden = true; body.classList.remove('pick'); cards = []; }
function choose(i, now) {
  const k = cards[i]; if (state !== 'pick' || !k || (!now && performance.now() - cardT < 350)) return; // a key pressed in the heat of the fight must not pick a card
  take(k); closeCards(); state = 'play'; sfx.pickup('ammo'); feed(UPS[k].name, true); lock(); hud();
}
function take(k) {
  const mag = guns.map(g => g.mag); if (k !== 'supply') { ups[k] = (ups[k] || 0) + 1; tune(); }
  if (k === 'hp' || k === 'supply') P.hp = M.max; if (k === 'mag') guns.forEach((g, i) => { g.ammo += g.mag - mag[i]; }); if (k === 'barrel') barrelsBack(); if (k === 'supply') for (const g of guns) { g.ammo = g.mag; g.left = g.cap; }
}
const owned = () => { const L = Object.keys(ups).filter(k => ups[k]).map(k => UPS[k].name + (ups[k] > 1 ? ' x' + ups[k] : '')); return L.length ? ` Nâng cấp: ${L.join(', ')}.` : ''; };

// ---------- HUD
let msgT = 0;
function say(a, b = '') { $('msg').children[0].textContent = a; $('msg').children[1].textContent = b; $('msg').style.opacity = 1; msgT = 3.4; }
function hud() {
  $('w').textContent = Math.max(1, wave); $('n').textContent = toSpawn.length + zs.filter(z => z.alive).length; $('s').textContent = score.toLocaleString('vi-VN'); $('h').textContent = Math.ceil(P.hp); $('bar').firstChild.style.width = P.hp / M.max * 100 + '%'; body.classList.toggle('low', P.hp < M.max * .35);
  $('a').textContent = gun.ammo; $('r').textContent = '/ ' + (gun.left === Infinity ? '∞' : gun.left); $('slots').replaceChildren(...guns.map((g, i) => { const e = document.createElement('div'); e.textContent = `${i + 1}  ${g.name}`; if (g === gun) e.className = 'on'; return e; })); tip();
}
function tip() { $('tip').textContent = reloadT > 0 ? 'Đang thay đạn' : gun.ammo === 0 ? (gun.left ? 'Nhấn R để thay đạn' : 'Hết đạn, đổi sang súng khác') : ''; }
function feed(text, h) { const e = document.createElement('div'); e.textContent = text; if (h) e.className = 'h'; $('feed').prepend(e); if ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => e.remove(), 1100); }
let markT = 0; function mark(c) { $('mark').style.setProperty('--c', c); markT = .16; }

// ---------- shooting
function swap(i, now) { i = (i + 3) % 3; if (gi === i && !now) return; reloadT = 0; gi = i; swapT = now ? 0 : .36; if (now) show(); else sfx.draw(); }
function show() { gun = guns[gi]; for (const g of guns) g.g.visible = g === gun; gun.magMesh.position.set(0, 0, 0); hud(); }
function reload() { if (reloadT > 0 || swapT > 0 || gun.ammo === gun.mag || !gun.left) return; reloadT = gun.reload; sfx.reload(gun.id, gun.reload); tip(); }
function trace(o, d, skip) { // nearest hit among zombies, solids and the ground
  ray.origin.copy(o); ray.direction.copy(d); let best = 70, hit = null; const p = V(0, 0, 0);
  if (d.y < -1e-3) { const t = -o.y / d.y; if (t < best) { best = t; hit = { ground: true }; } }
  for (const s of world.solids) { if (s.gone) continue; box.min.set(s.x0, 0, s.z0); box.max.set(s.x1, s.h, s.z1); if (box.containsPoint(o)) continue; if (ray.intersectBox(box, p)) { const t = p.distanceTo(o); if (t < best) { best = t; hit = { solid: s }; } } }
  for (const z of zs) { if (!z.alive || skip?.has(z)) continue; const k = z.scale; z.headPos(t1); let t = t1.clone().sub(o).dot(d);
    if (z.type === 'boss') { z.corePos(t2); const u = t2.clone().sub(o), c = u.dot(d), f = z.root.rotation.y; if (c > 0 && c < best && d.x * Math.sin(f) + d.z * Math.cos(f) < -.25 && ray.distanceSqToPoint(t2) < (.13 * k) ** 2) { best = c - .2; hit = { z, core: true }; continue; } } // only from the front
    if (t > 0 && t < best && ray.distanceSqToPoint(t1) < (.155 * k) ** 2) { best = t - .1; hit = { z, head: true }; continue; }
    t1.set(z.pos.x, .25 * k, z.pos.z); z.b.torso.getWorldPosition(t2); t2.y += .32 * k; if (ray.distanceSqToSegment(t1, t2, p, tmp) < ((z.T.girth || .25) * k) ** 2) { t = p.sub(o).dot(d); if (t > 0 && t < best) { best = t - .15; hit = { z }; } } }
  return hit && { ...hit, t: best, p: o.clone().addScaledVector(d, best) };
}
function shoot() {
  if (swapT > 0 || fireT > 0) return; if (reloadT > 0) { if (gun.id === 'shotgun' && gun.ammo) { reloadT = 0; sfx.stopReload(); } else return; }
  if (!gun.ammo) { fireT = .25; sfx.empty(); reload(); return; }
  gun.ammo--; fireT = gun.rate; sfx.shot(gun.id); cam.updateMatrixWorld(true); const o = cam.getWorldPosition(V(0, 0, 0)), q = cam.getWorldQuaternion(new THREE.Quaternion()), f = V(0, 0, -1).applyQuaternion(q), rt = V(1, 0, 0).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q), mz = gun.g.localToWorld(V(...gun.muzzle));
  const sp = (gun.aim + (gun.spread - gun.aim) * (1 - ads)) * (1 + heat * 1.4 + (Math.hypot(P.vel.x, P.vel.z) > 5 ? .7 : 0)), hits = new Map(); let sound = 0;
  for (let i = 0; i < gun.pellets; i++) {
    const a = rnd(6.283), r = Math.sqrt(Math.random()) * sp, d = f.clone().addScaledVector(rt, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize(), through = new Set(); let end;
    for (let n = 0; n <= M.pierce; n++) { // a piercing round goes on through zombies, a little weaker each time
      const h = trace(o, d, through); end = h ? h.p : o.clone().addScaledVector(d, 60); if (!h) break;
      if (h.z) { const e = hits.get(h.z) || { dmg: 0, head: false }; e.dmg += gun.dmg * .75 ** n * (h.z.type === 'boss' ? (h.core ? 2.4 : h.head ? 1.5 : 1) * (h.z.stunned ? 1.5 : 1) : h.head ? 3 : 1) * (h.head || h.core ? M.head : 1) * (gun.id === 'shotgun' ? clamp(1.25 - h.t / 26, .25, 1) : 1); e.head ||= !!(h.head || h.core); hits.set(h.z, e); fx.blood(h.p, d.x, d.y, d.z, gun.pellets > 1 ? 6 : 12); through.add(h.z); continue; }
      if (h.solid?.barrel) { fx.sparks(h.p, 5); hitBarrel(h.solid.barrel, gun.dmg); } else { fx.sparks(h.p, gun.pellets > 1 ? 4 : 8); if (!sound++) sfx.stone(pan({ pos: h.p })); } break;
    }
    if (i < 4) fx.tracer(mz, end);
  }
  for (const [z, e] of hits) damage(z, e.dmg, f.x, f.z, e.head);
  recoil = Math.min(1.5, recoil + 1); heat = Math.min(1, heat + .13); kickP += gun.kick * (1 - ads * .35); kickY += rnd(-.4, .4) * gun.kick; shake = Math.max(shake, gun.id === 'shotgun' ? .35 : .1);
  flash.visible = true; flash.life = .045; flash.rotation.z = rnd(6); flash.scale.setScalar((gun.id === 'shotgun' ? 1.5 : 1) * rnd(.7, 1.15) * (1 - ads * .45)); flashL.intensity = 26; fx.smoke(mz); if (gun.id !== 'shotgun') fx.casing(gun.g.localToWorld(V(.03, .045, 0)), rt.x, rt.z); else { fx.casing(gun.g.localToWorld(V(.03, .03, 0)), rt.x, rt.z); sfx.pump(); }
  hud(); if (!gun.ammo) setTimeout(() => state === 'play' && !gun.ammo && reload(), 260);
}
function damage(z, d, dx, dz, head) {
  if (!z.alive) return; z.hp -= d; z.flinch = z.type === 'brute' ? .25 : 1; if (z.type === 'boss') boss.hud(); if (z.type !== 'brute' && z.type !== 'boss') z.stun = Math.max(z.stun, head ? .3 : .13); sfx.hit(head); mark(head ? '#ffab4a' : '#fff');
  if (M.cold && z.type !== 'boss') { if (!(z.slow > 0)) for (let i = 0; i < 5; i++) fx.soft.add(z.pos.x + rnd(-.3, .3), rnd(.5, 1.6) * z.scale, z.pos.z + rnd(-.3, .3), rnd(-.3, .3), rnd(.1, .5), rnd(-.3, .3), .8, .15, .6, .45, .62, .75, .3, 0, 1); z.slow = 2; }
  if (z.hp > 0) return;
  const big = z.type === 'boss'; if (big) { boss.clear(); boss.light.intensity = 90; head = false; sfx.slam(.5); shake = 1; say('Đã hạ kẻ cầm đầu', `+${z.T.score.toLocaleString('vi-VN')} điểm. Vẫn chưa yên đâu.`); }
  z.die(dx, dz, head && z.type !== 'brute'); kills++; sfx.voice('die', z.type, head ? .2 : .5 * clamp(1.1 - Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z) / 34, .15, 1), pan(z)); if (M.leech && state === 'play') P.hp = Math.min(M.max, P.hp + M.leech); if (head && M.burst) burst(z); if (head) { heads++; fx.blood(z.headPos(V(0, 0, 0)), dx, .8, dz, 30, 1.4); } const pts = z.T.score * (head ? 2 : 1); score += pts; mark('#ff4a30'); feed(`+${pts}${head ? '  Trúng đầu' : ''}`, head); setTimeout(() => fx.decal(z.pos.x + dx * .9, z.pos.z + dz * .9, rnd(1.4, 2.3) * z.scale), 500);
  const r = Math.random(); if (z.type === 'brute' || big) { if (big) { drop('ammo', z.pos.x - 1, z.pos.z + .5); drop('med', z.pos.x, z.pos.z - 1); } drop('ammo', z.pos.x, z.pos.z); drop('med', z.pos.x + 1, z.pos.z); } else if (r < .13 * M.loot) drop('ammo', z.pos.x, z.pos.z); else if (r < .19 * M.loot) drop('med', z.pos.x, z.pos.z); hud();
}
function burst(from) { // a burst skull hurts the others around it, but sets off no further bursts
  const c = from.headPos(V(0, 0, 0)), R0 = 2.8; fx.sparks(c, 26); for (let i = 0; i < 8; i++) fx.glow.add(c.x, c.y, c.z, rnd(-3, 3), rnd(-1, 3), rnd(-3, 3), rnd(.15, .35), rnd(.3, .8), .1, 3, 1, .25, .6, 0, 3); sfx.slam(.3, pan(from));
  for (const z of zs) { const dx = z.pos.x - from.pos.x, dz = z.pos.z - from.pos.z, l = Math.hypot(dx, dz); if (z !== from && z.alive && l < R0 * (z.type === 'boss' ? 1.4 : 1)) damage(z, 75 * M.burst, dx / (l || 1), dz / (l || 1), false); }
}
function hitBarrel(b, d) { if (b.dead) return; b.hp -= d; if (b.hp <= 0) explode(b); }
function explode(b) {
  b.dead = b.solid.gone = true; b.g.visible = false; bakeGrid(); const p = V(b.x, .5, b.z), dP = Math.hypot(P.pos.x - b.x, P.pos.z - b.z); fx.boom(p); boomL.position.copy(p).setY(2); boomL.intensity = 900; sfx.boom(clamp(1.3 - dP / 40, .3, 1), dP > 2 ? pan({ pos: p }) : 0); shake = Math.max(shake, clamp(1.5 - dP / 16, 0, 1.2)); fx.decal(b.x, b.z, 3);
  for (const z of zs) { const dx = z.pos.x - b.x, dz = z.pos.z - b.z, l = Math.hypot(dx, dz); if (z.alive && l < 6) damage(z, 420 * M.barrel * (1 - l / 7), dx / (l || 1), dz / (l || 1), false); } if (dP < 5) harm(55 * (1 - dP / 5.5), b.x, b.z);
  for (const o of world.barrels) if (!o.dead && Math.hypot(o.x - b.x, o.z - b.z) < 5) o.fuse = .2;
}
function harm(d, x, z) {
  if (state !== 'play' || P.since < LV.grace || P.since < 0) return; d *= LV.dmg; P.hp = Math.max(0, P.hp - d); P.since = 0; hurt = Math.min(1, hurt + .3 + d / 60); shake = Math.max(shake, .5); sfx.hurt(); const a = Math.atan2(x - P.pos.x, z - P.pos.z) - P.yaw; $('dir').style.transform = `rotate(${(Math.PI - a)}rad)`; $('dir').life = 1; if (P.hp <= 0 && ups.save) { ups.save--; P.hp = M.max / 2; P.since = -2.5; for (const z of zs) if (z.alive && z.type !== 'boss' && Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z) < 6) { z.stun = 2; z.atk = 0; } say('Đứng dậy!', 'Mạng thứ hai đã dùng.'); sfx.slam(.6); } hud(); if (P.hp <= 0) over();
}
function over() {
  state = 'over'; trigger = false; sfx.over(); const rec = score > best; if (rec) { best = score; store.set(MAPS[map].best, best); } setTimeout(() => { if (state !== 'over') return; document.exitPointerLock?.(); body.classList.remove('play'); $('title').textContent = 'Bạn đã gục ngã'; $('info').textContent = `Trụ được tới đợt ${wave}, hạ ${kills} zombie, ${heads} con trúng đầu. Điểm ${score.toLocaleString('vi-VN')}. ${rec ? 'Kỷ lục mới!' : 'Kỷ lục ' + best.toLocaleString('vi-VN') + '.'}${owned()}`; $('go').textContent = 'Chơi lại'; $('maps').hidden = false; $('go').focus(); }, 1900);
}

// ---------- input
async function lock(retry = true) { try { const p = R.domElement.requestPointerLock?.(); if (p) await p; } catch { if (retry) setTimeout(() => state === 'play' && !locked && lock(false), 1300); else free = true; } }
document.addEventListener('pointerlockerror', () => { if (!locked) free = true; });
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === R.domElement; if (locked && state !== 'play') return document.exitPointerLock(); if (locked) { free = false; edge = [0, 0]; } if (was && !locked && state === 'play') pause(); });
function pause() { if (state !== 'play') return; state = 'pause'; $('maps').hidden = true; trigger = aiming = false; for (const k in keys) keys[k] = false; body.classList.remove('play'); $('title').textContent = 'Tạm dừng'; $('info').textContent = `Đợt ${wave}, ${score.toLocaleString('vi-VN')} điểm.${owned()}`; $('go').textContent = 'Chơi tiếp'; audio.pause(true); document.exitPointerLock?.(); }
function begin() { if (choosing) return; audio.start(); audio.volume(+$('vol').value); if (state !== 'pause') reset(); state = 'play'; body.classList.add('play'); $('go').blur(); audio.pause(false); lock(); hud(); }
$('go').onclick = begin;
addEventListener('keydown', e => { if (state === 'pick') { if (e.repeat) return; if (/^(Digit|Numpad)[123]$/.test(e.code)) choose(+e.code.slice(-1) - 1); else keys[e.code] = true; return; } if (state !== 'play') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'KeyR') reload(); else if (/^Digit[123]$/.test(e.code)) swap(+e.code[5] - 1); else if (e.code === 'KeyF') { torchOn = !torchOn; sfx.torch(); } else if (e.code === 'KeyP' || e.code === 'Escape') pause(); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { if (state === 'play') pause(); else if (state === 'pick') for (const k in keys) keys[k] = false; });
addEventListener('mousemove', e => { if (state !== 'play') return; const k = .0021 * sens * (1 - ads * .4), mx = clamp(e.movementX, -250, 250), my = clamp(e.movementY, -250, 250); P.yaw -= mx * k; P.pitch = clamp(P.pitch - my * k, -1.45, 1.45); sway[0] = clamp(sway[0] + mx * .0006, -.05, .05); sway[1] = clamp(sway[1] + my * .0006, -.05, .05); if (!locked) { const x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1, f = v => Math.sign(v) * Math.max(0, Math.abs(v) - .7) / .3; edge = [f(x), f(y)]; } });
addEventListener('mousedown', e => { if (state !== 'play') return; if (!locked && !free) lock(); if (e.button === 0) { trigger = fresh = true; } if (e.button === 2) aiming = true; });
addEventListener('mouseup', e => { if (e.button === 0) trigger = false; if (e.button === 2) aiming = false; });
addEventListener('contextmenu', e => { if (e.target === R.domElement || state === 'play') e.preventDefault(); });
let wheelT = 0; addEventListener('wheel', e => { if (state === 'play' && performance.now() - wheelT > 180) { wheelT = performance.now(); swap(gi + Math.sign(e.deltaY)); } }, { passive: true });
$('sens').value = sens; $('vol').value = store.get('vol', .8); $('q').value = store.get('q', 2);
$('sens').oninput = e => { sens = +e.target.value; store.set('sens', sens); }; $('vol').oninput = e => { audio.volume(+e.target.value); store.set('vol', +e.target.value); }; $('lv').value = LEVELS.indexOf(LV); $('lv').onchange = e => { LV = LEVELS[+e.target.value]; store.set('lv', +e.target.value); }; $('q').onchange = e => { setQuality(+e.target.value); store.set('q', +e.target.value); };
if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) $('touch').hidden = false;

// ---------- update
let time = 0, flowT = 0;
const dirO = { x: 0, z: 0 };
function player(dt) {
  const fx_ = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), fz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), l = Math.hypot(fx_, fz) || 1, run = (keys.ShiftLeft || keys.ShiftRight) && fz < 0 && !aiming && reloadT <= 0, v = (run ? 6.6 : aiming ? 2.4 : 4.3) * M.speed, s = Math.sin(P.yaw), c = Math.cos(P.yaw);
  P.vel.x = damp(P.vel.x, (fx_ * c + fz * s) / l * v, 11, dt); P.vel.z = damp(P.vel.z, (fz * c - fx_ * s) / l * v, 11, dt); { const L = world.limit; P.pos.x = clamp(P.pos.x + P.vel.x * dt, L[0], L[1]); P.pos.z = clamp(P.pos.z + P.vel.z * dt, L[2], L[3]); } push(P.pos, .4);
  if (keys.Space && P.y === 0) P.vy = 4.6; P.vy -= 13 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (!P.y) P.vy = Math.max(0, P.vy);
  const sp = Math.hypot(P.vel.x, P.vel.z); if (!P.y) { P.bob += sp * dt * 1.75; stepD += sp * dt; if (stepD > (run ? 2.5 : 1.9)) { stepD = 0; sfx.step(run); } }
  if (free || !locked) { P.yaw -= edge[0] * 2.6 * dt * sens; P.pitch = clamp(P.pitch - edge[1] * 1.6 * dt * sens, -1.45, 1.45); }
  P.since += dt; { const top = LV.heal / 100 * M.max; if (P.since > LV.wait * M.wait && P.hp < top) { P.hp = Math.min(top, P.hp + 8 * M.heal * dt); hud(); } }
  fireT -= dt; heat = Math.max(0, heat - dt * 1.1); if (trigger && (gun.auto || fresh)) { shoot(); if (fireT > 0) fresh = false; }
  if (swapT > 0) { const a = swapT; swapT -= dt; if (a > .18 && swapT <= .18) show(); }
  if (reloadT > 0) { reloadT -= dt; if (reloadT <= 0) { const n = Math.min(gun.mag - gun.ammo, gun.left); gun.ammo += n; gun.left -= n; hud(); } }
  for (let i = items.length; i--;) { const it = items[i]; it.life -= dt; it.g.rotation.y += dt * 1.4; it.g.position.y = .32 + Math.sin(time * 2.4 + i) * .06; const near = Math.hypot(it.g.position.x - P.pos.x, it.g.position.z - P.pos.z) < 1.25, use = it.kind !== 'med' || P.hp < M.max; if (near && use) { if (it.kind === 'med') { P.hp = Math.min(M.max, P.hp + 35); feed('+35 máu', true); } else { const a = Math.round(45 * M.ammo), b = Math.round(8 * M.ammo); guns[0].left = Math.min(guns[0].cap, guns[0].left + a); guns[1].left = Math.min(guns[1].cap, guns[1].left + b); feed(`+${a} đạn trường, +${b} đạn shotgun`, true); } sfx.pickup(it.kind); it.life = 0; hud(); } if (it.life <= 0) { scene.remove(it.g); items.splice(i, 1); } }
  return run && sp > 5;
}
function horde(dt) {
  if ((flowT -= dt) < 0) { flowT = .28; flow(); } const live = zs.filter(z => z.alive); let busy = live.filter(z => z.atk > 0).length;
  for (const z of live) {
    const dx = P.pos.x - z.pos.x, dz = P.pos.z - z.pos.z, d = Math.hypot(dx, dz); z.stun -= dt; z.cool -= dt; let want = z.speed; const B = z.type === 'boss' && state === 'play' ? boss.step(z, d, dt) : null; if (!z.alive) continue; if (B) want = B.want;
    if (B) { /* it has its own attacks */ } else if (z.atk > 0) { const a = z.atk; z.atk -= dt; want = z.type === 'runner' ? 1.5 : .3; if (a > .34 && z.atk <= .34) { if (d < z.T.reach + .35 && P.y < 1) harm(z.T.dmg, z.pos.x, z.pos.z); z.cool = .55; } }
    else if (d < z.T.reach && z.cool <= 0 && z.stun <= 0 && state === 'play' && busy < LV.mob) { busy++; z.atk = .75; sfx.voice('atk', z.type, .6, pan(z)); }
    if (z.stun > 0) want *= .1; if (z.slow > 0) { z.slow -= dt; want *= .55; } if (d < z.T.reach * .7 && !B?.hard) want = 0; steer(z.pos, dirO); if (B?.dir) Object.assign(dirO, B.dir); let ax = dirO.x * want, az = dirO.z * want;
    for (const o of live) { if (o === z || B?.hard) continue; const ex = z.pos.x - o.pos.x, ez = z.pos.z - o.pos.z, r = .42 * (z.scale + o.scale), q = ex * ex + ez * ez; if (q < r * r && q > 1e-5) { const l = Math.sqrt(q), k = (r - l) * 5 / l; ax += ex * k; az += ez * k; } }
    const X0 = z.pos.x, Z0 = z.pos.z; z.vx = damp(z.vx, ax, B?.hard ? 30 : 7, dt); z.vz = damp(z.vz, az, B?.hard ? 30 : 7, dt); z.pos.x += z.vx * dt; z.pos.z += z.vz * dt; push(z.pos, .33 * z.scale); const gap = .6 + .38 * z.scale; if (d < gap) { z.pos.x -= dx / (d || 1) * (gap - d); z.pos.z -= dz / (d || 1) * (gap - d); push(z.pos, .33 * z.scale); }
    if (B) { z.pos.x = clamp(z.pos.x, -44, 44); z.pos.z = clamp(z.pos.z, -44, 44); boss.after(z, Math.hypot(z.pos.x - X0, z.pos.z - Z0), dt); if (z.stomp) { sfx.stomp(clamp(1 - d / 26, .1, .8), pan(z)); if (d < 14) shake = Math.max(shake, .22 * (1 - d / 14)); } }
    z.move = Math.hypot(z.vx, z.vz); const ta = B?.face !== undefined ? B.face : d < 3 ? Math.atan2(dx, dz) : Math.atan2(dirO.x, dirO.z); z.root.rotation.y += Math.atan2(Math.sin(ta - z.root.rotation.y), Math.cos(ta - z.root.rotation.y)) * (1 - Math.exp(-6 * dt));
    if ((z.voice -= dt) < 0) { z.voice = rnd(3, 9); sfx.voice('idle', z.type, clamp(.62 - d / 46, 0, .5), pan(z)); }
  }
  for (let i = zs.length; i--;) { const z = zs[i]; if (!z.alive && z.dead < .5) { z.pos.x += z.vx * dt; z.pos.z += z.vz * dt; push(z.pos, .3); } if (!z.animate(dt, time)) { scene.remove(z.root); z.mesh.skeleton.dispose(); zs.splice(i, 1); } }
  boss.update(dt, state === 'play');
  for (const b of world.barrels) if (b.fuse > 0 && (b.fuse -= dt) <= 0) explode(b);
  if (state !== 'play') return;
  if (toSpawn.length) { if ((spawnT -= dt) < 0 && live.length < Math.min(9 + wave * 2, 24)) { spawnT = Math.max(.35, 1.5 - wave * .12); spawn(toSpawn.shift()); } }
  else if (!live.length) { if (rest <= 0) { rest = wave ? 7 : 1.2; if (wave) { owed = true; score += wave * 100; sfx.clear(); say('Đã dọn sạch', `+${wave * 100} điểm. Đạn và túi cứu thương ở ${MAPS[map].mid}.`); drop('ammo', -1.5, 4); drop('ammo', -.5, 4); drop('med', .5, 4); hud(); } } else { rest -= dt; if (owed && rest < 5.4) openCards(); else if (rest <= 0) nextWave(); } }
}
const pan = z => { const dx = z.pos.x - P.pos.x, dz = z.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; return [(dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / d, -(dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / d, d]; }; // [to the right, ahead, metres]
let sprint = 0, drumT = 0;
function view(dt, running) {
  const sp = Math.hypot(P.vel.x, P.vel.z), k = Math.min(1, sp / 4) * (P.y ? 0 : 1) * (1 - ads * .8); ads = damp(ads, aiming && reloadT <= 0 && swapT <= 0 ? 1 : 0, 13, dt); sprint = damp(sprint, running ? 1 : 0, 9, dt); recoil = damp(recoil, 0, 13, dt); shake = Math.max(0, shake - dt * 2.2); hurt = Math.max(0, hurt - dt * 1.3);
  P.pitch = clamp(P.pitch + kickP * 9 * dt, -1.45, 1.45); P.yaw += kickY * 9 * dt; kickP = damp(kickP, 0, 9, dt); kickY = damp(kickY, 0, 9, dt); const sh = calm ? 0 : shake * .022, dead = state === 'over';
  if (dead) P.fall = Math.min(1, (P.fall || 0) + dt * 1.5); else P.fall = 0; const fe = P.fall * P.fall;
  cam.position.set(P.pos.x + Math.cos(P.yaw) * Math.cos(P.bob) * .025 * k, 1.66 + P.y + Math.abs(Math.sin(P.bob)) * .05 * k - .03 * k - fe * 1.35, P.pos.z - Math.sin(P.yaw) * Math.cos(P.bob) * .025 * k); cam.rotation.set(P.pitch * (1 - fe) + rnd(-sh, sh), P.yaw + rnd(-sh, sh), Math.cos(P.bob) * .003 * k + rnd(-sh, sh) + fe * 1.2);
  const fov = 74 + (gun.fov - 74) * ads + sprint * 5; if (Math.abs(fov - cam.fov) > .02) { cam.fov = fov; cam.updateProjectionMatrix(); }
  sway[0] = damp(sway[0], 0, 8, dt); sway[1] = damp(sway[1], 0, 8, dt); const g = gun, a = g.pos, b = g.ads, bx = Math.cos(P.bob) * .011 * k * (1 + sprint), by = Math.abs(Math.sin(P.bob)) * .012 * k * (1 + sprint); let rl = 0; if (reloadT > 0) { const q = 1 - reloadT / g.reload; rl = Math.min(1, q * 6, (1 - q) * 5); g.magMesh.position.y = -.35 * clamp(Math.sin(clamp((q - .12) / .5, 0, 1) * Math.PI) * 1.6, 0, 1); } else g.magMesh.position.y = 0;
  const sw = swapT > 0 ? 1 - Math.abs(swapT - .18) / .18 : 0, kk = g.id === 'shotgun' ? 2.1 : 1;
  rig.position.set(a[0] + (b[0] - a[0]) * ads + bx - sway[0] * (1 - ads * .7) - sprint * .05, a[1] + (b[1] - a[1]) * ads - by + sway[1] * (1 - ads * .7) + Math.sin(time * 1.6) * .002 - sw * .32 - rl * .05 - sprint * .05 - fe * .5, a[2] + (b[2] - a[2]) * ads + recoil * .034 * kk); rig.rotation.set(recoil * .035 * kk * (1 - ads * .6) - sw * .7 + rl * .28 - sprint * .22, sway[0] * .8 + sprint * .55 + rl * .25, -rl * .5 + sway[0] * .6);
  g.slide.position.z = g.id === 'shotgun' ? Math.max(0, Math.sin(clamp((g.rate - fireT - .22) / .4, 0, 1) * Math.PI)) * (g.pump ?? .11) * (fireT > 0 ? 1 : 0) : fireT > g.rate - .06 ? .035 : (!g.ammo && g.id === 'pistol' ? .035 : 0); if (guns[0].dot) guns[0].dot.visible = ads > .6;
  if (flash.visible) { flash.position.set(...g.muzzle); flash.position.z -= .05; if ((flash.life -= dt) <= 0) flash.visible = false; } flashL.intensity = damp(flashL.intensity, 0, 40, dt); boomL.intensity = damp(boomL.intensity, 0, 6, dt); torch.intensity = torchOn ? 15 : 0;
  $('x').style.setProperty('--g', 5 + heat * 13 + sp * 1.3 + (gun.id === 'shotgun' ? 9 : 0) + 'px'); $('x').style.opacity = ads > .5 || sprint > .5 ? 0 : 1; markT -= dt; $('mark').style.opacity = clamp(markT / .1, 0, 1); const D = $('dir'); D.life = Math.max(0, (D.life || 0) - dt * 1.2); D.style.opacity = D.life; if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0;
  audio.scene(pan({ pos: world.firePos }), state === 'play' && !!boss.z?.seen, boss.z?.phase > 1); if (!audio.hasMusic && state === 'play' && boss.z?.seen && (drumT -= dt) < 0) { drumT = boss.z.phase > 1 ? .42 : .62; sfx.drum(); }
  if (state === 'play' && P.hp < M.max * .35 && (beatT -= dt) < 0) { beatT = .95; sfx.beat(); }
}
let slow = 0, menuT = 0, hornT = 9;
function tick(raw) {
  const dt = Math.min(.05, raw);
  if (state !== 'pause' && state !== 'pick') {
    time += dt;
    if (state === 'menu') { menuT += dt; const a = calm ? .5 : .5 + Math.sin(menuT * .12) * .25; P.pos.set(0, 0, 0); cam.position.set(Math.sin(a) * 5 - 1.5, 1.5, 9); cam.rotation.set(.04, a * .55, 0); horde(dt); } else { const run = state === 'play' ? player(dt) : false; horde(dt); view(dt, run); }
    world.update(time, dt, cam.position, calm, state === 'play' ? sfx.thunder : null); if (world.horn && state === 'play' && (hornT -= dt) < 0) { hornT = rnd(35, 70); sfx.horn(); } fx.fire(world.firePos, dt); fx.update(dt, cam.position);
  }
  grade.uniforms.t.value = calm ? 0 : time; grade.uniforms.hurt.value = hurt; grade.uniforms.low.value = state === 'menu' ? 0 : clamp(1 - P.hp / (M.max * .35), 0, 1); if (!window.__noRender) comp.render(dt); else scene.updateMatrixWorld();
}
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); if (window.__manual) return; const raw = (now - last) / 1000; last = now; tick(raw);
  if (state === 'play' && raw < .5) { slow = raw > .024 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 2.5 && scaleK > .55) { scaleK *= .82; slow = 0; resize(); } } // lower the resolution when the machine struggles
}
setQuality(+$('q').value || 0); rig.visible = false;
const showRig = () => { rig.visible = state !== 'menu'; }; $('go').addEventListener('click', showRig);
function menu() { // some of them wait behind the menu
  for (const z of zs) scene.remove(z.root); for (const it of items) scene.remove(it.g); boss.clear(); zs = []; items = []; toSpawn = []; P.pos.set(0, 0, 0); barrelsBack(); flow();
  for (const [t, x, z] of [['walker', 1.6, 2.2], ['walker', -1.2, -1], ['runner', 3.6, -1.5], ['walker', 5.5, -5], ['walker', -3, -7], ['brute', 1, -9]]) { const q = new Zombie(t, x, z); q.speed = 0; q.root.rotation.y = rnd(-.2, .3); scene.add(q.root); zs.push(q); }
  $('info').textContent = MAPS[map].info + ' Cứ năm đợt, kẻ cầm đầu lại xuất hiện. Dọn sạch mỗi đợt, bạn được chọn một nâng cấp.' + (best ? ` Kỷ lục của bạn ở đây: ${best.toLocaleString('vi-VN')} điểm.` : ''); $('title').textContent = 'Phố đêm zombie'; for (const e of $('maps').children) e.setAttribute('aria-pressed', e.value === map);
}
let choosing = false; const settle = () => new Promise(r => setTimeout(r, 40));
async function chooseMap(k) {
  if (choosing || k === map || !MAPS[k] || state === 'play' || state === 'pause' || state === 'pick') return; choosing = true; $('go').disabled = true; $('go').textContent = 'Đang dựng bản đồ…'; await settle(); // let the button repaint first
  try { useMap(k); store.set('map', k); best = store.get(MAPS[k].best, 0); state = 'menu'; rig.visible = false; hurt = shake = 0; P.hp = M.max; setQuality(quality); menu(); await R.compileAsync(scene, cam); } finally { choosing = false; $('go').disabled = false; $('go').textContent = 'Vào trận'; }
}
for (const e of $('maps').children) e.onclick = () => chooseMap(e.value);
menu(); warm(R); await Promise.all([R.compileAsync(scene, cam), audio.ready]); $('go').disabled = false; $('go').textContent = 'Vào trận';
// Start the wave again after a new version of the page loads
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ wave: state === 'play' || state === 'pause' || state === 'pick' ? wave : 0, score, kills, heads, ups }));
const resume = d => { if (d?.wave > 0) { reset(); wave = d.wave - 1; score = d.score; kills = d.kills; heads = d.heads; for (const k in d.ups || {}) if (UPS[k]) ups[k] = d.ups[k]; tune(); P.hp = M.max; for (const g of guns) g.ammo = g.mag; state = 'pause'; rig.visible = true; $('title').textContent = 'Tạm dừng'; $('go').textContent = 'Chơi tiếp'; } }; hot?.ready ? hot.ready(resume) : resume(hot?.data);
requestAnimationFrame(loop);
window.game = { P, tick, get s() { return { state, wave, score, kills, zs, gun, best, toSpawn, items, free, locked, ups, cards, M }; }, take, choose, openCards, chooseMap, guns, spawn, nextWave, shoot, keys, set aim(v) { aiming = v; }, set hp(v) { P.hp = v; }, trace, get world() { return world; }, get map() { return map; }, R, boss, audio, sfx, pan };
