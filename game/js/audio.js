// Recorded sounds (sfx_data.js), placed around the listener, with a street echo. Any sound that is missing falls back to a synthesised one.
import { rnd, clamp, bytes } from './util.js';
const buf = {}, last = {}; let loopLen = {};
const ready = (async () => { // unpack while the street is being built; no permission is needed for this
  const m = await import('./sfx_data.js'); loopLen = m.loopLen; const oc = new OfflineAudioContext(1, 1, 44100);
  await Promise.all(Object.entries(m.default).map(async ([n, v]) => { const l = await Promise.all(v.map(b => { const u = bytes(b); return oc.decodeAudioData(u.buffer || u).catch(() => null); })); const ok = l.filter(Boolean); if (ok.length) buf[n] = ok; }));
})().catch(e => console.error('sounds', e));
let ac, endNode, bedBus, out, wet, noiseB, vol = .8, synthBed = [];
const beds = {}; let bossOn = false;
function bed(name, gain) { // an endless sound that can fade
  if (!buf[name] || beds[name]) return; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = buf[name][0]; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + loopLen[name]; g.gain.value = 0; g.gain.linearRampToValueAtTime(gain, ac.currentTime + 1.5); s.connect(g).connect(p).connect(bedBus); s.start(0, .1); beds[name] = { s, g, p };
}
function ambience() { if (!ac || !buf.loop_rain) return; for (const g of synthBed) g.gain.linearRampToValueAtTime(0, ac.currentTime + 1.5); bed('loop_rain', .26); bed('loop_night', .22); bed('loop_fire', 0); }
// Loud moments push rain and music down for a blink, so that they hit harder
const duck = (to, back) => { if (!bedBus) return; const t = ac.currentTime, g = bedBus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .012); g.setTargetAtTime(1, t + .09, back); };
let groans = 0;
// Plays a recording. at: [side, ahead, metres] or 0 for the player itself. Returns false when there is none, so that the caller can fall back.
function play(name, g = 1, { at = 0, rate = 1, vary = .05, rev = .25, delay = 0, voice = false, dry = 1 } = {}) {
  if (!ac || !buf[name]) return !ac; if (g < .01) return true; if (voice) { if (groans >= 7) return true; groans++; }
  const v = buf[name]; let i = Math.random() * v.length | 0; if (v.length > 1 && i === last[name]) i = (i + 1) % v.length; last[name] = i;
  const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = v[i]; s.playbackRate.value = rate * rnd(1 - vary, 1 + vary); a.gain.value = g; s.connect(a); let e = a;
  if (at) { const [x, z, d] = at, f = ac.createBiquadFilter(), p = ac.createPanner(); f.type = 'lowpass'; f.frequency.value = 900 + 15000 * Math.exp(-d / 16); p.panningModel = 'HRTF'; p.rolloffFactor = 0; p.positionX.value = x; p.positionZ.value = -z; p.positionY.value = 0; a.connect(f).connect(p); e = p; }
  const D = ac.createGain(); D.gain.value = dry; e.connect(D).connect(out); if (rev) { const r = ac.createGain(); r.gain.value = rev; e.connect(r).connect(wet); }
  const t = ac.currentTime + delay; s.start(t); s.onended = () => { if (voice) groans--; e.disconnect(); }; return s;
}
let reloading = null;
export const audio = {
  ready,
  // Called every frame: where the burning car is, and whether the boss is fighting
  scene(fire, boss, angry) {
    if (!ac) return; const f = beds.loop_fire, t = ac.currentTime; if (f) { f.g.gain.setTargetAtTime(.75 / (1 + (fire[2] / 5) ** 2), t, .15); f.p.pan.setTargetAtTime(fire[0] * .8, t, .1); }
    if (boss && !beds.loop_boss) bed('loop_boss', 0); const m = beds.loop_boss; if (m) { if (boss !== bossOn) { m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(boss ? .42 : 0, t, boss ? .5 : 1.4); beds.loop_night?.g.gain.setTargetAtTime(boss ? .06 : .22, t, 1); bossOn = boss; } m.s.playbackRate.setTargetAtTime(angry ? 1.1 : 1, t, .5); }
  },
  get hasMusic() { return !!buf.loop_boss; }, get state() { return { buf: Object.fromEntries(Object.entries(buf).map(([k, v]) => [k, v.length])), beds: Object.fromEntries(Object.entries(beds).map(([k, v]) => [k, +v.g.gain.value.toFixed(3)])), ctx: ac?.state, groans }; }, get end() { return endNode; }, get ac() { return ac; }, get out() { return out; },
  start() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 9; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16; const lim = endNode = ac.createWaveShaper(), cu = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cu[i] = Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); } lim.curve = cu; comp.connect(lim); out = ac.createGain(); out.gain.value = vol; out.connect(comp); lim.connect(ac.destination); bedBus = ac.createGain(); bedBus.connect(out);
    const n = ac.sampleRate * 2; noiseB = ac.createBuffer(1, n, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // Echo of a street: a few hard slaps from the house fronts, then a soft tail
    const len = ac.sampleRate * 1.9 | 0, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / ac.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (.5 * Math.exp(-t * 2) + .06); q[i] = lp * Math.pow(1 - i / len, 3) * .8; } for (const [t, g] of [[.07, .5], [.115, .42], [.19, .3], [.31, .2]]) { const o = ((t + c * .011) * ac.sampleRate) | 0; for (let k = 0; k < 500; k++) q[o + k] += (Math.random() * 2 - 1) * g * Math.exp(-k / 130); } }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .3; wet.connect(cv).connect(out); ready.then(ambience);
    const loop = (type, f, g, q = .7) => { const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gn = ac.createGain(); gn.gain.value = g; s.connect(fl).connect(gn).connect(out); s.start(rnd(0, 1)); return gn; };
    synthBed = [loop('highpass', 2600, .02), loop('bandpass', 700, .02), loop('lowpass', 90, .16)];
    for (const f of [41, 43.6, 61.5]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 130; g.gain.value = .035; synthBed.push(g); o.connect(l).connect(g).connect(out); o.start(); }
  },
  volume(v) { vol = v; if (out) out.gain.value = v; },
  pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
};
const chain = (g, pan, rev) => { const a = ac.createGain(); a.gain.value = g; let e = a; if (pan) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); a.connect(p); e = p; } e.connect(out); if (rev) { const r = ac.createGain(); r.gain.value = rev; e.connect(r).connect(wet); } return a; };
const burst = (type, f0, f1, dur, g, { pan = 0, rev = 0, q = .8, at = 0 } = {}) => { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(); s.buffer = noiseB; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const e = ac.createGain(); e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(e).connect(chain(g, pan, rev)); s.start(t, rnd(1.2), dur + .05); };
const tone = (type, f0, f1, dur, g, { pan = 0, rev = 0, at = 0 } = {}) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const e = ac.createGain(); e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(e).connect(chain(g, pan, rev)); o.start(t); o.stop(t + dur + .05); };
const synth = {
  shot(id) { const s = id === 'shotgun' ? 1.5 : id === 'pistol' ? .75 : 1; burst('lowpass', 7500, 500, .13 * s, .75, { rev: .9 }); burst('bandpass', 2200, 700, .05, .6); tone('sine', 170 / s, 38, .15 * s, .95); burst('highpass', 4000, 2500, .02, .35); },
  empty() { burst('bandpass', 3200, 2400, .03, .3, { q: 4 }); }, click(at = 0, f = 2400) { burst('bandpass', f, f * .6, .05, .45, { q: 3, at }); tone('square', f / 6, f / 9, .025, .06, { at }); },
  hit(head) { burst('lowpass', head ? 2600 : 1100, 160, head ? .16 : .1, .55); if (head) { burst('bandpass', 900, 200, .2, .5, { q: 2 }); tone('triangle', 1250, 850, .07, .14); } },
  stone(pan) { burst('bandpass', 3800, 1200, .05, .2, { pan }); }, hurt() { tone('sawtooth', 210, 90, .22, .16); burst('lowpass', 900, 120, .22, .6); }, step(r) { burst('lowpass', r ? 900 : 650, 130, .08, .16); burst('highpass', 3200, 5000, .06, .02); },
  boom(g = 1) { burst('lowpass', 1800, 45, 1.5, 1.2 * g, { rev: 1 }); tone('sine', 95, 24, .9, 1.2 * g); }, thunder() { burst('lowpass', 420, 40, 3.4, .55, { rev: 1, at: rnd(.4, 1.3) }); }, pickup() { tone('triangle', 520, 780, .09, .16); tone('triangle', 780, 1170, .13, .16, { at: .08 }); }, beat() { tone('sine', 62, 38, .13, .75); tone('sine', 56, 34, .13, .55, { at: .19 }); },
  wave() { for (const f of [55, 58, 82.5]) tone('sawtooth', f, f * .96, 2.2, .11, { rev: 1 }); }, over() { for (const f of [110, 104, 65]) tone('sawtooth', f, f * .5, 3, .13, { rev: 1 }); },
  roar(g, pan) { for (const k of [1, .5, 1.49]) tone('sawtooth', 96 * k, 38 * k, 1.5, .2 * g, { pan, rev: 1 }); burst('bandpass', 520, 180, 1.5, .9 * g, { pan, rev: 1, q: 1.6 }); this.groan(.45, .9 * g, pan, true); this.groan(.62, .7 * g, pan, true); },
  stomp(g, pan) { tone('sine', 74, 30, .22, .8 * g, { pan }); burst('lowpass', 420, 70, .2, .5 * g, { pan }); }, drum() { tone('sine', 88, 40, .3, .42, { rev: .5 }); burst('lowpass', 260, 60, .16, .28, { rev: .4 }); },
  groan(pitch, g, pan, angry) { // a rough voice: two detuned saws through moving formants
    if (!ac || g < .02) return; const t = ac.currentTime, d = angry ? rnd(.5, .8) : rnd(.9, 1.7), dst = chain(g, pan, .5), e = ac.createGain(); e.gain.setValueAtTime(.001, t); e.gain.linearRampToValueAtTime(1, t + d * .25); e.gain.exponentialRampToValueAtTime(.001, t + d); e.connect(dst); const f0 = rnd(62, 88) * pitch;
    for (const [F, q, a] of [[rnd(420, 620), 5, 1], [rnd(950, 1250), 7, .5], [2400, 6, .12]]) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(F * (angry ? 1.3 : .8), t); f.frequency.linearRampToValueAtTime(F * (angry ? .9 : 1.15), t + d); const k = ac.createGain(); k.gain.value = a; f.connect(k).connect(e); for (const m of [1, 1.013]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * m, t); o.frequency.linearRampToValueAtTime(f0 * m * (angry ? 1.6 : 1.18), t + d * .4); o.frequency.linearRampToValueAtTime(f0 * m * .75, t + d); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = rnd(19, 29); lg.gain.value = f0 * .22; l.connect(lg).connect(o.frequency); o.connect(f); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d); } }
    burst('bandpass', 700, 1100, d * .8, g * .25, { pan, q: 2 });
  },
};

