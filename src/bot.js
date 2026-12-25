// A simple player used by the tests: get behind a sheep, push it at its moon, hop it over fences.
export class Bot {
  constructor(sim, { skill = 1, seed = 1 } = {}) { this.sim = sim; this.skill = skill; this.t = 0; this.target = null; this.mode = 'go'; this.r = seed; this.stuck = 0; this.tapT = 0; }
  rnd() { this.r = (this.r * 16807) % 2147483647; return this.r / 2147483647; }
  goal(s) {
    for (const [x, z] of this.sim.level.way || []) if (s.x < x) return { x: x + 0.4, z, r: 0 };
    let best = null, bd = 1e9;
    for (const m of this.sim.moons) if (!s.color || !m.color || m.color === s.color) { const d = Math.hypot(m.x - s.x, m.z - s.z); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  blocked(ax, az, bx, bz) {
    for (const f of this.sim.fences) {
      const c = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
      if (c(ax, az, bx, bz, f.ax, f.az) * c(ax, az, bx, bz, f.bx, f.bz) < 0 && c(f.ax, f.az, f.bx, f.bz, ax, az) * c(f.ax, f.az, f.bx, f.bz, bx, bz) < 0) return true;
    }
    return false;
  }
  // steer round a sewn-on button instead of bouncing off it
  detour(s, ux, uz) {
    for (const deg of [0, 30, -30, 55, -55, 80, -80]) {
      const a = (deg * Math.PI) / 180, vx = ux * Math.cos(a) - uz * Math.sin(a), vz = ux * Math.sin(a) + uz * Math.cos(a);
      const ex = s.x + vx * 2.6, ez = s.z + vz * 2.6;
      if (ez < -4.2 || ez > 4.2 || ex < -7.2) continue;
      if (!this.sim.buttons.some((b) => { const t = Math.max(0, Math.min(2.6, (b.x - s.x) * vx + (b.z - s.z) * vz)); return Math.hypot(s.x + vx * t - b.x, s.z + vz * t - b.z) < b.r + s.r + 0.05; })) return [vx, vz];
    }
    return [ux, uz];
  }
  update() {
    const { sim } = this, h = sim.hill;
    if (sim.over) { sim.press(false); return; }
    let s = this.target;
    if (!s || s.state !== 'live' || s.dropping || (this.t += 1 / 60) > 5) {
      this.t = 0; let bd = 1e9; s = null;
      for (const q of sim.flock) if (q.state === 'live' && q.kind !== 'wolf' && !q.dropping) {
        const g = this.goal(q), d = Math.hypot(g.x - q.x, g.z - q.z) + this.rnd() * 2; if (d < bd) { bd = d; s = q; }
      }
      this.target = s;
    }
    if (!s) { sim.press(false); return; }
    const g = this.goal(s), dx = g.x - s.x, dz = g.z - s.z, d = Math.hypot(dx, dz) || 1;
    const [ux, uz] = this.sim.buttons.length && d > 1.6 ? this.detour(s, dx / d, dz / d) : [dx / d, dz / d];
    const sp = Math.hypot(s.vx, s.vz), toward = (s.vx * ux + s.vz * uz) > 0.75 * sp;
    const err = (1 - this.skill) * 0.9;
    const near = this.blocked(s.x, s.z, s.x + ux * 2.4, s.z + uz * 2.4);
    if (s.air) { sim.press(false); return; }
    if (sp > 1.4 && toward && !near) { sim.press(false); return; } // let it roll
    const back = near ? 0.85 : 1.25;
    const px = s.x - ux * back + (this.rnd() - 0.5) * err, pz = s.z - uz * back + (this.rnd() - 0.5) * err;
    const off = Math.hypot(h.x - px, h.z - pz);
    if (off > 0.35) { sim.press(false); sim.aim(px, pz); return; }
    if (near) { sim.press(false); sim.hop(); return; }
    sim.press(true); sim.aim(px + ux * 0.5, pz + uz * 0.5);
  }
}
