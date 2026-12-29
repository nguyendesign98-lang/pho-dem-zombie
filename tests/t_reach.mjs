// Can zombies of each size walk from every spawn place to the player, wherever the player hides? And does changing maps in the menu work?
export default async ({ p, T, shot }) => {
  console.log(JSON.stringify(await p.evaluate(() => { window.__noRender = true; const out = {}, w = game.world; const spots = w.spots.filter((_, i) => i % 5 === 0);
    for (const at of game.map === 'cang' ? [[0, 8], [17, 3], [-17.2, 0], [34, 14], [-30, 20], [0, -22]] : [[0, 8], [-20, 18], [30, 0]]) { const L = []; game.hp = 100; for (const z of game.s.zs) { if (z.alive) z.die(0, 1); z.dead = 20; } game.P.pos.set(at[0], 0, at[1]); for (let i = 0; i < 12; i++) game.tick(1 / 30);
      spots.forEach(([x, z], i) => { if (w.solids.some(s => x > s.x0 - .8 && x < s.x1 + .8 && z > s.z0 - .8 && z < s.z1 + .8)) return; const t = i % 4 ? 'walker' : 'brute'; game.spawn(t); const q = game.s.zs.at(-1); q.pos.set(x, 0, z); q.speed = 4; q.hp = 1e9; L.push([q, x, z, 1e9]); });
      for (let i = 0; i < 1100; i++) { game.hp = 100; game.P.pos.set(at[0], 0, at[1]); game.s.toSpawn.length = 0; game.tick(1 / 30); for (const e of L) e[3] = Math.min(e[3], e[0].pos.distanceTo(game.P.pos)); } const bad = L.filter(e => e[3] > 6).map(e => [e[0].type, e[1], e[2], '->', +e[0].pos.x.toFixed(1), +e[0].pos.z.toFixed(1)]); out[at] = [L.length, 'stuck', bad.length, ...bad.slice(0, 5)]; }
    return { map: game.map, calls: game.R.info.render.calls, out }; })));
};
