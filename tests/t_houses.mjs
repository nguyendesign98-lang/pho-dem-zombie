export default async ({ p, T, shot }) => { await p.evaluate(() => { for (const z of game.s.zs) { z.root.visible = false; if (z.alive) z.die(0, 1); z.dead = 20; } game.tick(.01); game.guns.forEach(g => { g.g.visible = false; }); });
  for (const [n, x, z, tx, tz, pi] of [['h1', 0, 2, -12, -22, .13], ['h2', 13, -14, 12, -22, .1], ['h3', 0, 8, 22, 14, .13], ['h4', 0, -20, 0, -40, .1], ['h5', -15, 12, -22, 9, .32], ['h6', -4, 10, 6, 22, .16]]) { await p.evaluate(([x, z, tx, tz, pi]) => { game.P.pos.set(x, 0, z); game.P.yaw = Math.atan2(x - tx, z - tz); game.P.pitch = pi; game.hp = 100; game.s.toSpawn.length = 0; }, [x, z, tx, tz, pi]); await T(4, .05); await shot(n); }
  await p.evaluate(() => { game.R.info.autoReset = false; game.R.info.reset(); }); await T(1, .05);
  console.log(JSON.stringify(await p.evaluate(() => ({ ...game.R.info.render, tex: game.R.info.memory.textures, geo: game.R.info.memory.geometries }))));
};
