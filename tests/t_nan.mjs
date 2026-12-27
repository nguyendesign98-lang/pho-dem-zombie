export default async ({ p, T, shot }) => {
  await p.setViewportSize({ width: 1280, height: 600 }); await T(2);
  console.log(JSON.stringify(await p.evaluate(() => {
    const bad = []; let sc = game.world.moon; while (sc.parent) sc = sc.parent;
    sc.traverse(o => { const g = o.geometry; if (!g) return; let isGun = false; for (let q = o; q; q = q.parent) if (game.guns.some(x => x.g === q)) isGun = true; const out = {}; for (const k of ['position', 'normal', 'uv', 'color']) { const a = g.attributes[k]; if (!a) continue; let nan = 0, zero = 0; for (let i = 0; i < a.count; i++) { const v = [a.getX(i), a.getY(i), a.itemSize > 2 ? a.getZ(i) : 0]; if (!v.every(Number.isFinite)) nan++; else if (k === 'normal' && Math.hypot(...v) < .5) zero++; } if (nan || zero) out[k] = [nan, zero, a.count]; } if (Object.keys(out).length) bad.push({ isGun, type: o.type, mat: o.material.color?.getHexString(), out }); });
    return bad; })));
  // Confirm the symptom: one NaN surface on the gun
  await p.evaluate(() => { const g = game.guns[0].g; let m; g.traverse(o => { if (!m && o.isMesh) m = o; }); window.__m = m; window.__old = m.geometry.attributes.normal.array.slice(); m.geometry.attributes.normal.array.fill(NaN); m.geometry.attributes.normal.needsUpdate = true; });
  await T(2); await shot('nan');
};
