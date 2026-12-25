import { Sim, STEP } from './sim.js';
import { LEVELS, ENDLESS, PER_QUILT, QUILTS } from './levels.js';
import { Scene, SPR, WOOL, QUILT_THEMES } from './scene.js';
import { FRIENDS } from './shapes.js';
import { Bot } from './bot.js';
import { audio } from './audio.js';
import { portal } from './portal.js';
import { save, loadSave, writeSave, totalStars } from './save.js';
import { I } from './icons.js';

const $ = (s, r = document) => r.querySelector(s);
const canvas = $('#c'), ui = $('#ui');
let scene, sim, bot = null, screen = 'boot', mode = 'level', levelIx = 0, slow = 1, slowT = 0, endT = 0, tipT = 0, tip = null, touch = matchMedia('(pointer: coarse)').matches, dailyKey = '';

const TIPS = {
  roll: () => (touch ? 'Press and drag. You are the hill, and sheep roll away from you!' : 'Hold the mouse button and move. You are the hill, and sheep roll away from you!'),
  hop: () => `Get right behind a sheep, then ${touch ? 'tap quickly' : 'click quickly or press Space'} to bounce it over.`,
  edge: () => 'Careful! Sheep that roll off the bed are gone.',
  lamb: () => 'Lambs are light. A little hill goes a long way.',
  color: () => 'Pink sheep sleep on the pink moon. Blue sheep sleep on the blue moon.',
  button: () => 'Buttons bounce sheep back. Go around them, or hop over.',
  ram: () => 'Big Mutton is heavy. Give him a proper shove!',
  wolf: () => 'The wolf scares your sheep. Roll him off the bed!',
  endless: () => 'Keep counting sheep. If you slow down, the child wakes up!',
};

// ---- small UI helpers ---------------------------------------------------------------------------
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const on = (root, map) => { for (const [k, f] of Object.entries(map)) root.querySelectorAll(k).forEach((b) => b.addEventListener('click', (e) => { audio.unlock(); audio.click(); f(e.currentTarget); })); return root; };
const show = (...nodes) => { ui.replaceChildren(...nodes); };
const soundIcon = () => (save.data.sound ? I.sound : I.mute);
const toggleSound = (b) => { save.data.sound = !save.data.sound; save.data.music = save.data.sound; audio.set('sound', save.data.sound); audio.set('music', save.data.music); b.innerHTML = soundIcon(); b.setAttribute('aria-pressed', save.data.sound); writeSave(); };
const nextLevel = () => { let i = 0; while (i < LEVELS.length && save.data.stars[i]) i++; return Math.min(i, LEVELS.length - 1); };
const themeOf = (i) => Math.floor(i / PER_QUILT) % QUILTS;

function today() { const d = new Date(); return { key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, seed: d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), n: Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 25)) / 864e5) + 1) }; }

function layout() {
  const w = innerWidth, h = innerHeight; let inset = { top: Math.min(84, h * 0.13), bottom: Math.min(30, h * 0.04) };
  if (screen === 'menu') { const l = $('.logo'), d = $('.dock'); inset = { top: l ? l.getBoundingClientRect().bottom + 2 : h * 0.2, bottom: d ? h - d.getBoundingClientRect().top + 6 : h * 0.25 }; }
  if (screen === 'friends') { const c = $('.card'), r = c.getBoundingClientRect(); inset = r.left < 40 && r.width < w * 0.6 ? { top: 20, bottom: 20 } : { top: 12, bottom: h - r.top + 4 }; }
  scene.resize(w, h, inset);
}

// ---- starting things ----------------------------------------------------------------------------
function begin(level, opts) { sim = new Sim(level, opts); scene.reset(sim); scene.sleep = 0; slow = 1; slowT = 0; endT = 0; tip = null; window.__sim = undefined; }

