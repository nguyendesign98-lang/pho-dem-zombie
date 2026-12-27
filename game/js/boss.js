// The boss that leads every fifth wave. It walks like the others, but has its own attacks: swipe, charge, ground slam, and a roar that calls help.
import * as THREE from 'three';
import { rnd, clamp, damp } from './util.js';

const RING = 9.5, REACH = 13; // shock wave speed and range, in metres

export class Boss {
  // g: what the game lends: { P, scene, fx, sfx, harm, say, spawn, explode, barrels, free(x,z), shake(v), pan(z), drop }
  constructor(g) {
    this.g = g; this.z = null; this.r = 0;
    const m = this.ring = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .5, .08), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; m.position.y = .06; g.scene.add(m);
    this.light = new THREE.PointLight(0xff5a1c, 0, 9, 1.6); g.scene.add(this.light); // always in the scene, so that no shader is rebuilt mid-fight
    this.el = document.getElementById('boss');
  }
  begin(z) { this.z = z; z.act = 'walk'; z.t = 0; z.next = 3; z.phase = 0; z.max = z.hp; z.seen = false; z.stunned = 0; this.el.hidden = false; this.hud(); }
  clear() { this.z = null; this.ring.visible = false; this.light.intensity = 0; this.el.hidden = true; }
  hud() { const z = this.z; if (z) this.el.lastElementChild.firstElementChild.style.width = clamp(z.hp / z.max * 100, 0, 100) + '%'; }
  set(act, time) { const z = this.z; z.act = act; z.t = z.dur = time; z.hitDone = false; }
  // A straight, open line to the player, with room for its shoulders
  clear_(x, z) { const p = this.z.pos, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1; for (let s = 1; s < l - .8; s += .5) for (const o of [-.6, 0, .6]) if (!this.g.free(p.x + dx / l * s - dz / l * o, p.z + dz / l * s + dx / l * o)) return false; return true; }

  // Runs before the common movement. Returns { want: speed, dir?: {x,z}, face?: angle }
  step(z, d, dt) {
    const { P, sfx, g = this.g } = this.g, dx = P.pos.x - z.pos.x, dz = P.pos.z - z.pos.z, face = Math.atan2(dx, dz), angry = z.phase > 1; z.next -= dt; z.t -= dt; z.stunned = Math.max(0, z.stunned - dt); this.hud();
    if (!z.seen && d < 22) { z.seen = true; this.set('roar', 1.6); z.calls = 0; sfx.roar(1, this.g.pan(z)); this.g.shake(.5); }
    if (z.act === 'walk') {
      const left = z.hp / z.max; if (z.phase < 2 && left < (z.phase ? .33 : .66)) { z.phase++; this.set('roar', 1.8); z.calls = 3 + z.phase; sfx.roar(1, this.g.pan(z)); this.g.shake(.7); this.g.say('Nó gọi đồng bọn!', z.phase > 1 ? 'Nó nổi điên rồi, nhanh hơn trước nhiều.' : 'Bắn vào lõi đỏ trên ngực.'); this.g.drop('ammo', 0, 4); this.g.drop('med', 1, 4); return { want: 0 }; }
      if (d < 3 && z.t <= 0) { this.set('swipe', .85); sfx.voice('atk', 'boss', .8, this.g.pan(z)); return { want: .4, face }; }
      if (z.seen && z.next <= 0) {
        if (d > 5.5 && d < 21 && (d > 9 || Math.random() < .5) && this.clear_(P.pos.x, P.pos.z)) { this.set('aim', angry ? .75 : 1); sfx.voice('atk', 'boss', 1, this.g.pan(z)); return { want: 0, face }; }
        if (d < 10) { this.set('slam', angry ? .85 : 1.05); sfx.voice('atk', 'boss', .9, this.g.pan(z)); return { want: 0, face }; }
        z.next = .5;
      }
      return { want: angry ? 3 : 2.1 };
    }
    const done = z.t <= 0, rest = angry ? 1.8 : 3.2;
    if (z.act === 'swipe') { if (!z.hitDone && z.t < .4) { z.hitDone = true; if (d < 3.4 && P.y < 1.4) { this.g.harm(28, z.pos.x, z.pos.z); this.knock(dx / d, dz / d, 5); } } if (done) { z.act = 'walk'; z.t = .45; } return { want: .5, face }; }
    if (z.act === 'roar') { if (z.calls && z.t < 1) { for (; z.calls > 0; z.calls--) this.g.spawn(z.calls % 2 ? 'runner' : 'walker'); } if (done) { z.act = 'walk'; z.next = 1.2; } return { want: 0, face }; }
    if (z.act === 'aim') { if (z.t > .25) z.dir = { x: dx / d, z: dz / d }; if (done) { this.set('charge', 1.7); z.spd = 0; } return { want: 0, face: Math.atan2(z.dir.x, z.dir.z) }; } // the last quarter second it no longer turns: sidestep now
    if (z.act === 'charge') {
      z.spd = Math.min(angry ? 13 : 11, z.spd + 34 * dt);
      if (!z.hitDone && d < 1.9 && P.y < 1.4) { z.hitDone = true; this.g.harm(34, z.pos.x, z.pos.z); this.knock(z.dir.x, z.dir.z, 11); z.t = Math.min(z.t, .3); }
      for (const b of this.g.barrels) if (!b.dead && Math.hypot(b.x - z.pos.x, b.z - z.pos.z) < 1.7) { this.g.explode(b); this.crash(z); }
      if (z.act === 'charge' && done) { z.act = 'walk'; z.next = rest; } return { want: z.spd, dir: z.dir, face: Math.atan2(z.dir.x, z.dir.z), hard: true };
    }
    if (z.act === 'slam') { if (!z.hitDone && z.t < .22) { z.hitDone = true; this.wave(z); } if (done) { z.act = 'walk'; z.next = rest; } return { want: 0, face: z.t > .45 ? face : undefined }; }
    if (z.act === 'dazed') { if (done) { z.act = 'walk'; z.next = 1.4; } return { want: 0, face: z.root.rotation.y }; }
    z.act = 'walk'; return { want: 0 };
  }
  // Runs after the common movement: moved = distance really covered. A charge that is stopped short has hit a wall.
  after(z, moved, dt) { if (z.act === 'charge' && z.spd > 5 && moved < z.spd * dt * .45) this.crash(z); }
  crash(z) { this.set('dazed', 2.4); z.stunned = 2.4; z.vx = z.vz = 0; this.g.sfx.slam(.6, this.g.pan(z)); this.g.shake(.7); for (let i = 0; i < 14; i++) this.g.fx.soft.add(z.pos.x + rnd(-1, 1), rnd(.3, 2.6), z.pos.z + rnd(-1, 1), rnd(-2, 2), rnd(.5, 2), rnd(-2, 2), rnd(.8, 1.6), .4, 1.7, .2, .19, .17, .4, 0, 1.5); }
  knock(x, z, v) { this.g.P.vel.x += x * v; this.g.P.vel.z += z * v; }
  wave(z) { const f = z.root.rotation.y; this.r = .8; this.hit = false; this.ring.position.set(z.pos.x + Math.sin(f) * 1.5, .06, z.pos.z + Math.cos(f) * 1.5); this.ring.visible = true; this.g.sfx.slam(1, this.g.pan(z)); this.g.shake(.9); this.g.fx.decal(this.ring.position.x, this.ring.position.z, 2.4); }

  // Every frame, also after its death, so that a wave already on its way still runs out
  update(dt, playing) {
    const z = this.z, { P, fx } = this.g;
    if (this.ring.visible) {
      const c = this.ring.position, d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z), r0 = this.r; this.r += RING * dt; const k = 1 - this.r / REACH;
      this.ring.scale.set(this.r, 1, this.r); this.ring.material.opacity = Math.max(0, k) * .75;
      for (let i = 0; i < 5; i++) { const a = rnd(6.283); fx.soft.add(c.x + Math.cos(a) * this.r, .1, c.z + Math.sin(a) * this.r, Math.cos(a) * 2, rnd(.8, 2.4), Math.sin(a) * 2, rnd(.4, .9), .2, .9, .16, .15, .14, .45 * Math.max(.1, k), 0, 2); }
      if (playing && !this.hit && d >= r0 - .5 && d <= this.r + .1) { if (P.y < .22) { this.hit = true; this.g.harm(24, c.x, c.z); this.knock((P.pos.x - c.x) / (d || 1), (P.pos.z - c.z) / (d || 1), 6); } }
      if (k <= 0) this.ring.visible = false;
    }
    if (z?.mesh.material.emissiveMap) z.mesh.material.emissiveIntensity = (z.stunned ? 5 : z.act === 'aim' || z.act === 'charge' ? 4 : 2) * (1 + .25 * Math.sin((this.time = (this.time || 0) + dt) * (z.phase > 1 ? 11 : 5)));
    if (z) { const hot = z.alive ? (z.stunned ? 11 : z.act === 'aim' || z.act === 'charge' ? 15 : 8) : 0; this.light.intensity = damp(this.light.intensity, hot, 6, dt); this.light.position.set(z.pos.x + Math.sin(z.root.rotation.y) * 1.3, 2.3, z.pos.z + Math.cos(z.root.rotation.y) * 1.3); }
  }
}

