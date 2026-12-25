// Pure game simulation: the quilt height field, the hill, the flock, fences and scoring.
// No rendering and no DOM in here, so it also runs headless in tools/test-sim.mjs.

export const BED = { x0: -8, x1: 8, z0: -5, z1: 5 };
export const CELL = 0.125;
export const NX = Math.round((BED.x1 - BED.x0) / CELL) + 1;
export const NZ = Math.round((BED.z1 - BED.z0) / CELL) + 1;
export const FENCE_H = 0.62;
export const STEP = 1 / 60;

const G = 18;            // slope acceleration
const G_AIR = 20;        // falling acceleration
const HILL_LOW = 0.2, HILL_HIGH = 1.45;
const R_LOW = 1.55, R_HIGH = 2.15;
const SNEAK_SPEED = 14, HILL_SPEED = 7.5; // a raised hill is slower, so it sweeps sheep along instead of slipping under them
const SWEEP = 2.6;       // extra push from the leading side of a moving hill
const HOP_RADIUS = 2.75;
const HOP_COOLDOWN = 0.5;
const PILLOW_X = 7.55;   // the pillow end of the bed is a soft wall, not an edge

// r: radius, m: mass, muS: slope needed to start rolling, muK: rolling friction, hop: bounce strength
export const KINDS = {
  sheep: { r: 0.44, m: 1.0, muS: 0.23, muK: 0.14, drag: 0.75, hop: 1.0, slope: 1.0 },
  lamb:  { r: 0.31, m: 0.45, muS: 0.21, muK: 0.09, drag: 0.55, hop: 1.12, slope: 1.05 },
  ram:   { r: 0.66, m: 3.2, muS: 0.26, muK: 0.2, drag: 0.8, hop: 0.86, slope: 0.85 },
  gold:  { r: 0.44, m: 1.0, muS: 0.23, muK: 0.12, drag: 0.65, hop: 1.05, slope: 1.0 },
  wolf:  { r: 0.5, m: 1.6, muS: 0.24, muK: 0.15, drag: 0.8, hop: 0.95, slope: 0.95 },
};

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const bump = (d, r) => { if (d >= r) return 0; const c = Math.cos((Math.PI * d) / (2 * r)); return c * c; };

export class Sim {
  constructor(level, opts = {}) {
    this.level = level;
    this.rand = rng(opts.seed ?? 7);
    this.time = 0;
    this.events = [];
    this.flock = [];
    this.nextId = 1;
    this.fences = [];
    for (const line of level.fences || [])
      for (let i = 0; i + 1 < line.length; i++)
        this.fences.push({ ax: line[i][0], az: line[i][1], bx: line[i + 1][0], bz: line[i + 1][1] });
    this.buttons = (level.buttons || []).map(([x, z, r = 0.55]) => ({ x, z, r, hit: 0 }));
    this.moons = (level.moons || []).map(([x, z, r, color = 0]) => ({ x, z, r, color, glow: 0 }));
    this.mounds = level.mounds || [];
    const [hx, hz] = level.hill || [-5, 0];
    this.hill = { x: hx, z: hz, tx: hx, tz: hz, vx: 0, vz: 0, up: false, raise: 0, height: 0, radius: R_LOW, hopT: 9, cool: 0, heading: 0 };

    this.S = new Float32Array(NX * NZ);
    this.H = new Float32Array(NX * NZ);
    this.buildStatic();
    this.H.set(this.S);

    for (const s of level.flock || []) this.add(s.kind || 'sheep', s.x, s.z, s.color || 0);
    this.total = this.flock.filter((s) => s.kind !== 'wolf').length;
    this.quota = level.quota ?? this.total;
    this.counted = 0;
    this.lost = 0;
    this.combo = 0;
    this.comboT = 0;
    this.over = null; // 'win' | 'lose'
    this.endless = level.endless ? { meter: 0.75, spawnT: 0.4, sinceMove: 0, wolfT: 24, goldT: 16, best: 0 } : null;
  }

