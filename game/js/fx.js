// Particles, rain, blood decals, tracers and shell casings. Everything is pooled.
import * as THREE from 'three';
import { rnd, canvasTex } from './util.js';

class Points {
  constructor(scene, n, blending) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n);
    this.d = Array.from({ length: n }, () => ({ life: 0 })); const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { h: { value: 800 } }, transparent: true, depthWrite: false, blending, vertexShader: 'attribute vec4 c;attribute float s;uniform float h;varying vec4 k;void main(){k=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(s*h/max(.2,-p.z),700.);}', fragmentShader: 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.15,1.,d))*k.a;if(a<.004)discard;gl_FragColor=vec4(k.rgb,a);}' });
    this.m = new THREE.Points(g, this.mat); this.m.frustumCulled = false; scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a = 1, grav = 0, drag = 0) { this.d[this.i = (this.i + 1) % this.n] = { x, y, z, vx, vy, vz, life, max: life, s0, s1, r, g, b, a, grav, drag }; }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i]; if (d.life <= 0) { this.s[i] = 0; this.c[i * 4 + 3] = 0; continue; }
      d.life -= dt; const f = Math.exp(-d.drag * dt); d.vx *= f; d.vz *= f; d.vy = d.vy * f - d.grav * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < .02 && d.grav > 0) { d.y = .02; d.vx = d.vz = d.vy = 0; }
      const k = Math.max(0, d.life / d.max); this.p.set([d.x, d.y, d.z], i * 3); this.s[i] = d.s1 + (d.s0 - d.s1) * k; this.c.set([d.r, d.g, d.b, d.a * Math.min(1, k * 1.8)], i * 4);
    }
    for (const a of ['position', 'c', 's']) this.g.attributes[a].needsUpdate = true;
  }
}

