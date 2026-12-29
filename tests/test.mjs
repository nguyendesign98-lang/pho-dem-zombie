import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); } const { chromium } = pw.default || pw;
const D = path.resolve(import.meta.dirname, '..'), S = process.argv[2] || D + '/out'; fs.mkdirSync(S, { recursive: true }); const types = { html: 'text/html', js: 'text/javascript', jpg: 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(process.env.G || D + '/game', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', types[f.split('.').pop()] || 'text/plain'); r.end(fs.readFileSync(f)); }).listen(0); const url = 'http://localhost:' + srv.address().port;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|fonts\.g|ERR_/.test(m.text()) && console.log('LOG', m.text().slice(0, 500))); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 600)));
await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(D + '/node_modules/three/' + r.request().url().split('three@0.170.0/')[1]) }));
if (process.env.BLOCK) await p.route(new RegExp(process.env.BLOCK), r => r.abort());
await p.route('https://fonts.*/**', r => r.abort()); await p.addInitScript(() => { window.__manual = true; }); if (process.env.MAP) await p.addInitScript(m => localStorage.setItem('phodem.map', JSON.stringify(m)), process.env.MAP);
await p.goto(url); await p.waitForFunction(() => window.game, null, { timeout: 60000 }); console.log('load ms', await p.evaluate(() => performance.now() | 0)); const shot = n => p.screenshot({ path: `${S}/${n}.png` });
const T = async (n, dt = .033) => { for (let i = 0; i < n; i += 1) await p.evaluate(d => game.tick(d), dt); };
await T(3); await shot('1menu'); await p.click('#go'); await p.evaluate(() => { game.R.__r = 1; });
// logic runs fast with rendering stubbed; pictures use real frames
await T(2); await shot('2start');
console.log(JSON.stringify(await p.evaluate(() => ({ calls: game.R.info.programs.length, locked: game.s.locked, free: game.s.free, state: game.s.state }))));
fs.writeFileSync(S + '/url', url); globalThis.p = p;
const mod = process.argv[3]; if (mod) await (await import(mod)).default({ p, T, shot });
await b.close(); srv.close();