function startLevel(i) {
  mode = 'level'; levelIx = i; bot = null; begin(LEVELS[i], { seed: i + 1 }); scene.setTheme(themeOf(i)); screen = 'play'; hud(); portal.start(); setTip(LEVELS[i].tip); layout();
}
function startEndless(daily) {
  const t = today(); mode = daily ? 'daily' : 'endless'; dailyKey = t.key; bot = null;
  const seed = daily ? t.seed : (Math.random() * 1e9) | 0, r = (k) => { const v = Math.sin(seed * 0.0137 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const buttons = daily ? [[-4.6 + r(1) * 1.6, -2.6 + r(2) * 1.6], [-0.6 + r(3) * 1.4, 1 + r(4) * 2]].map(([x, z]) => [x, z]) : [];
  begin({ ...ENDLESS, buttons }, { seed }); scene.setTheme(daily ? t.n % QUILTS : (Math.random() * QUILTS) | 0); screen = 'play'; hud(); portal.start(); setTip('endless'); layout();
}
function menu() {
  portal.stop(); screen = 'menu'; mode = 'demo'; const i = 1 + ((Math.random() * 3) | 0);
  begin({ ...ENDLESS, flock: LEVELS[1].flock }, { seed: (Math.random() * 1e6) | 0 }); sim.endless.wolfT = 1e9; bot = new Bot(sim, { skill: 0.9, seed: 5 + i });
  const n = nextLevel(), done = save.data.stars.filter(Boolean).length === LEVELS.length, t = today(), db = save.data.daily[t.key]; scene.setTheme(themeOf(n));
  show(on(el(`<div class="menu"><h1 class="logo"><span>Be the</span> <span class="h"><i>H</i><i>i</i><i>l</i><i>l</i></span><small>Roll the sheep to sleep</small></h1>
    <div class="dock"><button class="patch coral big" data-a="play">${I.moon}<span>${done ? 'Play again' : `Play night ${n + 1}`}</span></button>
    <div class="row"><button class="patch" data-a="levels">${I.grid}<span class="two">Nights<small>${totalStars()} of ${LEVELS.length * 3} stars</small></span></button>
    <button class="patch plum" data-a="endless">${I.eye}<span class="two">Sleepless<small>${save.data.best ? `Best: ${save.data.best}` : 'How many can you count?'}</small></span></button>
    <button class="patch teal" data-a="daily">${I.star}<span class="two">Tonight's dream<small>${db ? `Today: ${db}` : `Dream ${t.n}`}</small></span></button>
    <button class="patch" data-a="friends">${I.hill}<span class="two">Hill shape<small>${FRIENDS.find((f) => f.id === save.data.friend).name}</small></span></button></div></div>
    <div class="corner"><button class="patch round" data-a="how" aria-label="How to play">${I.help}</button><button class="patch round" data-a="sound" aria-label="Sound">${soundIcon()}</button></div></div>`),
  { '[data-a=play]': () => startLevel(done ? 0 : n), '[data-a=levels]': levels, '[data-a=endless]': () => startEndless(false), '[data-a=daily]': () => startEndless(true), '[data-a=friends]': friends, '[data-a=how]': how, '[data-a=sound]': toggleSound }));
  layout();
}

function levels() {
  const open = nextLevel(); let h = '';
  LEVELS.forEach((L, i) => {
    const P = QUILT_THEMES[themeOf(i)].patches, s = save.data.stars[i] || 0, locked = i > open;
    h += `<button data-i="${i}" style="--b:${P[(i * 2 + (i >> 1)) % P.length]}" ${locked ? 'disabled' : ''} class="${i === open && !s ? 'now' : ''}" aria-label="Night ${i + 1}, ${L.name}, ${s} stars">${i + 1}<em>${[0, 1, 2].map((k) => `<span class="${k < s ? '' : 'no'}">${I.star}</span>`).join('')}</em></button>`;
  });
  screen = 'levels'; ui.append(on(el(`<div class="veil"><div class="card"><h2>Pick a night</h2><button class="patch round x" data-a="x" aria-label="Close">${I.close}</button><div class="quilt">${h}</div></div></div>`), { '[data-a=x]': menu, '.quilt button': (b) => startLevel(+b.dataset.i) }));
}

function silhouette(f) { // side view of the hill, drawn from the same numbers the 3D quilt uses
  let d = 'M2 38'; for (let i = 0; i <= 56; i++) { const x = -2.6 + (i / 56) * 5.2, base = Math.abs(x) < 2.15 ? 1.25 * Math.cos((Math.PI * x) / 4.3) ** 2 : 0; let e = 0; for (const b of f.bumps) { const u = Math.abs(b.f * 0.55 + b.s * 0.95 - x) / b.r; if (u < 1) e = Math.max(e, b.a * (1 - u ** b.p)); } d += ` L${(4 + (i / 56) * 72).toFixed(1)} ${(37 - (base + e) * 12.5).toFixed(1)}`; }
  return `<svg class="sil" viewBox="0 0 80 40"><path d="${d} L78 38Z" fill="#fff3dc"/></svg>`;
}
function friends() {
  screen = 'friends'; const T = totalStars();
  const draw = () => { show(on(el(`<div class="veil clear"><div class="card"><h2>Who is under the quilt?</h2><button class="patch round x" data-a="x" aria-label="Close">${I.close}</button><div class="friends">${FRIENDS.map((f) => `<button data-f="${f.id}" class="${save.data.friend === f.id ? 'on' : ''}" ${T < f.stars ? 'disabled' : ''}>${silhouette(f)}${T < f.stars ? `<span>${I.lock}${f.stars} stars</span>` : f.name}</button>`).join('')}</div></div></div>`), { '[data-a=x]': menu, '[data-f]': (b) => { setFriend(b.dataset.f); draw(); audio.hop(1); sim.hop(); } })); };
  draw(); layout();
}
function setFriend(id) { save.data.friend = id; scene.friend = FRIENDS.find((f) => f.id === id) || FRIENDS[0]; writeSave(); }

function how() {
  screen = 'how'; ui.append(on(el(`<div class="veil"><div class="card"><h2>How to play</h2><button class="patch round x" data-a="x" aria-label="Close">${I.close}</button><div class="how">
    <div>${I.hill}<span><b>Press and drag</b> to rise into a hill. Sheep roll away from you.</span></div><div>${I.hop}<span><b>${touch ? 'Quick tap' : 'Click or press Space'}</b> to bounce sheep over fences.</span></div>
    <div>${I.moon}<span>Roll every sheep onto <b>the moon</b> of its colour.</span></div><div>${I.sheep}<span>Don't let them roll <b>off the bed</b>. Lose none for 3 stars.</span></div></div>
    <p>${touch ? 'Let go to sink down and sneak past.' : 'Let go to sink down and sneak past. Arrow keys work too.'}</p><button class="patch coral big" data-a="x">Got it</button></div></div>`), { '[data-a=x]': menu }));
}

// ---- in-game display ----------------------------------------------------------------------------
function hud() {
  const lvl = mode === 'level';
  show(el('<div class="edge"></div>'), on(el(`<div class="hud"><div class="side"><button class="patch round" data-a="home" aria-label="Menu">${I.home}</button><button class="patch round" data-a="retry" aria-label="Start again">${I.retry}</button></div>
    <div class="tally">${lvl ? `<b>${levelIx + 1}. ${LEVELS[levelIx].name}</b><div class="pips">${'<i></i>'.repeat(sim.total)}</div>` : `<div class="score">0</div><div class="meter">${I.eye}<div class="bar"><i></i></div>${I.moon}</div>`}</div>
    <div class="side"><button class="patch round" data-a="sound" aria-label="Sound">${soundIcon()}</button></div></div>`), { '[data-a=home]': menu, '[data-a=retry]': again, '[data-a=sound]': toggleSound }));
}
const again = () => (mode === 'level' ? startLevel(levelIx) : startEndless(mode === 'daily'));
function drawTally() {
  if (screen !== 'play' && screen !== 'over') return;
  if (mode === 'level') ui.querySelectorAll('.pips i').forEach((p, i) => { p.className = i < sim.counted ? 'on' : i >= sim.total - sim.lost ? 'off' : ''; });
  else { const s = $('.score'); if (s && s.textContent !== String(sim.counted)) { s.textContent = sim.counted; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); } }
}
function popup(text, x, y, z, cls = '') { const [px, py] = scene.project(x, y, z), e = el(`<div class="pop ${cls}">${text}</div>`); e.style.left = `${Math.max(50, Math.min(innerWidth - 50, px))}px`; e.style.top = `${Math.max(60, py)}px`; ui.append(e); setTimeout(() => e.remove(), 1100); }

function setTip(id) {
  $('.tip')?.remove(); $('.hand')?.remove(); tip = null; if (!id || (save.data.tips[id] || 0) >= 2 && id !== 'roll' && id !== 'hop') return;
  tip = id; tipT = id === 'roll' || id === 'hop' ? 1e9 : 6; save.data.tips[id] = (save.data.tips[id] || 0) + 1;
  ui.append(el(`<div class="tip" role="status">${TIPS[id]()}</div>`)); if (id === 'roll' || id === 'hop') ui.append(el(`<div class="hand">${I.hand}</div>`));
}
function updateTip(dt) {
  if (!tip) return; tipT -= dt; if (tipT <= 0 || (tipT > 1e8 && sim.counted > 0)) { $('.tip')?.remove(); $('.hand')?.remove(); tip = null; return; }
  const hand = $('.hand'); if (!hand) return;
  let s = null; for (const q of sim.flock) if (q.state === 'live' && (!s || q.x > s.x)) s = q; if (!s || pointer.down) { hand.style.opacity = 0; return; }
  const m = sim.moons[0], a = Math.atan2(m.z - s.z, m.x - s.x), t = (scene.time * 0.55) % 1;
  if (tip === 'roll') { const k = Math.min(1, Math.max(0, (t - 0.15) / 0.6)), e = k * k * (3 - 2 * k), [x, y] = scene.project(s.x + Math.cos(a) * (-1.5 + e * 3), 0.6, s.z + Math.sin(a) * (-1.5 + e * 3)); hand.style.opacity = t < 0.08 || t > 0.9 ? 0 : 1; hand.style.transform = `translate(${x}px,${y}px) scale(${t < 0.15 ? 1.15 : 1})`; }
  else { const [x, y] = scene.project(s.x - Math.cos(a) * 0.95, 0.5, s.z - Math.sin(a) * 0.95), p = (scene.time * 1.1) % 1; hand.style.opacity = 1; hand.style.transform = `translate(${x}px,${y - (p < 0.18 ? 0 : 14)}px) scale(${p < 0.18 ? 0.88 : 1})`; }
}

// ---- results ------------------------------------------------------------------------------------
function levelDone(win) {
  portal.stop(); screen = 'over'; const s = sim.stars(), before = totalStars(), last = levelIx === LEVELS.length - 1; let extra = '';
  if (win) {
    save.data.stars[levelIx] = Math.max(save.data.stars[levelIx] || 0, s); const T = totalStars(), f = FRIENDS.find((q) => q.stars > before && q.stars <= T); writeSave();
    if (f) { extra = `<div class="unlock"><span>New hill shape: <b>${f.name}</b></span><button class="patch gold" data-a="wear">Wear it</button></div><br>`; setTimeout(() => audio.unlock2(), 1400); portal.celebrate(); on.f = f; }
    for (let i = 0; i < s; i++) setTimeout(() => audio.star(i), 250 + i * 260);
  } else audio.lose();
  $('.tip')?.remove(); $('.hand')?.remove();
  const node = el(`<div class="veil clear" style="align-items:center"><div class="card">${win ? `<div class="stars" role="img" aria-label="${s} of 3 stars">${[0, 1, 2].map((i) => `<i class="${i < s ? 'on' : ''}" style="animation-delay:${0.2 + i * 0.26}s">${I.star}</i>`).join('')}</div><h2>${last ? 'Every night asleep!' : ['', 'Asleep at last', 'Sleeping soundly', 'Sweet dreams!'][s]}</h2>` : '<h2 style="margin-top:12px">Wide awake!</h2><p>Too many sheep rolled off the bed.</p>'}${extra}
    <div class="row"><button class="patch" data-a="home" aria-label="Menu">${I.home}</button><button class="patch ${win ? '' : 'coral big'}" data-a="retry" aria-label="Try again">${I.retry}${win ? '' : '<span>Try again</span>'}</button>${win ? `<button class="patch coral big" data-a="next"><span>${last ? 'Sleepless mode' : 'Next night'}</span>${I.next}</button>` : ''}</div></div></div>`);
  ui.append(on(node, { '[data-a=home]': menu, '[data-a=retry]': again, '[data-a=next]': next, '[data-a=wear]': (b) => { setFriend(on.f.id); b.textContent = 'Wearing it'; sim.hill.hopT = 0; } }));
}
const next = () => (levelIx === LEVELS.length - 1 ? startEndless(false) : startLevel(levelIx + 1));

function endlessDone() {
  portal.stop(); screen = 'over'; const n = sim.counted, daily = mode === 'daily', t = today(), old = daily ? save.data.daily[dailyKey] || 0 : save.data.best, rec = n > old;
  if (daily) save.data.daily = { [dailyKey]: Math.max(old, n) }; if (n > save.data.best) save.data.best = n; writeSave(); audio.lose(); if (rec && n > 5) { portal.celebrate(); setTimeout(() => audio.unlock2(), 700); }
  $('.tip')?.remove();
  const text = `Be the Hill 🌙 ${daily ? `Dream ${t.n}` : 'Sleepless'}\nI counted ${n} sheep before I woke up\n${'🐑'.repeat(Math.max(1, Math.min(10, Math.round(n / 10))))}`;
  ui.append(on(el(`<div class="veil clear" style="align-items:center"><div class="card"><h2 style="margin-top:6px">${daily ? `Dream ${t.n}: awake!` : 'Wide awake!'}</h2><div class="huge">${n}</div><p>${rec ? 'sheep counted. A new best!' : old ? `sheep counted. Your best is ${old}.` : 'Press and drag to roll sheep onto the moon.'}</p>
    <div class="row"><button class="patch" data-a="home" aria-label="Menu">${I.home}</button><button class="patch teal" data-a="share">${I.share}<span>Share</span></button><button class="patch coral big" data-a="retry">${I.retry}<span>Try again</span></button></div></div></div>`),
  { '[data-a=home]': menu, '[data-a=retry]': again, '[data-a=share]': async (b) => { const say = (s) => { $('span', b).textContent = s; setTimeout(() => { if (b.isConnected) $('span', b).textContent = 'Share'; }, 1800); }; try { if (touch && navigator.share && !portal.embedded) { await navigator.share({ text }); return; } await navigator.clipboard.writeText(text); say('Copied!'); } catch (e) { if (e?.name === 'AbortError') return; const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); say(ok ? 'Copied!' : 'Could not copy'); } } }));
}

