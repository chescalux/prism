// The sound of the room. Everything is generated here: there are no audio files. Tuned to A = 432 Hz.
const A = 432, SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], note = (i, oct = 0) => A * SCALE[((i % 5) + 5) % 5] * 2 ** (Math.floor(i / 5) + oct);
export function build(ctx) {
  const t0 = ctx.currentTime, out = ctx.createGain(), lim = ctx.createDynamicsCompressor(), wet = ctx.createConvolver(), send = ctx.createGain(); lim.threshold.value = -14; lim.ratio.value = 8; lim.attack.value = .004; out.gain.value = 0; out.connect(lim).connect(ctx.destination);
  const len = ctx.sampleRate * 4.2 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * k); d[i] = lp * (1 - k) ** 3.2; } } wet.buffer = ir; send.gain.value = .55; send.connect(wet).connect(out);
  const nz = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nz.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const osc = (f, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }, gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, pan = v => { const p = ctx.createStereoPanner(); p.pan.value = v; return p; };
  const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f, t, peak, a, d, p = 0, type = 'sine', dry = .6) { const o = osc(f, type), g = gain(0), q = pan(p), s = gain(dry); env(g, t, peak, a, d); o.connect(g).connect(q); q.connect(s).connect(out); q.connect(send); o.start(t); o.stop(t + a + d + .05); return o; }
  function noise(t, dur, peak, f0, f1, Q = 1, type = 'bandpass', p = 0) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = gain(0), q = pan(p); s.buffer = nz; s.loop = true; b.type = type; b.Q.value = Q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, peak, dur * .35, dur * .65); s.connect(b).connect(g).connect(q); q.connect(out); q.connect(send); s.start(t, Math.random()); s.stop(t + dur + .1); }
  // the bed: 108, 216, 324 and 432 Hz. Left and right sit 5 Hz apart, which makes the slow pulse
  const bed = gain(0), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = .8; bed.connect(lp); lp.connect(out); lp.connect(send); bed.gain.setValueAtTime(.0001, t0); bed.gain.exponentialRampToValueAtTime(1, t0 + 5);
  [[108, .13], [216, .1], [324, .05], [432, .055], [540, .022]].forEach(([f, v], i) => { for (const s of [-1, 1]) { const o = osc(f + s * (i ? 2.5 : .25), i % 2 ? 'triangle' : 'sine'), g = gain(v), q = pan(s * .7), l = osc(.03 + i * .017), lg = gain(v * .45); l.connect(lg).connect(g.gain); o.connect(g).connect(q).connect(bed); o.start(t0); l.start(t0); } });
  const sweep = osc(.045), sg = gain(330); sweep.connect(sg).connect(lp.frequency); sweep.start(t0);
  let next = t0 + 3, step = 2;
  return {
    volume(v, s = .8) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v, ctx.currentTime, s / 3); },
    /** keep the slow melody a few seconds ahead */
    tend(now = ctx.currentTime) { while (next < now + 6) { step += [-2, -1, 1, 2, 3][Math.random() * 5 | 0]; step = Math.max(-1, Math.min(8, step)); const p = Math.random() * 1.2 - .6; tone(note(step), next, .045, 1.1, 4.6, p, 'sine', .35); if (Math.random() < .4) tone(note(step + 5), next + .5, .012, .02, 3.4, -p, 'triangle', .3); next += 2.6 + Math.random() * 3.2; } },
    /** the vault, in step with vault.js */
    vault(t = ctx.currentTime) { for (let i = 0; i < 14; i++) { const u = t + .1 + 1.35 * (i / 14) ** 1.25; noise(u, .05, .3, 2600 + i * 90, 1900, 6, 'bandpass', (i % 2 ? .3 : -.3)); } [0, 1, 2, 3, 4].forEach(i => { tone(note(i), t + .3 + i * .22, .075, .5, 1.7, i * .3 - .6, 'triangle', .4); const u = t + 1.3 + i * .07; for (const s of [-1, 1]) { tone(74 + i * 3, u, .24, .004, .3, s * .6); noise(u, .07, .3, 900, 260, 1.2, 'bandpass', s * .6); } }); const o = tone(46, t + 1.7, .34, .5, 1.9); o.frequency.setValueAtTime(58, t + 1.7); o.frequency.exponentialRampToValueAtTime(34, t + 4); noise(t + 1.75, 2.3, .1, 190, 1500, .7); [0, 2, 3, 5].forEach((n, i) => tone(note(n, -1), t + 3.5 + i * .06, .07, .7, 4.5, i * .3 - .45, 'sine', .45)); },
    tick() { tone(1728, ctx.currentTime, .016, .003, .07, 0, 'sine', .8); }, press() { const t = ctx.currentTime; tone(864, t, .03, .004, .16); tone(1296, t + .045, .02, .004, .24); },
    /** arriving somewhere: one note for each place */
    arrive(i) { const t = ctx.currentTime; tone(note(i, -1), t, .06, .25, 2.4, 0, 'sine', .4); tone(note(i), t + .08, .022, .3, 2.6, .3, 'triangle', .3); noise(t, .9, .018, 500, 1700, .8); },
    /** a new result on the table: the notes rise if it went up, and fall if it went down */
    result(up) { const t = ctx.currentTime, n = up ? [0, 2, 3] : [3, 2, 0]; n.forEach((k, i) => tone(note(k), t + i * .075, .03, .006, .5, i * .25 - .25, 'triangle', .5)); },
  };
}
export function sound() {
  let ctx = null, s = null, on = false, timer = 0, watch = null; const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  const set = v => { on = v; watch?.(on); }, api = {
    get on() { return on; }, available: !!Ctx, changed(f) { watch = f; },
    start(fade = 1.6) { if (!Ctx) return; if (!ctx) { ctx = new Ctx(); s = build(ctx); } ctx.resume(); s.volume(.62, fade); clearInterval(timer); timer = setInterval(() => ctx.state === 'running' && s.tend(), 1500); s.tend(); set(true); },
    stop() { if (!ctx) return; s.volume(0, .5); clearInterval(timer); setTimeout(() => on || ctx.suspend(), 900); set(false); },
    play(k, ...a) { if (on) s[k](...a); },
  }; document.addEventListener('visibilitychange', () => { if (!ctx || !on) return; document.hidden ? ctx.suspend() : ctx.resume(); }); return api;
}
