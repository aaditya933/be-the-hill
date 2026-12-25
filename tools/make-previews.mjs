// Renders the silent gameplay videos that portals ask for into store/. Needs ffmpeg with libx264.
// Usage: node tools/make-previews.mjs landscape|portrait [--sheet]   (--sheet: a quick contact sheet instead)
import { chromium } from 'playwright-core';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
const name = process.argv[2] || 'landscape', sheet = process.argv.includes('--sheet'), store = new URL('../store/', import.meta.url).pathname;
const O = { landscape: { w: 1920, h: 1080, cover: 'cover-landscape-1920x1080.png' }, portrait: { w: 1080, h: 1620, cover: 'cover-portrait-800x1200.png' } }[name], FPS = 30;
// level (or 'endless'), hill shape, seconds
const CLIPS = [[1, 'lump', 3.4], [5, 'cat', 3.2], [7, 'bunny', 3.2], [17, 'cat', 3.2], ['endless', 'dino', 3.6]];
const dir = mkdtempSync(`${tmpdir()}/preview-`), k = sheet ? 0.25 : 1;
const open = async () => {
  const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await b.newContext({ viewport: { width: Math.round(O.w * k), height: Math.round(O.h * k) } })).newPage();
  await page.addInitScript(() => localStorage.setItem('be-the-hill-v1', JSON.stringify({ stars: Array(24).fill(3), tips: { roll: 9, hop: 9 } })));
  await page.goto(new URL('../dist/index.html', import.meta.url).href + '#test'); await page.waitForFunction(() => window.__game); return [b, page];
};
async function clip(i) {
  const [level, friend, secs] = CLIPS[i], [b, page] = await open(), n = Math.round(secs * FPS);
  await page.evaluate(({ level, friend, n }) => {
    const g = window.__game, begin = (seed) => { g.setFriend(friend); if (level === 'endless') { g.startEndless(true); g.scene.setTheme(0); } else g.startLevel(level); g.bot2 = new g.Bot(g.sim, { skill: 1, seed }); };
    window.advance = (draw) => { for (let j = 0; j < 2; j++) { g.bot2.update(); g.tick(1 / 60, false); } if (draw) g.scene.render(g.sim, 1 / 30); else g.scene.fx.update(1 / 30); };
    // look for the busiest few seconds of the automated player's run
    let best = { v: -1 };
    for (let seed = 1; seed <= 6; seed++) { begin(seed * 97); const v = []; for (let f = 0; f < 900 && !g.sim.over; f++) { const c = g.sim.counted; let hop = g.sim.hill.hopT; window.advance(false); v.push((g.sim.counted - c) * 10 + (g.sim.hill.hopT < hop ? 3 : 0) - (g.sim.lost ? 6 : 0)); } for (let s = 0; s + n < v.length + 20; s += 5) { const t = v.slice(s, s + n).reduce((a, x) => a + x, 0); if (t > best.v) best = { v: t, s, seed }; } }
    begin(best.seed * 97); for (let f = 0; f < best.s; f++) window.advance(false); g.scene.fx.list = [];
    document.querySelector('#ui').style.display = 'none'; g.scene.resize(innerWidth, innerHeight, { top: innerHeight * 0.02, bottom: innerHeight * 0.02 }); for (let f = 0; f < 3; f++) g.scene.render(g.sim, 1 / 30);
  }, { level, friend, n });
  const file = `${dir}/c${i}.mp4`, step = sheet ? Math.floor(n / 4) : 1, frames = [];
  const ff = sheet ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'mjpeg', '-r', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', FPS, file]);
  for (let f = 0; f < n; f++) {
    const draw = f % step === 0, url = await page.evaluate((d) => { window.advance(d); return d ? document.querySelector('#c').toDataURL('image/jpeg', 0.95) : ''; }, draw);
    if (!draw) continue; const buf = Buffer.from(url.split(',')[1], 'base64');
    if (sheet) { if (frames.length < 4) { frames.push(1); writeFileSync(`${dir}/s${i}${frames.length}.jpg`, buf); } } else if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
  await b.close(); return file;
}
const t0 = Date.now(), files = []; let next = 0;
await Promise.all(Array.from({ length: sheet ? 3 : 2 }, async () => { while (next < CLIPS.length) { const i = next++; files[i] = await clip(i); } }));
if (sheet) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', `${dir}/s*.jpg`, '-vf', `tile=4x${CLIPS.length}`, '-frames:v', '1', `${tmpdir()}/sheet-${name}.jpg`]); console.log(`${tmpdir()}/sheet-${name}.jpg`); }
else {
  // the cover opens the video, as the portal asks
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-r', FPS, '-t', '0.5', '-i', store + O.cover, '-vf', `scale=${O.w}:${O.h}:flags=lanczos,setsar=1`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', FPS, `${dir}/cover.mp4`]);
  writeFileSync(`${dir}/list.txt`, [`${dir}/cover.mp4`, ...files].map((f) => `file '${f}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-c', 'copy', '-movflags', '+faststart', `${store}preview-${name}-${O.w}x${O.h}.mp4`]);
}
console.log(`${name}: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
