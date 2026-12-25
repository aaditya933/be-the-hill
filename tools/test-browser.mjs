// Plays the built game in a real browser. Run `npm run build` first, then `npm run test:browser`.
// Uses Chrome from CHROME_PATH, or an installed Google Chrome.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../dist/index.html', import.meta.url));
const server = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(q.url.startsWith('/frame') ? `<body style="margin:0"><iframe src="/${q.url.slice(6)}" style="border:0;width:100vw;height:100vh"></iframe>` : html); }).listen(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
const results = [];

async function test(name, { w = 1280, h = 720, touch = false, save = null, init = null, url = '/#test', route = null, expect = null } = {}, fn) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage(), problems = [], outside = [];
  page.on('console', (m) => { if (m.type() === 'error' && !expect?.test(m.text())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (q) => { if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) outside.push(q.url()); });
  if (save) await page.addInitScript((s) => { if (!localStorage.getItem('be-the-hill-v1')) localStorage.setItem('be-the-hill-v1', JSON.stringify(s)); }, save);
  if (init) await page.addInitScript(init);
  if (route) await route(page);
  const need = (c, msg) => { if (!c) throw new Error(msg); };
  try {
    await page.goto(base + url); if (!url.startsWith('/frame')) await page.waitForFunction(() => window.__game || document.querySelector('.card'), null, { timeout: 20000 });
    await fn({ page, need, outside, ctx, run: (n) => page.evaluate((k) => { for (let i = 0; i < k; i++) window.__game.tick(1 / 60, i === k - 1); }, n), state: () => page.evaluate(() => { const g = window.__game, s = g.sim; return { screen: g.screen, counted: s.counted, lost: s.lost, over: s.over, x: s.hill.x, z: s.hill.z, raise: s.hill.raise, hopT: s.hill.hopT, name: s.level.name, flock: s.flock.map((f) => [f.x, f.z, f.air]) }; }), spot: (x, z) => page.evaluate(([a, b]) => window.__game.scene.project(a, 0.25, b), [x, z]) });
    need(!problems.length, `console: ${problems[0]}`); results.push(`ok    ${name}`);
  } catch (e) { failed++; results.push(`FAIL  ${name}: ${e.message.split('\n')[0]}`); }
  await ctx.close();
}
// play the current level with the automated player, without drawing every frame
const autoplay = (page, max = 9000) => page.evaluate((m) => { const g = window.__game; g.setBot(new g.Bot(g.sim, { skill: 1 })); for (let i = 0; i < m && !g.sim.over; i++) g.tick(1 / 60, false); const o = g.sim.over; g.setBot(null); for (let i = 0; i < 130; i++) g.tick(1 / 60, false); g.tick(1 / 60); return o; }, max);

const jobs = [
  () => test('a new player lands straight in level 1, offline', {}, async ({ need, state, run, outside }) => { await run(3); const s = await state(); need(s.screen === 'play' && s.name === 'First yawn', `screen ${s.screen}`); need(!outside.length, `asked the network for ${outside[0]}`); }),
  () => test('mouse: hover sneaks, hold rises and pushes, click hops', {}, async ({ page, need, state, run, spot }) => {
    await run(2); let [x, y] = await spot(-2.4, 0); await page.mouse.move(x, y); await run(60); let s = await state(); need(Math.abs(s.x + 2.4) < 0.15 && s.raise < 0.05, `hover: hill at ${s.x.toFixed(2)}, raise ${s.raise}`); need(s.flock[0][0] === 1.2, 'hover moved a sheep');
    await page.mouse.down(); await run(20); need((await state()).raise > 0.9, 'hold did not raise the hill'); [x, y] = await spot(1.6, 0); await page.mouse.move(x, y, { steps: 4 }); await run(90); s = await state(); need(s.counted + s.flock.filter((f) => f[0] > 2.5).length > 0, 'drag did not push the sheep'); await page.mouse.up();
    await page.evaluate(() => window.__game.startLevel(2)); [x, y] = await spot(-1.1, 0); await page.mouse.move(x, y); await run(40); await page.mouse.down(); await page.mouse.up(); await run(4); s = await state(); need(s.hopT < 0.3 && s.flock.some((f) => f[2]), 'click did not hop'); }),
  () => test('touch: drag pushes, tap hops', { w: 390, h: 844, touch: true }, async ({ page, need, state, run, spot, ctx }) => {
    const cdp = await ctx.newCDPSession(page), t = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
    await run(2); await t('touchStart', await spot(-1.2, 0)); await run(15); for (let i = 1; i <= 6; i++) { await t('touchMove', await spot(-1.2 + i * 0.6, 0)); await run(5); } await run(60); let s = await state(); need(s.counted > 0 || s.flock.some((f) => f[0] > 2.4), 'drag did not push'); await t('touchEnd'); await run(40); need((await state()).raise < 0.1, 'hill stayed up after letting go');
    await page.evaluate(() => window.__game.startLevel(2)); await run(2); await t('touchStart', await spot(-1.1, 0)); await t('touchEnd'); await run(4); s = await state(); need(s.hopT < 0.3 && s.flock.some((f) => f[2]), 'tap did not hop'); }),
  () => test('keyboard: arrows move, Space hops', {}, async ({ page, need, state, run }) => { await run(2); const a = await state(); await page.keyboard.down('ArrowRight'); await run(25); const b = await state(); need(b.x > a.x + 1, 'arrow did not move the hill'); await page.keyboard.up('ArrowRight'); await page.keyboard.press('Space'); await run(2); need((await state()).hopT < 0.2, 'Space did not hop'); }),
  () => test('winning saves stars, offers the next level, survives a reload', {}, async ({ page, need, state }) => {
    need((await autoplay(page)) === 'win', 'bot did not win level 1'); need((await page.locator('.stars i.on').count()) === 3, 'no stars shown'); await page.click('[data-a=next]'); need((await state()).name === 'Round them up', 'next level did not start');
    await page.reload(); await page.waitForFunction(() => window.__game); need((await state()).screen === 'menu', 'returning player should see the menu'); need(/Play night 2/.test(await page.innerText('[data-a=play]')), 'progress was lost'); }),
  () => test('losing sheep ends the level and retry works', {}, async ({ page, need, state, run }) => { await page.evaluate(() => { const s = window.__game.sim; for (const f of s.flock) { f.x = -8.2; } }); await run(110); need((await state()).over === 'lose' && (await page.locator('.card').count()) === 1, 'no lose screen'); await page.click('.card [data-a=retry]'); const s = await state(); need(s.screen === 'play' && s.lost === 0, 'retry failed'); }),
  () => test('tonight\'s dream ends, saves the best and copies a result', { save: { stars: [3] } }, async ({ page, need }) => { await page.evaluate(() => window.__game.startEndless(true)); need((await autoplay(page, 30000)) === 'lose', 'endless did not end'); const n = +(await page.innerText('.huge')); need(n > 0, 'nothing counted'); await page.click('[data-a=share]'); await page.waitForTimeout(200); const t = await page.evaluate(() => navigator.clipboard.readText()); need(t.includes(`${n} sheep`), `clipboard: ${t}`); need(await page.evaluate((k) => Object.values(JSON.parse(localStorage['be-the-hill-v1']).daily)[0] === k, n), 'daily best not saved'); }),
  () => test('all 24 levels and every hill shape draw without errors', { save: { stars: Array(24).fill(3) } }, async ({ page, need }) => { const n = await page.evaluate(() => { const g = window.__game, ids = ['lump', 'cat', 'bunny', 'bear', 'dino', 'toes', 'snail', 'unicorn']; for (let i = 0; i < 24; i++) { g.setFriend(ids[i % 8]); g.startLevel(i); g.sim.press(true); g.tick(1 / 60, false); g.tick(1 / 60); } return g.scene.renderer.info.render.triangles; }); need(n > 10000, 'nothing drawn'); }),
  () => test('plays on when storage is blocked', { init: () => { for (const k of ['getItem', 'setItem']) Storage.prototype[k] = () => { throw new Error('blocked'); }; } }, async ({ page, need }) => { need((await autoplay(page)) === 'win', 'could not play'); need((await page.locator('[data-a=next]').count()) === 1, 'no result'); }),
  () => test('explains itself when WebGL is missing', { expect: /WebGL/, init: () => { HTMLCanvasElement.prototype.getContext = () => null; } }, async ({ page, need }) => { need(/WebGL/.test(await page.innerText('.card')), 'no message'); }),
  () => test('CrazyGames: SDK start/stop events, mute setting and cloud save', {
    url: '/?useLocalSdk=true#test', save: null, route: (page) => page.route('https://sdk.crazygames.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.log=[];const d={};window.CrazyGames={SDK:{environment:'local',init:async()=>log.push('init'),game:{settings:{muteAudio:true},addSettingsChangeListener(f){window.setMute=f},gameplayStart(){log.push('start')},gameplayStop(){log.push('stop')},happytime(){log.push('happy')}},data:{getItem:(k)=>d[k]??null,setItem:(k,v)=>{d[k]=v;log.push('save')}}}};` })),
  }, async ({ page, need }) => { need((await autoplay(page)) === 'win', 'could not play'); await page.click('[data-a=next]'); await page.click('[data-a=home]'); const log = await page.evaluate(() => window.log.filter((x, i, a) => x !== 'save' || a[i - 1] !== 'save')); const order = log.filter((x) => x !== 'save' && x !== 'happy').join(' '); need(order === 'init start stop start stop', `events: ${log.join(' ')}`); need(log.includes('save'), 'no cloud save'); need(await page.evaluate(() => !localStorage.getItem('be-the-hill-v1')), 'also wrote to local storage'); }),
  () => test('CrazyGames: still starts when the SDK cannot load', { expect: /ERR_FAILED/, url: '/?useLocalSdk=true#test', route: (page) => page.route('https://sdk.crazygames.com/**', (r) => r.abort()) }, async ({ page, need }) => { need(await page.evaluate(() => window.__game.screen === 'play'), 'did not start'); }),
  () => test('runs inside a portal frame', { url: '/frame#x' }, async ({ page, need }) => { const f = page.frameLocator('iframe'); await f.locator('.hud').waitFor({ timeout: 20000 }); need(await f.locator('canvas').isVisible(), 'no canvas'); }),
  ...[[800, 450], [1080, 607], [1366, 768], [1920, 1080], [360, 640], [390, 844], [844, 390], [768, 1024]].map(([w, h]) => () => test(`layout fits ${w}x${h}`, { w, h, touch: w < 900 || h > w, save: { stars: [3, 3, 2, 3, 3, 1, 2] } }, async ({ page, need, run }) => {
    const check = async (where) => { const bad = await page.evaluate(() => { const out = [], W = innerWidth, H = innerHeight; for (const e of document.querySelectorAll('#ui button, #ui h1, #ui h2, #ui .tally, #ui .card')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > W + 1 || (!e.closest('.card') && (r.top < -1 || r.bottom > H + 1)))) out.push(`${e.className || e.tagName} outside`); } const seen = [...document.querySelectorAll('#ui .menu button, #ui .hud button')].map((e) => e.getBoundingClientRect()); for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) if (seen[i].left < seen[j].right - 1 && seen[j].left < seen[i].right - 1 && seen[i].top < seen[j].bottom - 1 && seen[j].top < seen[i].bottom - 1) out.push('buttons overlap'); for (const e of document.querySelectorAll('#ui *')) if (e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11) out.push('text under 11px'); return out; }); need(!bad.length, `${where}: ${bad[0]}`); };
    await run(2); await check('menu'); await page.evaluate(() => window.__game.levels()); await check('levels'); await page.evaluate(() => window.__game.friends()); await check('friends'); await page.evaluate(() => { window.__game.menu(); window.__game.how(); }); await check('how'); await page.evaluate(() => window.__game.startLevel(17)); await run(2); await check('level');
    const inside = await page.evaluate(() => { const s = window.__game.scene; return [[-8, -5], [-8, 5], [8, -5], [8, 5]].every(([x, z]) => { const [a, b] = s.project(x, 0, z); return a >= 0 && a <= innerWidth && b >= 0 && b <= innerHeight; }); }); need(inside, 'the bed does not fit on screen'); await page.evaluate(() => window.__game.startEndless(false)); await run(2); await check('endless'); })),
];
// `npm run test:browser -- mouse touch` runs only the checks whose code mentions one of those words
const only = process.argv.slice(2), list = only.length ? jobs.filter((j) => only.some((o) => j.toString().includes(o))) : jobs; let next = 0;
await Promise.all(Array.from({ length: 3 }, async () => { while (next < list.length) await list[next++](); }));
await browser.close(); server.close(); console.log(results.sort().join('\n')); console.log(failed ? `${failed} FAILED` : `all ${results.length} browser checks passed`); process.exit(failed ? 1 : 0);
