export default async ({ p, T, shot }) => { await T(8); await shot('hip'); await p.evaluate(() => { game.aim = true; }); await T(12); await shot('ads'); };