// Bone angles for each action. Limbs rest hanging straight down; a negative x turn lifts an arm forward.
export function bossPose(z, dt, t) {
  const b = z.b, act = z.act || 'walk', u = z.dur ? clamp(1 - z.t / z.dur, 0, 1) : 0, sm = THREE.MathUtils.smoothstep; // u runs 0..1 through the action
  const sp = z.move, run = act === 'charge', before = Math.sin(z.ph); z.ph += dt * (sp / z.scale) * (run ? 1.7 : 2.7); const S = Math.sin(z.ph), CO = Math.cos(z.ph), w = Math.min(1, sp / 1.4), amp = (run ? .95 : .5) * w;
  z.stomp = sp > .8 && Math.sign(before) !== Math.sign(S); z.flinch = Math.max(0, z.flinch - dt * 4);
  let lean = .24, aL = [-.35 + S * .4 * w, .32], aR = [-.35 - S * .4 * w, -.32], fore = -.45, head = [-.2, 0], crouch = 0, k = 9, twist = -S * .14 * w;
  if (act === 'roar') { const v = Math.sin(Math.min(1, u * 1.15) * Math.PI); lean = -.28 * v + .1; aL = [-.5 * v, .3 + .85 * v]; aR = [-.5 * v, -.3 - .85 * v]; fore = -.7; head = [-.55 * v, Math.sin(t * 38) * .06 * v]; }
  if (act === 'aim') { lean = .62; crouch = .13; aL = [.55, .5]; aR = [.55, -.5]; fore = -.9; head = [-.55, Math.sin(t * 30) * .04]; }
  if (run) { lean = .75; aL = [-.9 + S * .5, .35]; aR = [-.9 - S * .5, -.35]; fore = -.9; head = [-.65, 0]; k = 14; }
  if (act === 'slam') { const up = sm(u, 0, .6), dn = sm(u, .72, .8), a = -2.75 * up + 1.75 * dn; lean = .1 - .4 * up + 1.05 * dn; crouch = .16 * dn; aL = [a, .18]; aR = [a, -.18]; fore = -.4 * up + .25 * dn; k = u > .7 ? 30 : 10; }
  if (act === 'swipe') { const s = sm(u, .4, .62), v = sm(u, 0, .35) * (1 - s); aR = [-1.3 * v - 1.25 * s, -1.1 * v + .75 * s]; aL = [-.5, .4]; twist = -.6 * v + .6 * s; lean = .3 + .2 * s; k = 18; }
  if (act === 'dazed') { lean = .55 + Math.sin(t * 3) * .06; aL = [-.2, .15]; aR = [-.2, -.15]; fore = -.15; head = [.35, Math.sin(t * 4) * .35]; crouch = .1; k = 6; }
  const to = (o, x, y, zz) => { o.rotation.x = damp(o.rotation.x, x, k, dt); o.rotation.y = damp(o.rotation.y, y, k, dt); o.rotation.z = damp(o.rotation.z, zz, k, dt); };
  to(b.torso, lean - z.flinch * .12 + Math.sin(t * 1.4) * .03, twist, 0); to(b.head, head[0], head[1], Math.sin(t * .9) * .06); to(b.aL, aL[0], 0, aL[1]); to(b.aR, aR[0], 0, aR[1]); to(b.fL, fore, 0, 0); to(b.fR, fore, 0, 0);
  b.tL.rotation.x = -S * amp - crouch * 3; b.tR.rotation.x = S * amp - crouch * 3; b.sL.rotation.x = .1 + Math.max(0, CO) * amp * 1.2 + crouch * 5.5; b.sR.rotation.x = .1 + Math.max(0, -CO) * amp * 1.2 + crouch * 5.5; b.kL.rotation.x = b.kR.rotation.x = -crouch * 2.5;
  b.tL.rotation.z = .1 * (crouch ? 1 : .4); b.tR.rotation.z = -.1 * (crouch ? 1 : .4); b.hips.position.y = z.hipY - .03 + Math.abs(CO) * .035 * w - crouch * .75; b.hips.rotation.z = S * .05 * w;
}
