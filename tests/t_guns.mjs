export default async ({ p, T, shot }) => {
  const ev = f => p.evaluate(f); await ev(() => { for (const z of game.s.zs) { if (z.alive) z.die(0, 1); z.dead = 20; } game.P.pos.set(0, 0, 9); game.P.yaw = 0; game.P.pitch = 0; });
  for (const [k, n] of [['Digit1', 'g1'], ['Digit2', 'g2'], ['Digit3', 'g3']]) {
    if (k !== 'Digit1') await p.keyboard.press(k); await T(12); await shot(n + 'hip'); await ev(() => { game.aim = true; }); await T(12); await shot(n + 'ads'); await ev(() => { game.shoot(); }); await T(1, .016); await shot(n + 'fire'); await ev(() => { game.aim = false; });
    if (k === 'Digit2') { await T(6, .05); await shot(n + 'move'); } else { await T(6); await p.keyboard.press('r'); await T(8, .055); await shot(n + 'move'); }
    await ev(() => { window.__noRender = true; for (let i = 0; i < 100; i++) game.tick(.03); window.__noRender = false; });
  } };
