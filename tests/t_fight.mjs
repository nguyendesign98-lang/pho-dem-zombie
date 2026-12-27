export default async ({ p, T, shot }) => {
  const ev = (f, a) => p.evaluate(f, a);
  const place = l => ev(l => { const g = game.s; for (const z of g.zs) z.root.visible = false, z.alive = true, z.die(0, 1), z.dead = 20; game.tick(.01); for (const [t, x, z] of l) { game.spawn(t); const q = game.s.zs.at(-1); q.pos.set(x, 0, z); q.speed = 0.01; q.root.rotation.y = 0; } }, l);
  await ev(() => { game.P.pos.set(0, 0, 9); game.P.yaw = 0; game.P.pitch = -.04; });
  await place([['walker', -.9, 6.2], ['runner', .5, 5.6], ['brute', -2.6, 4], ['walker', 2.6, 4]]); await T(6); await shot('3zombies');
  await ev(() => { game.aim = true; }); await T(16); await shot('4ads'); await ev(() => { game.shoot(); }); await T(1, .016); await shot('5fire'); await ev(() => { game.aim = false; }); await T(8);
  for (const [k, n] of [['Digit2', '6shotgun'], ['Digit3', '7pistol']]) { await p.keyboard.press(k); await T(14); await shot(n); await ev(() => { game.aim = true; }); await T(14); await shot(n + '_ads'); await ev(() => { game.aim = false; }); }
};
