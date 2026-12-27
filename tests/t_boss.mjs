// The boss: does the wave start with it, do its attacks land and can they be avoided, does it die, does reset clear it?
export default async ({ p, T, shot }) => {
  const j = async (l, f, a) => console.log(l, JSON.stringify(await p.evaluate(f, a)));
  await j('setup', () => { window.__noRender = true; window.only = () => { for (const z of game.s.zs) { if (z.alive && z.type !== 'boss') { z.die(0, 1); z.dead = 20; } } };
    window.fresh = (px, pz, bx, bz) => { for (const z of game.s.zs) { z.alive && z.die(0, 1); z.dead = 20; } game.boss.clear(); game.tick(.01); game.hp = 100; game.P.vel.set(0, 0, 0); game.P.pos.set(px, 0, pz); game.spawn('boss'); const q = game.s.zs.at(-1); q.pos.set(bx, 0, bz); q.seen = true; q.next = 9; q.root.rotation.y = Math.atan2(px - bx, pz - bz); game.toSpawn = []; return q; };
    window.run = (sec, f) => { for (let i = 0; i < sec * 30; i++) { if (game.s.state === 'pick') game.choose(Math.floor(Math.random() * 3), true); game.tick(1 / 30); f?.(i); } }; return 'ok'; });
  const P = process.env.PART;
  if (P === '1') {
  await j('swipe', () => { const q = fresh(0, 9, 0, 7); let first; run(3, i => { if (game.P.hp < 100) first ??= i / 30; }); return [game.P.hp, first, q.act]; });
  await j('charge hit', () => { for (const b of game.world.barrels) b.dead = true; const q = fresh(0, 14, 0, 0); q.next = 0; const acts = new Set(); run(3, () => acts.add(q.act)); return [game.P.hp, [...acts]]; });
  await j('charge dodged', () => { const q = fresh(0, 14, 0, 0); q.next = 0; const acts = new Set(); run(3, () => { acts.add(q.act); if (q.act === 'aim' && q.t < .2 || q.act === 'charge') game.P.pos.x = Math.min(3.4, game.P.pos.x + 6.6 / 30); }); return [game.P.hp, [...acts], q.pos.z.toFixed(1)]; });
  await j('charge wall', () => { const q = fresh(0, 14, 0, 0); game.boss.set('charge', 1.7); q.spd = 0; q.pos.set(0, 0, 14); game.P.pos.set(0, 0, 25); q.dir = { x: 1, z: 0 }; const acts = new Set(); run(2, () => acts.add(q.act)); return [[...acts], q.stunned.toFixed(1), q.pos.x.toFixed(1)]; });
  }
  if (P === '2') {
  for (const jump of [false, true]) await j('slam jump=' + jump, jump => { const q = fresh(0, 9, 0, 2.5); game.boss.set('slam', 1.05); let c = 0; run(2.2, () => { const d = Math.hypot(game.P.pos.x - game.boss.ring.position.x, game.P.pos.z - game.boss.ring.position.z); if (jump && game.boss.ring.visible && d - game.boss.r < 2.6 && !c++) game.keys.Space = true; else game.keys.Space = false; }); return game.P.hp; }, jump);
  await j('damage', () => { const V = game.P.pos.constructor, out = {}; for (const [k, at] of [['core', q => q.corePos(new V())], ['head', q => q.headPos(new V())], ['belly', q => { const v = new V(); q.b.hips.getWorldPosition(v); return v; }]]) { const n = {}; for (let i = 0; i < 20; i++) { const q = fresh(0, 9, 0, 2); q.next = 99; run(.1 + i * .05); q.root.updateMatrixWorld(true); const o = new V(game.P.pos.x, 1.66, game.P.pos.z), h = game.trace(o, at(q).sub(o).normalize()); const r = h?.z === q ? h.core ? 'core' : h.head ? 'head' : 'body' : 'miss'; n[r] = (n[r] || 0) + 1; } out[k] = n; }
    const q = fresh(0, 9, 0, 2); q.root.rotation.y = Math.PI; q.root.updateMatrixWorld(true); const o = new V(0, 1.66, 9), h = game.trace(o, q.corePos(new V()).sub(o).normalize()); out.back = h?.core ? 'core' : 'no core'; return out; });
  }
  if (P === '3') {
  await j('phases', () => { const q = fresh(0, 12, 0, -4); const n = game.s.zs.length; q.hp = q.max * .5; run(2.5); const a = [q.phase, q.act, game.s.zs.length - n]; q.hp = q.max * .2; run(2.5); return [...a, q.phase, game.s.zs.length - n, document.querySelector('#boss i').style.width, document.querySelector('#boss').hidden]; });
  await j('barrel', () => { const b = game.world.barrels.find(b => !b.dead), q = fresh(b.x + 8, b.z, b.x - 6, b.z); const h = q.hp; game.boss.set('charge', 1.7); q.spd = 0; q.dir = { x: 1, z: 0 }; run(1.5); return [b.dead, q.act, Math.round(h - q.hp)]; });
  }
  if (P === '4') {
  await j('wave5', () => { fresh(0, 9, 0, -9); game.boss.clear(); for (const z of game.s.zs) { z.alive && z.die(0, 1); z.dead = 20; } game.tick(.01); while (game.s.wave < 4) game.nextWave(); game.nextWave(); game.hp = 100; run(1); return [game.s.wave, game.s.zs.map(z => z.type), game.s.toSpawn.length, Math.round(game.s.zs[0].hp), document.querySelector('#msg').textContent]; });
  // A steady player who aims at the core with the rifle, how long does it take? (god mode, always in range)
  await j('fight', () => { let t = 0, dmg = 0; const q = game.s.zs.find(z => z.type === 'boss'), V = game.P.pos.constructor, v = new V(), acts = {}; for (; t < 240 && q.alive; t += 1 / 30) { if (game.P.hp < 100) { dmg += 100 - game.P.hp; game.hp = 100; } for (const g of game.guns) g.left = 200; const L = game.s.zs.filter(z => z.alive && z !== q).sort((a, b) => a.pos.distanceTo(game.P.pos) - b.pos.distanceTo(game.P.pos)), z = L[0] && L[0].pos.distanceTo(game.P.pos) < 8 ? L[0] : q; z === q ? q.corePos(v) : z.headPos(v); const dx = v.x - game.P.pos.x, dz = v.z - game.P.pos.z; game.P.yaw = Math.atan2(-dx, -dz); game.P.pitch = Math.atan2(v.y - 1.66, Math.hypot(dx, dz)); if (Math.round(t * 30) % 4 === 0) game.shoot(); game.tick(1 / 30); acts[q.act] = (acts[q.act] || 0) + 1; } return [Math.round(t) + 's', q.alive, 'damage taken standing still', Math.round(dmg), acts, document.querySelector('#boss').hidden, game.s.items.length]; });
  await j('after', () => { run(12); return [game.s.state, game.s.wave, game.boss.ring.visible, document.querySelector('#boss').hidden]; });
  }
  if (P > 4) {
  const L = [['b1walk', 'walk', 0, 6, 26], ['b2roar', 'roar', 1.6, 6, 24, 'q.calls=0'], ['b3aim', 'aim', 1, 7, 24], ['b4charge', 'charge', 1.7, 10, 15], ['b5up', 'slam', 1.05, 7, 19], ['b6wave', 'slam', 1.05, 8, 33], ['b7dazed', 'dazed', 2.4, 5, 30], ['b8swipe', 'swipe', .85, 4.5, 15], ['b9dead', 'walk', 0, 6, 50, 'q.die(0,-1,false)']];
  for (const [n, act, t, dist, k, extra] of L.filter((_, i) => i % 3 === P - 5)) { await p.evaluate(([act, t, dist, k, extra]) => { window.__noRender = true; for (const b of game.world.barrels) b.dead = true; const q = fresh(0, 9, 0, 9 - dist); game.P.yaw = 0; game.P.pitch = .1; q.root.rotation.y = 0; if (act !== 'walk') { game.boss.set(act, t); q.dir = { x: 0, z: 1 }; q.spd = 0; } eval(extra || ''); for (let i = 0; i < k; i++) { game.tick(1 / 30); game.P.pos.set(0, 0, 9); } if (act !== 'walk') game.hp = 100; window.__noRender = false; }, [act, t, dist, k, extra]); await T(1, .01); await shot(n); }
  }
};