export class FX {
  constructor(scene) {
    this.scene = scene; this.soft = new Points(scene, 700, THREE.NormalBlending); this.glow = new Points(scene, 500, THREE.AdditiveBlending);
    const splat = canvasTex(256, 256, g => { g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const a = rnd(6.3), r = Math.pow(Math.random(), 1.6) * 105, s = (1 - r / 120) * rnd(12, 40) + 2; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s, 0, 7); g.fill(); } }, { srgb: false });
    const N = this.dn = 90; this.dec = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a0303, alphaMap: splat, transparent: true, opacity: .88, roughness: .16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), N); this.dec.frustumCulled = false; this.dec.receiveShadow = true; this.di = 0;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) this.dec.setMatrixAt(i, zero); scene.add(this.dec);
    this.tr = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, 1, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.life = 0; scene.add(m); return m; }); this.ti = 0;
    const brass = new THREE.MeshStandardMaterial({ color: 0xb98a3a, metalness: 1, roughness: .3 }), cg = new THREE.CylinderGeometry(.006, .006, .028, 8); this.cs = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(cg, brass); m.visible = false; m.v = new THREE.Vector3(); scene.add(m); return m; }); this.ci = 0;
    const RN = this.rn = 1500, rp = this.rp = new Float32Array(RN * 6); this.r = Array.from({ length: RN }, () => [rnd(-15, 15), rnd(0, 13), rnd(-15, 15), rnd(15, 20)]); const rg = this.rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fb6c4, transparent: true, opacity: .12, depthWrite: false })); this.rain.frustumCulled = false; scene.add(this.rain);
  }
  blood(p, dx, dy, dz, n = 14, k = 1) { for (let i = 0; i < n; i++) this.soft.add(p.x, p.y, p.z, dx * rnd(3) * k + rnd(-1.3, 1.3), dy * 2 + rnd(-.4, 2.3), dz * rnd(3) * k + rnd(-1.3, 1.3), rnd(.3, .75), rnd(.03, .09) * k, .02, .2, .006, .006, .95, 9, 1); for (let i = 0; i < 3; i++) this.soft.add(p.x, p.y, p.z, dx + rnd(-.3, .3), rnd(.3), dz + rnd(-.3, .3), .35, .12, .5 * k, .16, .012, .012, .45, 0, 3); }
  decal(x, z, s) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, .02 + (this.di % 30) * .0006, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(6)), new THREE.Vector3(s, 1, s * rnd(.7, 1.1))); this.dec.setMatrixAt(this.di = (this.di + 1) % this.dn, m); this.dec.instanceMatrix.needsUpdate = true; }
  sparks(p, n = 8) { for (let i = 0; i < n; i++) this.glow.add(p.x, p.y, p.z, rnd(-2.5, 2.5), rnd(.3, 3.5), rnd(-2.5, 2.5), rnd(.12, .35), .035, .01, 5, 2.4, .7, 1, 9); this.soft.add(p.x, p.y, p.z, 0, .4, 0, .6, .1, .55, .3, .3, .3, .35, 0, 1); }
  smoke(p) { this.soft.add(p.x, p.y, p.z, rnd(-.2, .2), rnd(.3, .7), rnd(-.2, .2), .5, .03, .28, .4, .42, .44, .12, 0, 1); }
  fire(p, dt) { if (Math.random() < dt * 45) this.glow.add(p.x + rnd(-1.3, 1.3), p.y + rnd(-.1, .4), p.z + rnd(-.6, .6), rnd(-.2, .2), rnd(1, 2.4), rnd(-.2, .2), rnd(.4, .8), rnd(.5, .95), .1, 1.9, .5, .09, .5); if (Math.random() < dt * 9) this.soft.add(p.x + rnd(-1, 1), p.y + 1, p.z, rnd(.2, .7), rnd(1, 2), 0, 3, .7, 3, .02, .02, .022, .42); if (Math.random() < dt * 9) this.glow.add(p.x + rnd(-1, 1), p.y, p.z, rnd(-.5, .9), rnd(1.5, 4), rnd(-.5, .5), 1.4, .03, .01, 5, 1.6, .3, 1, -.4); }
  boom(p) { for (let i = 0; i < 46; i++) { const a = rnd(6.3), r = rnd(6); this.glow.add(p.x, p.y + .4, p.z, Math.cos(a) * r, rnd(.5, 6), Math.sin(a) * r, rnd(.25, .65), rnd(1, 2.2), .3, 4, 1.35, .28, .75, 0, 3); } for (let i = 0; i < 26; i++) this.soft.add(p.x + rnd(-1, 1), p.y + rnd(1.5), p.z + rnd(-1, 1), rnd(-1.5, 1.5), rnd(.8, 2.8), rnd(-1.5, 1.5), rnd(1.2, 2.6), 1, 3.4, .03, .028, .027, .55, 0, 1.2); for (let i = 0; i < 40; i++) this.glow.add(p.x, p.y + .5, p.z, rnd(-10, 10), rnd(2, 11), rnd(-10, 10), rnd(.5, 1.2), .07, .02, 6, 2.4, .5, 1, 13); }
  tracer(a, b) { const m = this.tr[this.ti = (this.ti + 1) % 16]; m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.z = a.distanceTo(b); m.visible = true; m.life = .05; }
  casing(p, rx, rz) { const m = this.cs[this.ci = (this.ci + 1) % 24]; m.position.copy(p); m.v.set(rx * rnd(1.4, 2.2) + rnd(-.3, .3), rnd(1.6, 2.4), rz * rnd(1.4, 2.2) + rnd(-.3, .3)); m.visible = true; m.life = 2.5; }
  update(dt, cam) {
    this.soft.update(dt); this.glow.update(dt);
    for (const m of this.tr) if (m.visible) { m.life -= dt; m.material.opacity = Math.max(0, m.life / .05) * .7; if (m.life <= 0) m.visible = false; }
    for (const m of this.cs) if (m.visible) { m.life -= dt; if (m.position.y > .02 || m.v.y > 0) { m.v.y -= 9.8 * dt; m.position.addScaledVector(m.v, dt); m.rotation.x += dt * 17; m.rotation.z += dt * 11; if (m.position.y < .02) { m.position.y = .02; m.v.set(m.v.x * .3, -m.v.y * .3, m.v.z * .3); if (m.v.y < .4) m.v.set(0, 0, 0); } } if (m.life <= 0) m.visible = false; }
    const w = v => ((v % 30) + 45) % 30 - 15;
    for (let i = 0; i < this.rn; i++) { const r = this.r[i]; r[1] -= r[3] * dt; if (r[1] < 0) { r[1] = rnd(11, 13); r[0] = rnd(-15, 15); r[2] = rnd(-15, 15); } const x = cam.x + w(r[0] - cam.x), z = cam.z + w(r[2] - cam.z), l = r[3] * .02; const o = i * 6, p = this.rp; p[o] = x; p[o + 1] = r[1]; p[o + 2] = z; p[o + 3] = x + .03; p[o + 4] = r[1] + l; p[o + 5] = z; }
    this.rg.attributes.position.needsUpdate = true;
  }
}