// ---- reacting to the simulation -----------------------------------------------------------------
const rnd = (a, b) => a + Math.random() * (b - a);
function handleEvents() {
  const quiet = screen !== 'play' && screen !== 'over', a = quiet ? null : audio, fx = scene.fx;
  for (const e of sim.events) {
    const y = e.x !== undefined ? scene.surface(sim, Math.max(-8, Math.min(8, e.x)), Math.max(-5, Math.min(5, e.z))) : 0;
    if (e.type === 'hop') { a?.hop(e.n); if (e.n) a?.baa(); if (!quiet && navigator.vibrate && touch) navigator.vibrate(12); fx.add({ x: e.x, y: y + 0.5, z: e.z, spr: SPR.ring, size: 1.6, grow: 2.2, life: 0.4, color: '#fff3dc', a: 0.7 }); fx.burst(8, (i) => ({ x: e.x + Math.cos(i * 0.785) * 0.8, y: y + 0.4, z: e.z + Math.sin(i * 0.785) * 0.8, vx: Math.cos(i * 0.785) * 3, vz: Math.sin(i * 0.785) * 3, vy: 1.4, drag: 3, spr: SPR.puff, size: 0.5, life: 0.5, color: '#fff3dc', a: 0.6 })); }
    if (e.type === 'count') {
      a?.count(e.n); if (e.kind !== 'sheep' || Math.random() < 0.4) a?.baa(e.kind); scene.yawn = 1; scene.sleep = sim.endless ? sim.endless.meter : (sim.counted / sim.total) * 0.75;
      if (!quiet) popup(e.kind === 'gold' ? `${e.n}<br>+3` : e.n, e.x, y + 1.6, e.z); if (e.combo > 1 && !quiet) popup(`${e.combo} in a row!`, e.x, y + 0.2, e.z, 'small');
      fx.add({ x: e.moon.x, y: 0.4, z: e.moon.z, spr: SPR.glow, size: 4.5, life: 0.5, color: '#ffe3a0', a: 0.7 }); fx.burst(12, () => { const q = rnd(0, 6.28), v = rnd(1, 3.4); return { x: e.x, y: y + 0.4, z: e.z, vx: Math.cos(q) * v, vz: Math.sin(q) * v, vy: rnd(2, 5), g: 7, spr: Math.random() < 0.5 ? SPR.star : SPR.spark, size: rnd(0.25, 0.5), life: rnd(0.5, 1), rot: rnd(0, 6), vr: rnd(-5, 5), color: ['#ffd26b', '#fff3dc', '#ffb0c8'][(Math.random() * 3) | 0] }; });
    }
    if (e.type === 'lost') { a?.lost(); a?.gasp(); scene.jolt = 1; scene.shake = 0.5; scene.sleep = Math.max(0, scene.sleep - 0.1); if (!quiet) popup('Oh no!', e.x, 0.6, e.z, 'bad'); }
    if (e.type === 'wolfout') { a?.lost(); if (!quiet) popup('Bye, wolf!', e.x, 0.8, e.z, 'small'); fx.burst(10, () => ({ x: e.x, y: 0.4, z: e.z, vx: rnd(-2, 2), vy: rnd(1, 4), vz: rnd(-2, 2), g: 5, spr: SPR.star, size: 0.4, life: 0.9, color: '#c9cfdb' })); }
    if (e.type === 'boo') { a?.wolf(); a?.baa('lamb'); fx.add({ x: e.x, y: y + 1.7, z: e.z, vy: 0.6, spr: SPR.bang, size: 0.9, life: 0.8, color: '#ff8f7d' }); }
    if (e.type === 'fence') a?.fence(e.v); if (e.type === 'bonk') a?.bonk(e.v); if (e.type === 'button') { a?.button(); fx.add({ x: e.x, y: y + 0.4, z: e.z, spr: SPR.ring, size: 1.4, grow: 1, life: 0.3, color: '#ffffff' }); }
    if (e.type === 'land') { a?.land(e.kind === 'ram'); if (e.drop && a && Math.random() < 0.4) a.baa(e.kind); fx.burst(6, (i) => ({ x: e.x, y: y + 0.15, z: e.z, vx: Math.cos(i) * 2, vz: Math.sin(i) * 2, vy: 0.6, drag: 4, spr: SPR.puff, size: 0.4, life: 0.4, color: '#fff3dc', a: 0.5 })); }
    if (e.type === 'reject') { a?.reject(); if (!quiet) popup(e.kind === 'wolf' ? 'No wolves!' : 'Wrong moon!', e.x, y + 1.2, e.z, 'bad'); }
    if (e.type === 'moonmove') { a?.unlock2(); fx.add({ x: e.x, y: 0.4, z: e.z, spr: SPR.ring, size: 3, grow: 1.4, life: 0.9, color: '#ffd26b' }); if (!quiet) popup('The moon moved!', e.x, 1.4, e.z, 'small'); }
    if (e.type === 'over' && !quiet) {
      endT = e.win ? 1.5 : 1.1;
      if (e.win) { slow = 0.4; slowT = 0.35; scene.asleep = true; audio.win(); fx.burst(46, () => ({ x: rnd(-8, 9), y: rnd(5, 9), z: rnd(-5, 5), vy: rnd(-1.6, -0.6), vx: rnd(-0.6, 0.6), spr: Math.random() < 0.6 ? SPR.star : SPR.heart, size: rnd(0.3, 0.65), rot: rnd(0, 6), vr: rnd(-3, 3), life: rnd(1.8, 3.2), color: ['#ffd26b', '#ff9fbf', '#8fc7ff', '#fff3dc'][(Math.random() * 4) | 0] })); } else { scene.jolt = 1.6; audio.gasp(); }
    }
    drawTally();
  }
  sim.events.length = 0;
}

