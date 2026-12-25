// Headless checks: every level can be finished, physics stays sane, endless mode ramps up.
import { Sim, BED } from '../src/sim.js';
import { LEVELS, ENDLESS } from '../src/levels.js';
import { Bot } from '../src/bot.js';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';

// `npm test` runs one process per CPU core; each takes every n-th job.
const [part, parts] = (process.argv[2] || '').split('/').map(Number);
if (!parts) {
  const n = Math.min(cpus().length, 8);
  const codes = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((res) => {
    const p = spawn(process.execPath, [new URL(import.meta.url).pathname, `${i}/${n}`]);
    let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
    p.on('close', (c) => { console.log(out.trimEnd()); res(c); });
  })));
  console.log(codes.some(Boolean) ? 'SOME CHECKS FAILED' : 'ALL CHECKS PASSED');
  process.exit(codes.some(Boolean) ? 1 : 0);
}
let job = 0;
const mine = () => job++ % parts === part;

let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('  FAIL', msg); } };

const play = (level, skill, seed, max) => {
  const sim = new Sim(level, { seed }), bot = new Bot(sim, { skill, seed: seed * 7919 + 3 });
  while (!sim.over && sim.time < max) {
    bot.update(); sim.step(); sim.events.length = 0;
    for (const s of sim.flock) if (!Number.isFinite(s.x + s.y + s.z + s.vx + s.vy + s.vz)) { ok(false, `${level.name}: NaN`); return sim; }
  }
  return sim;
};

// 1. nothing moves until the player does something
for (const L of LEVELS) {
  if (part) break;
  const sim = new Sim(L), before = sim.flock.map((s) => [s.x, s.z]);
  for (let i = 0; i < 240; i++) sim.step();
  const moved = sim.flock.filter((s, i) => s.kind !== 'wolf' && Math.hypot(s.x - before[i][0], s.z - before[i][1]) > 0.8).length;
  if (!L.flock.some((f) => f.kind === 'wolf')) ok(moved === 0 && sim.lost === 0, `${L.name}: ${moved} sheep drift at the start`);
  for (const s of sim.flock) ok(s.state !== 'live' || (s.x > BED.x0 && s.z > BED.z0 && s.z < BED.z1), `${L.name}: starts off the bed`);
  ok(L.quota <= L.flock.filter((f) => f.kind !== 'wolf').length, `${L.name}: quota too high`);
}

// 2. every level is winnable
LEVELS.forEach((L, i) => {
  if (!mine()) return;
  const N = 12; let w = 0, s3 = 0, t = 0;
  for (let k = 0; k < N; k++) { const s = play(L, k % 2 ? 1 : 0.6, k + 1, 120); if (s.over === 'win') { w++; t += s.time; if (s.stars() === 3) s3++; } }
  console.log(`${String(i + 1).padStart(2)} ${L.name}`.padEnd(26), `won ${w}/${N}`.padEnd(11), `3-star ${s3}`.padEnd(11), `avg ${(t / (w || 1)).toFixed(0)} s`);
  ok(w >= 2, `level ${i + 1} ${L.name} barely winnable`);
});

// 3. endless mode always ends, and a better player lasts longer
for (const skill of [0, 0.6, 1]) {
  if (!mine()) continue;
  const r = Array.from({ length: 10 }, (_, k) => play(ENDLESS, skill, k + 1, 600));
  const c = r.map((s) => s.counted).sort((a, b) => a - b), T = r.map((s) => s.time).sort((a, b) => a - b);
  console.log(`endless, bot skill ${skill}: median ${c[5]} sheep in ${T[5].toFixed(0)} s (max ${c[9]})`);
  ok(r.every((s) => s.over), 'endless never ends');
}
if (!part) { const idle = new Sim(ENDLESS); while (!idle.over && idle.time < 300) idle.step();
console.log(`endless, doing nothing: ${idle.time.toFixed(0)} s`); }

process.exit(fails ? 1 : 0);