const PITCH = { walker: 1, runner: 1.45, brute: .55, boss: .4 };
const side = at => at ? at[0] * .85 : 0;
export const sfx = {
  shot(id) { duck(id === 'shotgun' ? .35 : .55, id === 'shotgun' ? .3 : .16); const ok = id === 'rifle' ? play('rifle', 1.15, { vary: .035, rev: .55 }) : id === 'shotgun' ? play('shotgun', 1.7, { rev: 1 }) : play('pistol', 1.1, { rev: .6 }); if (!ok) return synth.shot(id); if (id !== 'shotgun' && Math.random() < .4) play('casing', .07, { delay: rnd(.35, .6), rev: .05, vary: .12 }); },
  pump() { play('pump', .4, { delay: .3, rev: .1 }) || (synth.click(.28, 1300), synth.click(.46, 1700)); },
  empty() { play('empty', .45, { rev: .05 }) || synth.empty(); }, draw() { this.stopReload(); play('draw', .3, { rev: .05 }) || synth.click(0, 1500); }, torch() { synth.click(0, 3000); },
  reload(id, time) { this.stopReload(); const b = buf['reload_' + id]; if (!b) { synth.click(.15, 1400); synth.click(time * .55, 1900); synth.click(time * .86, 2600); return; } const s = play('reload_' + id, .5, { rate: clamp(b[0].duration / (time * .95), .7, 1.4), vary: 0, rev: .08 }); if (s?.stop) reloading = s; },
  stopReload() { try { reloading?.stop(); } catch { } reloading = null; },
  hit(head) { play(head ? 'head' : 'body', head ? .6 : .42, { rev: .08, vary: .08 }) || synth.hit(head); }, stone(at) { play('stone', at ? .4 * clamp(1.1 - at[2] / 45, .2, 1) : .3, { at, vary: .12 }) || synth.stone(side(at)); },
  hurt() { play('hurt', .45, { rev: .08 }) || synth.hurt(); }, step(run) { play('step', run ? .24 : .15, { vary: .09, rev: .1, rate: run ? 1.08 : 1 }) || synth.step(run); }, beat() { play('heart', .8, { rev: 0, vary: 0 }) || synth.beat(); },
  boom(g = 1, at = 0) { duck(.2, .6); play('boom', 1.9 * g, { at, rev: .9 }) || synth.boom(g); }, slam(g = 1, at = 0) { duck(.4, .4); play('slam', 1.5 * g, { at, rev: .7 }) || synth.boom(g * .9); }, stomp(g, at) { play('stomp', .75 * g, { at, rev: .3 }) || synth.stomp(g, side(at)); },
  thunder() { play('thunder', rnd(.45, .7), { delay: rnd(.4, 1.3), rev: .2, vary: .1 }) || synth.thunder(); },
  pickup(kind) { play(kind === 'med' ? 'med' : 'ammo', .6, { rev: .05 }) || synth.pickup(); }, wave() { play('wave', .36, { vary: 0 }) || synth.wave(); }, clear() { play('clear', .34, { vary: 0 }); }, over() { this.stopReload(); play('over', .6, { vary: 0 }) || synth.over(); },
  drum() { synth.drum(); }, horn() { for (const [f, g] of [[87, .16], [110, .1], [174, .04]]) tone('triangle', f, f * .985, 4.5, g, { rev: 1, pan: .2 }); }, // a ship, far away
  roar(g, at) { play('boss_roar', .85 * g, { at, rev: .8 }) || synth.roar(g, side(at)); },
  // what: idle, atk or die
  voice(what, type, g, at) {
    g *= type === 'boss' ? .75 : .62; const N = { walker: ['walker', 'walker_atk'], runner: ['runner', 'runner'], brute: ['brute', 'brute'], boss: ['brute', 'boss_atk'] }[type], big = type === 'boss' ? .8 : type === 'brute' ? .92 : type === 'runner' ? 1.08 : 1;
    if (what === 'die') { if (type === 'boss') play('boss_die', .9, { at, rev: .8, vary: 0 }); else play('die', g, { at, rate: type === 'brute' ? .78 : big, vary: .1, rev: .2 }); return; }
    play(N[what === 'atk' ? 1 : 0], g, { at, rate: big * (what === 'atk' && type === 'runner' ? 1.12 : 1), vary: .09, rev: .22, voice: what === 'idle' }) || synth.groan(PITCH[type] * rnd(.85, 1.15), g, side(at), what === 'atk' || type === 'runner');
  },
};