// ---- input --------------------------------------------------------------------------------------
const pointer = { down: false, id: null, t: 0, x: 0, y: 0, moved: 0 }, keys = new Set();
const live = () => screen === 'play' && !sim.over;
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock(); touch = e.pointerType === 'touch'; if (!live()) return; e.preventDefault();
  if (pointer.down && e.pointerId !== pointer.id) { sim.hop(); return; }
  if (e.button > 0) { sim.hop(); return; }
  try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without capture */ }
  Object.assign(pointer, { down: true, id: e.pointerId, t: performance.now(), x: e.clientX, y: e.clientY, moved: 0 });
  const [x, z] = scene.pick(e.clientX, e.clientY); if (Math.hypot(sim.hill.x - x, sim.hill.z - z) > 1.3) sim.relocate(x, z); else sim.aim(x, z); sim.press(true);
});
canvas.addEventListener('pointermove', (e) => { if (!live() || (pointer.down && e.pointerId !== pointer.id) || (!pointer.down && e.pointerType === 'touch')) return; if (pointer.down) pointer.moved = Math.max(pointer.moved, Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y)); if (!keys.size) sim.aim(...scene.pick(e.clientX, e.clientY)); });
const release = (e) => { if (!pointer.down || e.pointerId !== pointer.id) return; pointer.down = false; sim.press(false); if (live() && e.type === 'pointerup' && performance.now() - pointer.t < 230 && pointer.moved < 14) sim.hop(); };
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const inUi = document.activeElement?.tagName === 'BUTTON';
  if (DIR[e.code] || e.code === 'Space') { if (!inUi || screen === 'play') e.preventDefault(); }
  if (e.repeat) return; audio.unlock();
  if (screen === 'play') { if (DIR[e.code]) keys.add(e.code); if (e.code === 'Space') sim.hop(); if (e.code === 'KeyR') again(); }
  else if (screen === 'over' && (e.code === 'Enter' || e.code === 'Space') && !inUi) { e.preventDefault(); ($('[data-a=next]') || $('[data-a=retry]', $('.card')))?.click(); } else if (e.code === 'Escape' && ['levels', 'how', 'friends'].includes(screen)) menu();
});
// iOS only lets audio start from a finished touch or click
for (const t of ['touchend', 'click']) addEventListener(t, () => audio.unlock(), { passive: true });
addEventListener('blur', () => { keys.clear(); if (pointer.down) { pointer.down = false; sim?.press(false); } });
addEventListener('keyup', (e) => { if (keys.delete(e.code) && !keys.size && live()) { sim.press(false); sim.aim(sim.hill.x, sim.hill.z); } });
function keyboard() { if (!keys.size || !live()) return; let dx = 0, dy = 0; for (const k of keys) { dx += DIR[k][0]; dy += DIR[k][1]; } const l = Math.hypot(dx, dy); if (!l) return; dx /= l; dy /= l; const [vx, vz] = scene.portrait ? [-dy, dx] : [dx, dy]; sim.press(true); sim.aim(sim.hill.x + vx * 0.48, sim.hill.z + vz * 0.48); }

