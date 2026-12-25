// Every sound is synthesised here, so there are no audio files to load or license.
let ctx = null, master, sfx, mus, noiseBuf, rustle, timer = 0;
const st = { sound: true, music: true, portalMute: false, hidden: false };
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export const audio = {
  unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; master.connect(comp).connect(ctx.destination);
      sfx = ctx.createGain(); mus = ctx.createGain(); sfx.gain.value = 0.9; mus.gain.value = 0.34;
      const wet = ctx.createDelay(0.6), fb = ctx.createGain(), wg = ctx.createGain(); wet.delayTime.value = 0.31; fb.gain.value = 0.3; wg.gain.value = 0.3; mus.connect(master); mus.connect(wet); wet.connect(fb).connect(wet); wet.connect(wg).connect(master); sfx.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6; rustle = ctx.createGain(); rustle.gain.value = 0; src.connect(bp).connect(rustle).connect(sfx); src.start();
      this.apply(); nextT = ctx.currentTime + 0.2; clearInterval(timer); timer = setInterval(schedule, 120);
    }
    if (ctx.state !== 'running') ctx.resume();
  },
  set(k, v) { st[k] = v; this.apply(); },
  apply() { if (!ctx) return; const on = !st.portalMute && !st.hidden, t = ctx.currentTime; master.gain.setTargetAtTime(on ? 0.85 : 0, t, 0.02); sfx.gain.setTargetAtTime(st.sound ? 0.9 : 0, t, 0.02); mus.gain.setTargetAtTime(st.music ? 0.34 : 0, t, 0.05); },
  rustle(v) { if (rustle) rustle.gain.setTargetAtTime(Math.min(0.07, v * 0.008), ctx.currentTime, 0.05); },
  hop(n) { sweep('sine', 150, n ? 520 : 330, 0.2, 0.4); sweep('triangle', 90, 260, 0.13, 0.25); },
  baa(kind = 'sheep') { baa(kind === 'lamb' ? 1.55 : kind === 'ram' ? 0.6 : 0.95 + Math.random() * 0.2); },
  count(n) { const s = [0, 2, 4, 7, 9][(n - 1) % 5] + 12 * Math.min(2, Math.floor((n - 1) / 5)); bell(midi(72 + s), 0.34); bell(midi(76 + s), 0.16, 0.05); sweep('sine', 420, 900, 0.18, 0.08, 0.02); },
  fence(v) { knock(330, Math.min(0.3, v * 0.05)); knock(520, Math.min(0.2, v * 0.03), 0.02); },
  bonk(v) { sweep('sine', 210, 130, 0.09, Math.min(0.22, v * 0.035)); },
  button() { sweep('sine', 380, 780, 0.12, 0.3); bell(1250, 0.1); },
  land(big) { sweep('sine', big ? 110 : 170, 60, 0.13, big ? 0.4 : 0.2); hiss(700, 0.08, 0.07); },
  lost() { sweep('sine', 880, 190, 0.75, 0.22); setTimeout(() => ctx && baa(1.25), 90); },
  gasp() { hiss(1700, 0.16, 0.22); sweep('triangle', 300, 560, 0.16, 0.12); },
  wolf() { const t = ctx?.currentTime; if (!t) return; for (let i = 0; i < 3; i++) sweep('sawtooth', 130, 95, 0.09, 0.13, i * 0.1); },
  reject() { sweep('square', 220, 160, 0.1, 0.07); sweep('square', 185, 130, 0.14, 0.07, 0.11); },
  star(i) { bell(midi(79 + i * 4), 0.3); bell(midi(91 + i * 4), 0.12, 0.04); },
  win() { [60, 64, 67, 72, 76].forEach((n, i) => bell(midi(n + 12), 0.22, i * 0.11)); },
  lose() { [67, 64, 60, 55].forEach((n, i) => bell(midi(n), 0.24, i * 0.2)); },
  click() { knock(620, 0.16); },
  unlock2() { [72, 79, 84, 88].forEach((n, i) => bell(midi(n), 0.25, i * 0.08)); },
};

function env(g, a, dur, t) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, a), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function sweep(type, f0, f1, dur, a, delay = 0) { if (!ctx) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8); env(g, a, dur, t); o.connect(g).connect(sfx); o.start(t); o.stop(t + dur + 0.05); }
function bell(f, a, delay = 0, out = sfx, when = null, len = 1.3) { if (!ctx) return; const t = when ?? ctx.currentTime + delay; for (const [m, k, d] of [[1, 1, 1], [2.005, 0.35, 0.6], [4.1, 0.16, 0.25]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m; env(g, a * k, len * d, t); o.connect(g).connect(out); o.start(t); o.stop(t + len * d + 0.05); } }
function hiss(f, a, dur) { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; env(g, a, dur, t); s.connect(b).connect(g).connect(sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
function knock(f, a, delay = 0) { sweep('triangle', f, f * 0.6, 0.07, a, delay); }
let lastBaa = 0;
function baa(p) {
  if (!ctx || ctx.currentTime - lastBaa < 0.09) return; lastBaa = ctx.currentTime;
  const t = ctx.currentTime, dur = 0.36 + Math.random() * 0.16, o = ctx.createOscillator(), g = ctx.createGain(), trem = ctx.createOscillator(), tg = ctx.createGain(), out = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(265 * p, t); o.frequency.linearRampToValueAtTime(300 * p, t + 0.08); o.frequency.linearRampToValueAtTime(235 * p, t + dur);
  trem.frequency.value = 19 + Math.random() * 5; tg.gain.value = 0.45; g.gain.value = 0.55; trem.connect(tg).connect(g.gain); o.connect(g);
  for (const [f, k, q] of [[760, 1, 5], [1500, 0.6, 7], [2600, 0.25, 8]]) { const b = ctx.createBiquadFilter(), bg = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f * Math.sqrt(p); b.Q.value = q; bg.gain.value = k; g.connect(b).connect(bg).connect(out); }
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.42, t + 0.05); out.gain.setValueAtTime(0.42, t + dur * 0.7); out.gain.exponentialRampToValueAtTime(0.0001, t + dur); out.connect(sfx); o.start(t); trem.start(t); o.stop(t + dur + 0.05); trem.stop(t + dur + 0.05);
}

// ---- a wandering music-box lullaby in 3/4 ----
let nextT = 0, beat = 0, note = 2, motif = [];
const CH = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59], [48, 55, 64], [40, 47, 55], [41, 48, 57], [43, 50, 62]], SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  while (nextT < ctx.currentTime + 0.35) {
    const bar = Math.floor(beat / 6), b = beat % 6, ch = CH[bar % CH.length];
    if (b === 0) bell(midi(ch[0]), 0.32, 0, mus, nextT, 2.4);
    if (b === 2 || b === 4) bell(midi(ch[b === 2 ? 1 : 2]), 0.14, 0, mus, nextT, 1.6);
    if (bar % 4 < 2) { if (b % 2 === 0 || Math.random() < 0.22) { note = Math.max(0, Math.min(SCALE.length - 1, note + [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0])); motif[beat % 12] = note; if (Math.random() < 0.88) bell(midi(SCALE[note] + 12), 0.2, 0, mus, nextT, 1.5); } else motif[beat % 12] = null; }
    else if (motif[beat % 12] != null && !(bar % 4 === 3 && b > 2)) bell(midi(SCALE[motif[beat % 12]] + 12), 0.18, 0, mus, nextT, 1.5);
    beat++; nextT += 0.3;
  }
  if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.1;
}