  // ---- height field ---------------------------------------------------------------------------
  buildStatic() {
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = BED.x0 + i * CELL, z = BED.z0 + j * CELL;
      let h = 0;
      for (const m of this.mounds) h += m.a * bump(Math.hypot(x - m.x, z - m.z), m.r);
      // A puffy hem along the open edges stops slow rollers from slipping off.
      const e = Math.min(x - BED.x0, z - BED.z0, BED.z1 - z);
      if (e < 0.7) h += 0.22 * Math.sin((clamp(e, 0, 0.7) / 0.7) * Math.PI);
      this.S[j * NX + i] = h;
    }
  }

  updateField(dt) {
    const { hill, S, H } = this;
    const A = hill.height, R = hill.radius;
    const up = 1 - Math.exp(-34 * dt), down = 1 - Math.exp(-13 * dt);
    const iR = Math.PI / (2 * R), R2 = R * R;
    for (let j = 0, k = 0; j < NZ; j++) {
      const dz = BED.z0 + j * CELL - hill.z, dz2 = dz * dz;
      for (let i = 0; i < NX; i++, k++) {
        let t = S[k];
        if (dz2 < R2) {
          const dx = BED.x0 + i * CELL - hill.x, d2 = dx * dx + dz2;
          if (d2 < R2) { const c = Math.cos(Math.sqrt(d2) * iR); t += A * c * c; }
        }
        const diff = t - H[k];
        H[k] += diff * (diff > 0 ? up : down);
      }
    }
  }

  heightAt(x, z) {
    const fx = clamp((x - BED.x0) / CELL, 0, NX - 1.001), fz = clamp((z - BED.z0) / CELL, 0, NZ - 1.001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i, H = this.H;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
  }

  // ---- input ----------------------------------------------------------------------------------
  aim(x, z) {
    this.hill.tx = clamp(x, BED.x0 + 0.35, 7.7);
    this.hill.tz = clamp(z, BED.z0 + 0.35, BED.z1 - 0.35);
  }
  // Dive under the quilt and come up somewhere else (used when a finger lands far from the hill).
  relocate(x, z) {
    this.aim(x, z);
    const h = this.hill;
    h.x = h.tx; h.z = h.tz; h.vx = h.vz = 0; h.raise = 0;
  }
  press(on) { this.hill.up = on; }
  hop() {
    const h = this.hill;
    if (h.cool > 0 || this.over) return false;
    h.cool = HOP_COOLDOWN; h.hopT = 0;
    let n = 0;
    for (const s of this.flock) {
      if (s.state !== 'live') continue;
      const dx = s.x - h.x, dz = s.z - h.z, d = Math.hypot(dx, dz);
      if (d > HOP_RADIUS || s.y - this.heightAt(s.x, s.z) > 0.6) continue;
      const k = 1 - (d / HOP_RADIUS) ** 2, K = KINDS[s.kind];
      const ang = d > 0.06 ? Math.atan2(dz, dx) : this.rand() * Math.PI * 2;
      const hs = K.hop * 5 * Math.pow(k, 1.6) * Math.min(1, 0.25 + d / 0.6);
      s.vx = s.vx * 0.4 + Math.cos(ang) * hs;
      s.vz = s.vz * 0.4 + Math.sin(ang) * hs;
      s.vy = K.hop * 7.4 * (0.35 + 0.65 * k);
      s.air = true; s.y += 0.02; s.calm = 0;
      n++;
    }
    this.emit('hop', { x: h.x, z: h.z, n });
    return true;
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  add(kind, x, z, color = 0, y = null) {
    const K = KINDS[kind];
    const s = {
      id: this.nextId++, kind, color, x, z, y: y ?? this.heightAt(x, z), vx: 0, vy: 0, vz: 0,
      r: K.r, m: K.m, air: y != null, state: 'live', t: 0, calm: 1, face: Math.PI / 2 + (this.rand() - 0.5) * 2, boo: 0, dropping: y != null,
    };
    this.flock.push(s);
    return s;
  }

  // ---- stepping -------------------------------------------------------------------------------
  step(dt = STEP) {
    this.time += dt;
    this.stepHill(dt);
    this.updateField(dt);
    this.stepFlock(dt / 2);
    this.stepFlock(dt / 2);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    for (const b of this.buttons) b.hit = Math.max(0, b.hit - dt * 4);
    for (const m of this.moons) m.glow = Math.max(0, m.glow - dt * 1.6);
    if (!this.over) { if (this.endless) this.stepEndless(dt); else this.checkLevel(); }
    this.flock = this.flock.filter((s) => s.state !== 'gone');
  }

  stepHill(dt) {
    const h = this.hill;
    h.cool = Math.max(0, h.cool - dt);
    h.hopT += dt;
    const dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz);
    const want = Math.min(SNEAK_SPEED + (HILL_SPEED - SNEAK_SPEED) * Math.min(1, h.raise * 1.3), d * 16);
    const k = 1 - Math.exp(-22 * dt);
    const wx = d > 1e-4 ? (dx / d) * want : 0, wz = d > 1e-4 ? (dz / d) * want : 0;
    h.vx += (wx - h.vx) * k; h.vz += (wz - h.vz) * k;
    const mv = Math.hypot(h.vx, h.vz) * dt, f = mv > d && mv > 0 ? d / mv : 1;
    h.x += h.vx * dt * f; h.z += h.vz * dt * f;
    if (Math.hypot(h.vx, h.vz) > 0.6) {
      const a = Math.atan2(h.vz, h.vx);
      const da = Math.atan2(Math.sin(a - h.heading), Math.cos(a - h.heading));
      h.heading += da * (1 - Math.exp(-9 * dt));
    }
    h.raise += ((h.up ? 1 : 0) - h.raise) * (1 - Math.exp((h.up ? -17 : -12) * dt));
    let A = HILL_LOW + (HILL_HIGH - HILL_LOW) * h.raise;
    if (h.hopT < 0.34) A += 1.05 * Math.sin((h.hopT / 0.34) * Math.PI);
    h.height = A;
    h.radius = R_LOW + (R_HIGH - R_LOW) * Math.max(h.raise, h.hopT < 0.34 ? 0.8 : 0);
  }

  stepFlock(dt) {
    const fl = this.flock;
    for (const s of fl) {
      const K = KINDS[s.kind];
      s.t += dt;
      if (s.state === 'falling') {
        s.vy -= G_AIR * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        if (s.y < -9) s.state = 'gone';
        continue;
      }
      if (s.state === 'counted') { if (s.t > 1.6) s.state = 'gone'; continue; }

      if (s.air) {
        s.vy -= G_AIR * dt;
        if (s.dropping && s.vy < -5) s.vy = -5;
        // sheep are a little shy of the edge while in the air, which forgives sloppy hops
        if (s.kind !== 'wolf') { const shy = Math.exp(-5 * dt); if (Math.abs(s.z) > 3.9 && s.z * s.vz > 0) s.vz *= shy; if (s.x < -6.9 && s.vx < 0) s.vx *= shy; }
        s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt;
        const off = this.offBed(s);
        const g = this.heightAt(s.x, s.z);
        if (off) { if (s.y < 0.1) this.tip(s); }
        else if (s.y <= g) {
          s.y = g;
          if (s.vy > 0) { /* the rising hill is still carrying it: keep the launch speed */ }
          else if (s.vy < -3.2) { s.vy *= -0.32; s.vx *= 0.8; s.vz *= 0.8; this.emit('land', { x: s.x, z: s.z, kind: s.kind, drop: s.dropping }); s.dropping = false; }
          else { s.vy = 0; s.air = false; s.dropping = false; }
        }
      } else {
        const e = 0.16;
        const gx = (this.heightAt(s.x + e, s.z) - this.heightAt(s.x - e, s.z)) / (2 * e);
        const gz = (this.heightAt(s.x, s.z + e) - this.heightAt(s.x, s.z - e)) / (2 * e);
        const slope = Math.hypot(gx, gz);
        let sp = Math.hypot(s.vx, s.vz);
        if (sp < 0.12 && slope < K.muS) { s.vx = s.vz = 0; sp = 0; }
        else {
          const dx = s.x - this.hill.x, dz = s.z - this.hill.z, onHill = this.hill.raise > 0.3 && dx * dx + dz * dz < this.hill.radius ** 2;
          const rise = onHill ? Math.max(0, -(this.hill.vx * gx + this.hill.vz * gz)) : 0;
          const f = (-G * K.slope) / (1 + slope * slope) - rise * SWEEP;
          s.vx += gx * f * dt; s.vz += gz * f * dt;
          sp = Math.hypot(s.vx, s.vz);
          const loss = K.muK * G * dt + sp * K.drag * dt;
          const ns = Math.max(0, sp - loss);
          if (sp > 0) { s.vx *= ns / sp; s.vz *= ns / sp; }
          if (ns > 13) { s.vx *= 13 / ns; s.vz *= 13 / ns; }
          sp = ns;
        }
        s.x += s.vx * dt; s.z += s.vz * dt;
        s.calm = sp < 0.5 && slope < 0.4 ? s.calm + dt : 0;
        if (s.kind === 'wolf') this.stepWolf(s, dt);
        if (this.offBed(s)) this.tip(s); else s.y = this.heightAt(s.x, s.z);
      }
      if (s.state !== 'live') continue;
      if (s.x > PILLOW_X - s.r) { s.x = PILLOW_X - s.r; if (s.vx > 0) s.vx *= -0.4; }
      this.collideStatic(s);
      this.checkMoons(s);
    }
    // sheep against sheep
    for (let i = 0; i < fl.length; i++) {
      const a = fl[i]; if (a.state !== 'live') continue;
      for (let j = i + 1; j < fl.length; j++) {
        const b = fl[j]; if (b.state !== 'live') continue;
        const dx = b.x - a.x, dz = b.z - a.z, R = a.r + b.r;
        if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
        const d2 = dx * dx + dz * dz; if (d2 >= R * R || Math.abs(a.y - b.y) > R * 0.9) continue;
        const d = Math.sqrt(d2) || 1e-3, nx = dx / d, nz = dz / d, pen = R - d, im = 1 / a.m + 1 / b.m;
        a.x -= (nx * pen) / a.m / im; a.z -= (nz * pen) / a.m / im;
        b.x += (nx * pen) / b.m / im; b.z += (nz * pen) / b.m / im;
        const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rv < 0) {
          const J = (-(1.45) * rv) / im;
          a.vx -= (J * nx) / a.m; a.vz -= (J * nz) / a.m; b.vx += (J * nx) / b.m; b.vz += (J * nz) / b.m;
          if (rv < -1.6) this.emit('bonk', { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, v: -rv });
        }
        if (a.kind === 'wolf' && b.kind !== 'wolf') this.boo(a, b, nx, nz);
        else if (b.kind === 'wolf' && a.kind !== 'wolf') this.boo(b, a, -nx, -nz);
      }
    }
  }

  offBed(s) { return s.x < BED.x0 - 0.05 || s.z < BED.z0 - 0.05 || s.z > BED.z1 + 0.05; }

  tip(s) {
    s.state = 'falling'; s.t = 0; s.vy = Math.min(s.vy, 0);
    const sp = Math.hypot(s.vx, s.vz); if (sp < 1.6) { const k = 1.6 / (sp || 1); s.vx = sp ? s.vx * k : -1.6; s.vz *= sp ? k : 1; }
    if (s.kind === 'wolf') { this.emit('wolfout', { x: s.x, z: s.z, id: s.id }); if (this.endless) this.endless.meter = Math.min(1, this.endless.meter + 0.12); return; }
    if (this.over) return;
    this.lost++;
    this.combo = 0;
    if (this.endless) this.endless.meter -= 0.14;
    this.emit('lost', { x: s.x, z: s.z, id: s.id });
  }

  collideStatic(s) {
    const g = this.heightAt(s.x, s.z), lift = s.y - g;
    // on the way up a hopping sheep tucks its legs and only just needs to clear the fence
    if (lift < (s.air && s.vy > 0 ? 0.12 : FENCE_H)) for (const f of this.fences) {
      const ex = f.bx - f.ax, ez = f.bz - f.az, L2 = ex * ex + ez * ez;
      const t = clamp(((s.x - f.ax) * ex + (s.z - f.az) * ez) / L2, 0, 1);
      const dx = s.x - (f.ax + ex * t), dz = s.z - (f.az + ez * t), d2 = dx * dx + dz * dz, R = s.r + 0.07;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-3, nx = dx / d, nz = dz / d;
      s.x += nx * (R - d); s.z += nz * (R - d);
      const vn = s.vx * nx + s.vz * nz;
      if (vn < 0) { s.vx -= 1.4 * vn * nx; s.vz -= 1.4 * vn * nz; if (vn < -1.8) this.emit('fence', { x: s.x, z: s.z, v: -vn }); }
    }
    if (lift < 0.5) for (const b of this.buttons) {
      const dx = s.x - b.x, dz = s.z - b.z, R = s.r + b.r, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-3, nx = dx / d, nz = dz / d;
      s.x = b.x + nx * R; s.z = b.z + nz * R;
      const vn = s.vx * nx + s.vz * nz;
      if (vn < -0.7) {
        const out = clamp(-vn * 1.15, 3.6, 8);
        s.vx += (out - vn) * nx; s.vz += (out - vn) * nz;
        b.hit = 1; this.emit('button', { x: b.x, z: b.z });
      } else if (vn < 0) { s.vx -= vn * nx; s.vz -= vn * nz; }
    }
  }

  checkMoons(s) {
    if (s.dropping) return;
    for (const m of this.moons) {
      const dx = s.x - m.x, dz = s.z - m.z, d = Math.hypot(dx, dz);
      if (d > m.r - 0.12 || s.y - this.heightAt(s.x, s.z) > 0.75) continue;
      const ok = s.kind !== 'wolf' && (s.color === 0 || m.color === 0 || s.color === m.color);
      if (!ok) {
        // Hop back out towards the middle of the bed, never over the edge.
        const cx = -m.x / 8 + (dx / (d || 1)) * 0.5, cz = -m.z / 5 + (dz / (d || 1)) * 0.5, c = Math.hypot(cx, cz) || 1;
        s.vx = (cx / c) * 4.2; s.vz = (cz / c) * 4.2; s.vy = 4.8; s.y += 0.8; s.air = true;
        this.emit('reject', { x: s.x, z: s.z, kind: s.kind });
        return;
      }
      if (this.over) return;
      s.state = 'counted'; s.t = 0; s.moon = m; m.glow = 1;
      const worth = s.kind === 'gold' ? 3 : 1;
      this.counted += worth;
      this.combo++; this.comboT = 2.2;
      if (this.endless) {
        this.endless.meter = Math.min(1, this.endless.meter + 0.062 + Math.min(this.combo - 1, 4) * 0.012 + (worth > 1 ? 0.2 : 0));
        this.endless.sinceMove++;
      }
      this.emit('count', { x: s.x, z: s.z, y: s.y, n: this.counted, combo: this.combo, id: s.id, kind: s.kind, moon: m });
      return;
    }
  }

  boo(wolf, sheep, nx, nz) {
    if (wolf.boo > 0 || wolf.calm < 0.25 || wolf.air) return;
    wolf.boo = 2.6;
    // Startled sheep mostly jump away from the wolf, but shy away from the edge of the bed.
    let bx = nx - (sheep.x / 8) ** 3 * 2.2, bz = nz - (sheep.z / 5) ** 3 * 2.6;
    const b = Math.hypot(bx, bz) || 1;
    sheep.vx = (bx / b) * 3.2; sheep.vz = (bz / b) * 3.2; sheep.vy = 3.4; sheep.air = true; sheep.y += 0.02; sheep.calm = 0;
    this.emit('boo', { x: wolf.x, z: wolf.z });
  }

  stepWolf(w, dt) {
    w.boo = Math.max(0, w.boo - dt);
    if (w.calm < 0.5 || w.boo > 1.2) return;
    let best = null, bd = 1e9;
    for (const s of this.flock) if (s.kind !== 'wolf' && s.state === 'live' && !s.dropping) {
      const d = Math.hypot(s.x - w.x, s.z - w.z); if (d < bd) { bd = d; best = s; }
    }
    if (!best) return;
    const a = Math.atan2(best.z - w.z, best.x - w.x), sp = 1.15;
    const nx = w.x + Math.cos(a) * sp * dt, nz = w.z + Math.sin(a) * sp * dt;
    w.face = a; w.walk = (w.walk || 0) + dt;
    if (nx > BED.x0 + 0.9) w.x = nx;
    if (nz > BED.z0 + 0.9 && nz < BED.z1 - 0.9) w.z = nz;
  }

  live() { let n = 0; for (const s of this.flock) if (s.state === 'live' && s.kind !== 'wolf') n++; return n; }

  stars() {
    const slack = this.total - this.quota;
    if (this.counted < this.quota) return 0;
    if (this.lost === 0) return 3;
    return this.lost <= Math.ceil(slack / 2) ? 2 : 1;
  }

  checkLevel() {
    if (this.total - this.lost < this.quota) { this.over = 'lose'; this.emit('over', { win: false }); }
    else if (this.live() === 0) { this.over = 'win'; this.emit('over', { win: true, stars: this.stars() }); }
  }

  // ---- endless mode: sheep keep dropping in, and the child keeps trying to wake up --------------
  freeSpot(minMoon, minOther, tries = 40) {
    for (let i = 0; i < tries; i++) {
      const x = -6.6 + this.rand() * 12.6, z = -3.7 + this.rand() * 7.4;
      if (this.moons.some((m) => Math.hypot(x - m.x, z - m.z) < m.r + minMoon)) continue;
      if (this.buttons.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + minOther)) continue;
      if (this.flock.some((s) => s.state === 'live' && Math.hypot(x - s.x, z - s.z) < 1)) continue;
      return [x, z];
    }
    return [-4 + this.rand() * 4, -2 + this.rand() * 4];
  }

  stepEndless(dt) {
    const e = this.endless, t = this.time;
    e.meter -= dt * Math.min(0.026 + t * 0.00042, 0.13);
    if (e.meter <= 0) { e.meter = 0; this.over = 'lose'; this.emit('over', { win: false }); return; }
    e.spawnT -= dt;
    if (e.spawnT <= 0 && this.live() < 14) {
      e.spawnT = Math.max(0.85, 2.3 - t * 0.012);
      const [x, z] = this.freeSpot(1.2, 0.7);
      const roll = this.rand();
      let kind = 'sheep';
      if (t > 20 && roll < 0.24) kind = 'lamb'; else if (t > 45 && roll > 0.9) kind = 'ram';
      this.add(kind, x, z, 0, 9);
    }
    if (t > e.goldT) { e.goldT = t + 26 + this.rand() * 10; const [x, z] = this.freeSpot(2, 0.7); this.add('gold', x, z, 0, 9); this.emit('gold', { x, z }); }
    if (t > e.wolfT) {
      e.wolfT = t + Math.max(14, 30 - t * 0.08);
      if (this.flock.filter((s) => s.kind === 'wolf' && s.state === 'live').length < 3) { const [x, z] = this.freeSpot(2, 0.7); this.add('wolf', x, z, 0, 9); this.emit('wolfin', { x, z }); }
    }
    if (e.sinceMove >= 9) {
      e.sinceMove = 0;
      const m = this.moons[0], ox = m.x, oz = m.z;
      for (let i = 0; i < 40; i++) {
        const x = -5.4 + this.rand() * 11, z = -3 + this.rand() * 6;
        if (Math.hypot(x - ox, z - oz) > 5 && !this.buttons.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + m.r + 0.3)) { m.x = x; m.z = z; break; }
      }
      this.emit('moonmove', { x: m.x, z: m.z });
    }
  }
}
