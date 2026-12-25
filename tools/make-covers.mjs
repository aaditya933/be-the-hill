// Renders the three cover images that portals ask for (title only, no other text) into store/.
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const shots = {
  landscape: { w: 1920, h: 1080, cam: [-3.1, 5.6, 12.2], at: [1.35, 1.95, -0.6], fov: 40, logo: 'left:70px;top:44px;font-size:232px;text-align:left' },
  portrait: { w: 800, h: 1200, cam: [-3.2, 7.4, 15.6], at: [0.2, 2.75, -0.4], fov: 40, logo: 'left:0;right:0;top:44px;font-size:214px' },
  square: { w: 800, h: 800, cam: [-3.6, 6.8, 15], at: [0.4, 2.5, -0.4], fov: 40, low: 0.62, logo: 'left:0;right:0;top:22px;font-size:146px' },
};
const only = process.argv[2];
await Promise.all(Object.entries(shots).filter(([k]) => !only || k === only).map(async ([name, o]) => {
  const page = await (await browser.newContext({ viewport: { width: o.w, height: o.h } })).newPage();
  await page.addInitScript(() => localStorage.setItem('be-the-hill-v1', JSON.stringify({ stars: Array(24).fill(3), friend: 'cat' })));
  await page.goto(new URL('../dist/index.html', import.meta.url).href + '#test'); await page.waitForFunction(() => window.__game);
  await page.evaluate((q) => {
    const g = window.__game, s = g.scene; g.startLevel(1); const sim = g.sim, h = sim.hill;
    document.querySelector('#ui').innerHTML = `<h1 class="logo" style="position:absolute;line-height:.8;${q.logo}"><span style="display:block">Be the</span><span class="h" style="display:inline-block;font-size:1.28em"><i>H</i><i>i</i><i>l</i><i>l</i></span></h1>`;
    sim.moons[0].x = 4.6; sim.moons[0].z = 1.2; sim.moons[0].r = 1.9; sim.moons[0].glow = 0.5;
    sim.relocate(-0.4, 0.5); sim.press(true); sim.flock.length = 0; for (let i = 0; i < 50; i++) sim.step(1 / 60);
    // sheep flying and tumbling off the hill: x, z, height, roll, kind
    const P = [[-3.1, 0.9, 1.9, 0.5], [-1.9, -1.6, 3.7, -0.5], [1.75, -0.7, 3.0, 0.25], [2.35, 1.95, 0.75, -0.3], [-2.6, 3.0, 0.45, 0.2], [4.3, 0.9, 0.0, 0], [0.9, 3.3, 0, 0.0], [-4.9, 1.6, 0, 0], [-5.4, -1.9, 0, 0]];
    P.forEach(([x, z, y], i) => { const f = sim.add(i === 6 ? 'lamb' : 'sheep', x, z, 0); f.y += y * (q.low || 1); f.air = y > 0; f.calm = y ? 0 : 1; });
    h.raise = 1; for (let i = 0; i < 12; i++) { h.height = 2.15; h.radius = 2.35; sim.updateField(1 / 60); }
    const cam = s.camera; s.portrait = false; s.time = 1; s.sleep = 0; s.calm = true; s.faceA = undefined; s.front = undefined; h.vx = h.vz = 0; s.render(sim, 1 / 60);
    P.forEach(([, , y, r], i) => { const f = sim.flock[i], k = s.look[f.id]; k.face = Math.PI / 2 + (i % 2 ? 0.5 : -0.35); k.q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, -k.face); const q2 = k.q.clone().setFromAxisAngle({ x: 0, y: 0, z: 1 }, r); k.q.premultiply(q2); k.tuck = y ? 0.15 : 0; });
    cam.position.set(...q.cam); cam.fov = q.fov; cam.near = 0.5; cam.far = 160; cam.updateProjectionMatrix(); s.camBase.copy(cam.position); s.camTarget.set(...q.at); s.scene.fog.near = 26; s.scene.fog.far = 62; s.camRight.set(0, 0, 0); s.camUp.set(0, 0, 0);
    s.fx.mat.uniforms.px.value = innerHeight / (2 * Math.tan((cam.fov * Math.PI) / 360));
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + 0.9, d = 1.5 + (i % 6) * 0.6; const p = { x: -0.4 + Math.cos(a) * d, y: 2.2 + (i % 7) * 0.5, z: 0.5 + Math.sin(a) * d }, [px, py] = s.project(p.x, p.y, p.z); if (sim.flock.some((f) => { const [fx, fy] = s.project(f.x, f.y + 0.45, f.z); return Math.hypot(fx - px, fy - py) < innerHeight * 0.075; })) continue; s.fx.add({ ...p, spr: i % 3 ? 1 : 5, size: 0.24 + (i % 4) * 0.09, rot: i, life: 5, color: ['#ffd26b', '#fff3dc', '#ffb0c8'][i % 3] }); }
    s.fx.update(0.6); s.render(sim, 0.0001);
  }, o);
  await page.screenshot({ path: new URL(`../store/cover-${name}-${o.w}x${o.h}.png`, import.meta.url).pathname, animations: 'disabled' });
}));
await browser.close();