// ---- main loop ----------------------------------------------------------------------------------
let last = 0, acc = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; if (!(dt > 0) || document.hidden) return;
  acc += dt; if (++frames >= 80) { if (acc / frames > 0.0235 && now > 4000) scene.degrade(); acc = 0; frames = 0; }
  tick(Math.min(dt, 0.1));
}
function tick(dt, draw = true) {
  keyboard(); if (bot) { bot.update(); }
  if (slowT > 0 && (slowT -= dt) <= 0) slow = 1; const sdt = dt * slow, n = Math.max(1, Math.ceil(sdt / 0.0168)); for (let i = 0; i < n; i++) { if (bot && i) bot.update(); sim.step(sdt / n); }
  handleEvents();
  if (sim.endless) { scene.sleep = sim.over ? 0 : sim.endless.meter; if (screen === 'play') { const b = $('.bar i'), low = sim.endless.meter < 0.28; if (b) b.style.transform = `scaleX(${sim.endless.meter})`; $('.meter')?.classList.toggle('low', low); const e = $('.edge'); if (e) e.style.opacity = low ? 1 - sim.endless.meter / 0.28 : 0; } if (mode === 'demo') { sim.endless.meter = 0.6; } }
  if (screen === 'play') audio.rustle(Math.hypot(sim.hill.vx, sim.hill.vz) * sim.hill.raise); else audio.rustle(0);
  if (screen === 'play') updateTip(dt); if (endT > 0 && (endT -= dt) <= 0) { if (mode === 'level') levelDone(sim.over === 'win'); else endlessDone(); }
  if (draw) scene.render(sim, dt);
}

// ---- boot ---------------------------------------------------------------------------------------
async function boot() {
  try { scene = new Scene(canvas); } catch { ui.append(el('<div class="veil"><div class="card"><h2>This game needs WebGL</h2><p>Please turn on hardware acceleration in your browser, or try another browser.</p></div></div>')); return; }
  await portal.init((m) => { audio.set('portalMute', m); }); loadSave();
  audio.set('sound', save.data.sound); audio.set('music', save.data.music); setFriend(save.data.friend); try { await document.fonts.load('800 30px Grandstander'); } catch { /* fallback font */ }
  // New players land straight in the first level; returning players get the menu.
  if (save.data.stars.length) menu(); else startLevel(0);
  addEventListener('resize', layout); document.addEventListener('visibilitychange', () => { audio.set('hidden', document.hidden); last = performance.now(); keys.clear(); });
  if (location.hash === '#test') window.__game = { get sim() { return sim; }, get screen() { return screen; }, scene, tick, startLevel, startEndless, menu, levels, friends, how, save, Bot, setBot: (b) => { bot = b; }, STEP, setFriend, WOOL };
  else { last = performance.now(); requestAnimationFrame(frame); }
}
boot();
