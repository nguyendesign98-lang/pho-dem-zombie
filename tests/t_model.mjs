const [A, B, OUT] = ['runner', 'brute', process.env.N];
export default async ({ p, T, shot: sh }) => { const shot = n => sh(OUT + n); await p.evaluate(k => { window.KIND = k; }, OUT);
  const S = f => p.evaluate(f);
  await S(() => { const g = game.s; for (const z of g.zs) { z.root.visible = false; z.die(0, 1); z.dead = 20; } game.tick(.01); g.free; game.P.pos.set(0, 0, 9); game.P.yaw = 0; game.P.pitch = -.12; window.Z = (KIND === 'brute' ? [[-2.4, 5.4, 0], [-.7, 5.6, .5], [1, 5.4, -1.5], [2.7, 5.2, 3]] : [[-1.5, 6.3, 0], [-.45, 6.5, .6], [.5, 6.4, -1.5], [1.6, 6.2, 3]]).map(([x, z, r]) => { ['runner','brute'].includes(KIND)?game.spawn(KIND):game.spawn('walker',KIND); const q = game.s.zs.at(-1); q.pos.set(x, 0, z); q.r = r; return q; }); game.guns.forEach(g => { g.g.visible = false; }); });
  const pose = f => p.evaluate(f => { game.hp = 100; for (const q of Z) { q.root.rotation.y = q.r; q.move = 1.8; q.stun = 0; } eval(f); game.R.__t = 0; }, f);
  // drive only animate(), so nothing walks away
  await S(() => { for (const q of Z) { const a = q.animate.bind(q), px = q.pos.x, pz = q.pos.z; q.animate = (dt, t) => { q.pos.x = px; q.pos.z = pz; q.root.rotation.y = q.r; if (q.alive) q.move = 1.8; return a(dt, t); }; } });
  await T(6, .05); await shot('m1walk'); await T(5, .06); await shot('m2walk');
  await S(() => { { const q = Z[1], k = KIND === 'brute'; game.P.pos.set(q.pos.x, 0, q.pos.z + (k ? 1.7 : 1.1)); game.P.pitch = k ? .4 : 0; } Z[1].r = .1; }); await T(1, .02); await shot('m3face'); await S(() => { const q = Z[1]; q.r = 0; const a = q.animate; q.animate = () => { for (const k in q.b) q.b[k].rotation.set(0, 0, 0); return true; }; q._a = a; game.P.pos.set(q.pos.x, 0, q.pos.z + .75); game.P.pitch = 0; }); await T(1, .02); await shot('m3b'); await S(() => { Z[1].animate = Z[1]._a; });
  await S(() => { game.P.pos.set(0, 0, 9); game.P.pitch = -.35; Z.forEach((q, i) => q.die(0, i % 2 ? 1 : -1, i === 2)); }); await T(4, .06); await shot('m4fall'); await T(25, .06); await shot('m5down');
};
