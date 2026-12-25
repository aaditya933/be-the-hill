// Everything you see: the quilt, the bed in the sky, the flock, the child, particles and the camera.
import * as THREE from 'three';
import { BED, NX, NZ, CELL } from './sim.js';
import { sheepParts, wolfGeometry, buttonGeometry, postGeometry, makeChild } from './models.js';
import { FRIENDS } from './shapes.js';

const W = BED.x1 - BED.x0, D = BED.z1 - BED.z0;
export const WOOL = ['#fffaf0', '#ff9fbf', '#8fc7ff', '#ffd45e'];
export const QUILT_THEMES = [
  { patches: ['#7fb069', '#e9b44c', '#5b9e8f', '#a3c76d', '#df7f5b', '#4f8a78'], piping: '#f7e3b5', sky: ['#121a44', '#3b3f8f', '#8a5fa8'], button: ['#e4572e', '#f3a712'] },
  { patches: ['#2f8f9d', '#f0a35e', '#4fb3bf', '#e8c07d', '#2c6e8f', '#e27d60'], piping: '#fdf0d5', sky: ['#0b2545', '#1f5f8b', '#62a5b5'], button: ['#ff6b6b', '#ffd166'] },
  { patches: ['#b5523b', '#d98e32', '#7a8450', '#8c4a5b', '#c96f3b', '#5e7153'], piping: '#f6dfb0', sky: ['#26163c', '#6d3260', '#d0715c'], button: ['#3d8c8c', '#f2c14e'] },
  { patches: ['#4a5fa5', '#7a62ad', '#3f7f9f', '#9a78b8', '#35508c', '#5f93b8'], piping: '#e8ecff', sky: ['#070d2b', '#1d2f6f', '#4b6cb7'], button: ['#ff8fa3', '#9be7ff'] },
];

const puff = (x, z) => 0.085 * Math.sqrt(Math.abs(Math.sin((Math.PI * (x - BED.x0)) / 2) * Math.sin((Math.PI * (z - BED.z0)) / 2)));

function quiltTexture(theme, size) {
  const S = size, c = document.createElement('canvas'); c.width = 8 * S; c.height = 5 * S;
  const g = c.getContext('2d'), P = theme.patches;
  const mix = (hex, to, k) => { const a = new THREE.Color(hex).lerp(new THREE.Color(to), k); return `#${a.getHexString()}`; };
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
    const n = (i * 5 + j * 7 + ((i * j) % 3)) % P.length, base = P[n], lo = mix(base, '#1a1430', 0.16), hi = mix(base, '#fff6e0', 0.3), kind = (i * 3 + j * 5 + (i >> 1)) % 6;
    g.save(); g.translate(i * S, j * S); g.beginPath(); g.rect(0, 0, S, S); g.clip();
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    if (kind === 0) { g.fillStyle = hi; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { g.beginPath(); g.arc((a + 0.5 + (b % 2) * 0.5) * S / 5, (b + 0.5) * S / 5, S * 0.032, 0, 7); g.fill(); } }
    if (kind === 1) { g.fillStyle = lo; for (let a = 0; a < 6; a++) g.fillRect((a * S) / 6, 0, S / 13, S); }
    if (kind === 2) { g.globalAlpha = 0.55; g.fillStyle = hi; for (let a = 0; a < 4; a++) { g.fillRect((a * S) / 4, 0, S / 8, S); g.fillRect(0, (a * S) / 4, S, S / 8); } g.globalAlpha = 1; }
    if (kind === 3) { g.strokeStyle = hi; g.lineWidth = S * 0.018; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const x = (a + 0.5) * S / 3, y = (b + 0.5) * S / 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.2566) * S * 0.036, y + Math.sin(k * 1.2566) * S * 0.036, S * 0.026, S * 0.026, 0, 0, 7); g.fillStyle = hi; g.fill(); } g.beginPath(); g.arc(x, y, S * 0.02, 0, 7); g.fillStyle = lo; g.fill(); } }
    if (kind === 4) { g.strokeStyle = lo; g.lineWidth = S * 0.03; for (let a = -1; a < 6; a++) { g.beginPath(); for (let x = 0; x <= 8; x++) g.lineTo((x * S) / 8, (a + 0.5) * S / 5 + (x % 2 ? S * 0.05 : 0)); g.stroke(); } }
    if (kind === 5) { g.strokeStyle = hi; g.globalAlpha = 0.7; g.lineWidth = S * 0.016; for (let a = -8; a < 9; a++) { g.beginPath(); g.moveTo((a * S) / 8, 0); g.lineTo((a * S) / 8 + S, S); g.stroke(); g.beginPath(); g.moveTo((a * S) / 8 + S, 0); g.lineTo((a * S) / 8, S); g.stroke(); } g.globalAlpha = 1; }
    // soft shading towards the seams, then hand stitches
    const e = S * 0.13;
    for (const [x0, y0, x1, y1] of [[0, 0, e, 0], [S, 0, S - e, 0], [0, 0, 0, e], [0, S, 0, S - e]]) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(24,14,40,.42)'); q.addColorStop(1, 'rgba(24,14,40,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); }
    g.strokeStyle = theme.piping; g.globalAlpha = 0.9; g.lineWidth = Math.max(1.5, S * 0.014); g.lineCap = 'round'; g.setLineDash([S * 0.05, S * 0.05]); g.strokeRect(S * 0.075, S * 0.075, S * 0.85, S * 0.85);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 8;
  return t;
}

function spriteAtlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
  const cell = (i, f) => { g.save(); g.translate(i * 64 + 32, 32); f(); g.restore(); };
  const star = (n, R, r) => { g.beginPath(); for (let k = 0; k < n * 2; k++) { const a = (k * Math.PI) / n - Math.PI / 2, q = k % 2 ? r : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round';
  cell(0, () => { const q = g.createRadialGradient(0, 0, 4, 0, 0, 29); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.55, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); });
  cell(1, () => { star(5, 26, 12); g.lineWidth = 5; g.fill(); g.stroke(); });
  cell(2, () => { g.lineWidth = 8; g.beginPath(); g.moveTo(-15, -17); g.lineTo(15, -17); g.lineTo(-15, 17); g.lineTo(15, 17); g.stroke(); });
  cell(3, () => { g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-34, -2, -18, -28, 0, -12); g.bezierCurveTo(18, -28, 34, -2, 0, 22); g.fill(); });
  cell(4, () => { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.stroke(); });
  cell(5, () => { star(4, 28, 6); g.fill(); });
  cell(6, () => { g.lineWidth = 9; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 5); g.stroke(); g.beginPath(); g.arc(0, 20, 5.5, 0, 7); g.fill(); });
  cell(7, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 31); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.2, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}
export const SPR = { puff: 0, star: 1, zzz: 2, heart: 3, ring: 4, spark: 5, bang: 6, glow: 7 };

class Particles {
  constructor(max = 500) {
    this.max = max; this.list = [];
    const g = (this.geo = new THREE.BufferGeometry());
    this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 4); this.d = new Float32Array(max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aD', new THREE.BufferAttribute(this.d, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: spriteAtlas() }, px: { value: 1 } },
      vertexShader: 'attribute vec4 aC;attribute vec3 aD;varying vec4 vC;varying vec2 vD;uniform float px;void main(){vC=aC;vD=aD.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=aD.x*px/-m.z;}',
      fragmentShader: 'uniform sampler2D map;varying vec4 vC;varying vec2 vD;void main(){vec2 p=gl_PointCoord-.5;float c=cos(vD.y),s=sin(vD.y);p=mat2(c,s,-s,c)*p;if(max(abs(p.x),abs(p.y))>.49)discard;vec4 t=texture2D(map,vec2((vD.x+p.x+.5)/8.,p.y+.5));gl_FragColor=vec4(vC.rgb,vC.a*t.a);if(gl_FragColor.a<.01)discard;\n#include <colorspace_fragment>\n}',
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  add(o) { if (this.list.length >= this.max) this.list.shift(); const c = new THREE.Color(o.color || '#ffffff'); this.list.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 1, size: 0.5, grow: 0, spr: 0, rot: 0, vr: 0, a: 1, ...o, r: c.r, gg: c.g, b: c.b, t: 0 }); }
  burst(n, f) { for (let i = 0; i < n; i++) this.add(f(i)); }
  update(dt) {
    let k = 0;
    this.list = this.list.filter((o) => (o.t += dt) < o.life);
    for (const o of this.list) {
      const f = Math.exp(-o.drag * dt); o.vx *= f; o.vz *= f; o.vy = o.vy * f - o.g * dt;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rot += o.vr * dt;
      const u = o.t / o.life, a = o.a * Math.min(1, u * 8) * (1 - u * u);
      this.p.set([o.x, o.y, o.z], k * 3); this.c.set([o.r, o.gg, o.b, a], k * 4); this.d.set([o.size * (1 + o.grow * u), o.spr, o.rot + (o.wob ? Math.sin(o.t * 4) * 0.3 : 0)], k * 3); k++;
    }
    this.geo.setDrawRange(0, k);
    for (const n of ['position', 'aC', 'aD']) this.geo.attributes[n].needsUpdate = true;
  }
}

const MAXF = 48, MAXP = 260;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const lerp = (a, b, k) => a + (b - a) * k;

export class Scene {
  constructor(canvas) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
    this.maxPR = 2; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.friend = FRIENDS[0]; this.time = 0; this.shake = 0; this.look = {}; this.sleep = 0; this.jolt = 0; this.yawn = 0; this.asleep = false;
    const s = (this.scene = new THREE.Scene());
    this.camera = new THREE.PerspectiveCamera(32, 1, 1, 160);
    s.fog = new THREE.Fog('#3b3f8f', 44, 82);
    this.hemi = new THREE.HemisphereLight('#c9d4ff', '#7d6390', 1.05); s.add(this.hemi);
    const key = (this.key = new THREE.DirectionalLight('#ffe7bf', 3.0)); key.position.set(-9.5, 14.5, 7.5); key.target.position.set(1, 0, 0);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera; sc.left = -13; sc.right = 13; sc.top = 10; sc.bottom = -10; sc.near = 2; sc.far = 42; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 5; s.add(key, key.target);
    const rim = new THREE.DirectionalLight('#8fb4ff', 0.9); rim.position.set(8, 6, -12); s.add(rim);
    this.buildSky(); this.buildBed(); this.buildQuilt(); this.buildActors();
    this.fx = new Particles(); s.add(this.fx.mesh);
    this.setTheme(0);
  }

  buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, res: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 a,b,c;uniform vec2 res;void main(){vec2 u=gl_FragCoord.xy/res;float t=1.-u.y+.1*sin(u.x*3.1);vec3 k=t<.55?mix(a,b,t/.55):mix(b,c,(t-.55)/.55);gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}',
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), this.skyMat); this.skyMat.depthTest = false; this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.scene.add(this.sky);
    const n = 260, p = new Float32Array(n * 3), rnd = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < n; i++) { const a = rnd(i) * 6.283, h = -0.95 + rnd(i + 500) * 1.2, k = Math.sqrt(Math.max(0, 1 - h * h)); p.set([Math.cos(a) * k * 58, h * 58, Math.sin(a) * k * 58], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.scene.add((this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff6d8', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false, depthWrite: false, depthTest: false })))); this.stars.renderOrder = -9; this.stars.frustumCulled = false;
    // soft clouds drifting under and around the bed
    const cg = new THREE.SphereGeometry(1, 18, 12), cm = (this.cloudMat = new THREE.MeshLambertMaterial({ color: '#8f8fd0', emissive: '#2c2a66' }));
    this.clouds = new THREE.InstancedMesh(cg, cm, 150); this.cloudData = [];
    for (let i = 0; i < 25; i++) {
      const a = (i / 25) * 6.283 + rnd(i) * 0.4, R = 12 + rnd(i + 40) * 20, cx = Math.cos(a) * R * 1.3, cz = Math.sin(a) * R, cy = -17 - rnd(i + 80) * 8, S = 2.4 + rnd(i + 120) * 2.2;
      for (let k = 0; k < 6; k++) this.cloudData.push({ x: cx + (k - 2.5) * S * 0.8, y: cy + (k % 2 ? 0.35 : 0) * S, z: cz + (rnd(i * 9 + k) - 0.5) * S * 1.4, s: S * (0.75 + rnd(i * 7 + k) * 0.6 - Math.abs(k - 2.5) * 0.12), ph: i });
    }
    this.clouds.frustumCulled = false; this.scene.add(this.clouds);
  }

  buildBed() {
    const g = (this.bed = new THREE.Group()), wood = new THREE.MeshStandardMaterial({ color: '#b9784c', roughness: 0.7 }), dark = new THREE.MeshStandardMaterial({ color: '#8f5635', roughness: 0.75 }), sheet = new THREE.MeshStandardMaterial({ color: '#f3eefc', roughness: 1 });
    const box = (w, h, d, m, x, y, z) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; g.add(e); return e; };
    box(19.4, 1.5, 9.7, sheet, 1.75, -0.88, 0); box(19.8, 0.8, 10.3, wood, 1.8, -2.1, 0);
    for (const x of [-7.4, 11.1]) for (const z of [-4.6, 4.6]) { box(0.7, 1.6, 0.7, dark, x, -3.1, z); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), dark); b.position.set(x, -4, z); g.add(b); }
    const sh = new THREE.Shape(); sh.moveTo(-5.4, -2.2); sh.lineTo(-5.4, 1.7); sh.bezierCurveTo(-5.4, 3.3, -3.4, 2.7, -2.6, 3.4); sh.bezierCurveTo(-1.4, 4.5, 1.4, 4.5, 2.6, 3.4); sh.bezierCurveTo(3.4, 2.7, 5.4, 3.3, 5.4, 1.7); sh.lineTo(5.4, -2.2); sh.closePath();
    const hb = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 4, curveSegments: 20 }), wood); hb.rotation.y = -Math.PI / 2; hb.position.set(12, 0, 0); hb.castShadow = hb.receiveShadow = true; g.add(hb);
    for (const s of [1, -1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 14), dark); k.position.set(11.8, 2.75, s * 5.15); k.castShadow = true; g.add(k); }
    const pg = new THREE.BoxGeometry(2.7, 1.25, 7.2, 14, 8, 22), pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / 1.35, y = pp.getY(i) / 0.625, z = pp.getZ(i) / 3.6, k = Math.pow(Math.max(0, 1 - x ** 4) * Math.max(0, 1 - z ** 6), 0.4); pp.setY(i, y * 0.625 * (0.12 + 1.0 * k)); pp.setX(i, x * 1.35 * (1 - 0.06 * (1 - z * z))); pp.setZ(i, z * 3.6 * (1 - 0.03 * (1 - x * x))); }
    pg.computeVertexNormals(); const pillow = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: '#fdf8ff', roughness: 1 })); pillow.position.set(10.35, 0.85, 0); pillow.rotation.z = 0.5; pillow.castShadow = pillow.receiveShadow = true; g.add(pillow);
    // the folded top of the quilt: a soft wall for the sheep
    const fold = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 9.2, 10, 22), (this.foldMat = new THREE.MeshStandardMaterial({ color: '#f7e3b5', roughness: 1 }))); fold.rotation.x = Math.PI / 2; fold.position.set(7.95, 0.22, 0); fold.castShadow = fold.receiveShadow = true; g.add(fold);
    this.child = makeChild(); this.child.root.position.set(9.55, 1.95, 0); this.child.root.scale.setScalar(1.12); g.add(this.child.root);
    this.scene.add(g);
  }

  buildQuilt() {
    const g = (this.clothGeo = new THREE.BufferGeometry()), n = NX * NZ, pos = (this.cPos = new Float32Array(n * 3)), nor = (this.cNor = new Float32Array(n * 3)), uv = new Float32Array(n * 2), idx = [];
    this.puffs = new Float32Array(n); this.Y = new Float32Array(n);
    for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) {
      const x = BED.x0 + i * CELL, z = BED.z0 + j * CELL;
      pos[k * 3] = x; pos[k * 3 + 2] = z; nor[k * 3 + 1] = 1; uv[k * 2] = i / (NX - 1); uv[k * 2 + 1] = j / (NZ - 1); this.puffs[k] = puff(x, z);
      if (i < NX - 1 && j < NZ - 1) idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.moonU = { mP: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, mC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, mK: { value: [0, 0, 0, 0] }, mN: { value: 0 }, uT: { value: 0 }, hP: { value: new THREE.Vector4() }, hL: { value: new THREE.Vector4() } };
    const mat = (this.clothMat = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide }));
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.moonU);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 mP[4];uniform vec3 mC[4];uniform float mK[4];uniform int mN;uniform float uT;uniform vec4 hP;uniform vec4 hL;vec3 moonE=vec3(0.);')
        .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 bp=vMapUv*vec2(${W.toFixed(1)},${D.toFixed(1)})+vec2(${BED.x0.toFixed(1)},${BED.z0.toFixed(1)});
        for(int i=0;i<4;i++){ if(i>=mN)break; vec2 q=(bp-mP[i].xy)/mP[i].z; float d=length(q),aa=fwidth(d)+.003,gl=mP[i].w; vec3 th=mC[i];
          float pulse=.5+.5*sin(uT*2.4-d*3.);
          if(d<1.08){ vec3 inner=mix(vec3(.022,.03,.15),th*.2,mK[i]); float body=1.-smoothstep(1.-aa,1.+aa,d);
            diffuseColor.rgb=mix(diffuseColor.rgb,inner,body);
            float cres=(1.-smoothstep(.52-aa,.52+aa,length(q-vec2(-.04,.02))))*smoothstep(.44-aa,.44+aa,length(q-vec2(.22,-.13)));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.86,.5),cres); moonE+=vec3(1.,.72,.3)*cres*(.32+.25*pulse+gl);
            for(int s=0;s<3;s++){ vec2 c=s==0?vec2(.33,-.18):s==1?vec2(.5,.26):vec2(.12,.16)+vec2(.14,-.02); float ds=length(q-c); float st=1.-smoothstep(.035,.035+aa,ds); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.95,.75),st); moonE+=vec3(.8,.7,.4)*st*pulse; }
            float ang=atan(q.y,q.x); float dash=step(.42,fract(ang*28./6.2831853)); float rs=1.-smoothstep(.022,.022+aa,abs(d-.86)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.95,.82),rs*dash);
            float rim=1.-smoothstep(.045,.045+aa,abs(d-.985)); diffuseColor.rgb=mix(diffuseColor.rgb,th,rim); moonE+=th*rim*(.22+.25*pulse+gl); }
          moonE+=th*exp(-max(d-1.,0.)*5.5)*step(1.,d)*(.14+.12*pulse+gl*.9); }
        { vec2 hq=bp-hP.xy; float hc=cos(hP.z),hs=sin(hP.z); vec2 fc=vec2(-hs*hq.x+hc*hq.y,hc*hq.x+hs*hq.y)/hP.w; // x: sideways, y: towards the viewer
          if(abs(fc.x)<1.1&&fc.y>.2&&fc.y<1.7){ float a2=fwidth(fc.x)+fwidth(fc.y)+.004; vec3 ink=vec3(.035,.025,.07);
            float sg=sign(fc.x); vec2 e=vec2(abs(fc.x)-.37,(fc.y-.78)/hL.z); float de=length(e);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.32,.3),.5*(1.-smoothstep(.05,.2,length(vec2(abs(fc.x)-.72,fc.y-1.06)))));
            float wide=step(.3,hL.z); float lid=1.-smoothstep(.04,.04+a2,length(vec2(max(abs(e.x)-.2,0.),fc.y-(.74+e.x*e.x*2.2+e.x*.25)))); diffuseColor.rgb=mix(diffuseColor.rgb,ink,mix(lid,1.-smoothstep(.255,.255+a2,de),wide)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),wide*(1.-smoothstep(.215,.215+a2,de)));
            vec2 pe=vec2(e.x*sg,e.y)-hL.xy*.085; float dp=length(pe); float inE=wide*(1.-smoothstep(.205,.205+a2,de));
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,(1.-smoothstep(.135,.135+a2,dp))*inE); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),(1.-smoothstep(.045,.045+a2,length(pe-vec2(-.045,-.05))))*inE);
            vec2 q=vec2(fc.x,fc.y-1.05); float sm=(1.-smoothstep(.03,.03+a2,abs(length(q)-.17)))*smoothstep(.0,.05,q.y); float op=1.-smoothstep(.1,.1+a2,length(q-vec2(0.,.12)));
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,mix(sm,op,hL.w)); } }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=moonE;');
    };
    this.cloth = new THREE.Mesh(g, mat); this.cloth.castShadow = this.cloth.receiveShadow = true; this.cloth.frustumCulled = false; this.scene.add(this.cloth);

    // the overhang: one ribbon around the three open sides, continuing the pattern
    const path = [], add = (x, z, ox, oz) => path.push({ x, z, ox, oz });
    for (let i = NX - 1; i >= 0; i -= 2) add(BED.x0 + i * CELL, BED.z0, 0, -1);
    for (let k = 1; k < 7; k++) { const a = (k / 7) * Math.PI / 2; add(BED.x0, BED.z0, -Math.sin(a), -Math.cos(a)); }
    for (let j = 0; j < NZ; j += 2) add(BED.x0, BED.z0 + j * CELL, -1, 0);
    for (let k = 1; k < 7; k++) { const a = (k / 7) * Math.PI / 2; add(BED.x0, BED.z1, -Math.cos(a), Math.sin(a)); }
    for (let i = 0; i < NX; i += 2) add(BED.x0 + i * CELL, BED.z1, 0, 1);
    const rows = 9, L = path.length, sp = (this.sPos = new Float32Array(L * rows * 3)), su = new Float32Array(L * rows * 2), si = []; this.path = path; this.sBase = new Float32Array(L * rows);
    let run = 0;
    for (let i = 0; i < L; i++) {
      const p = path[i]; if (i) run += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) + 0.12;
      for (let j = 0; j < rows; j++) {
        const t = j / (rows - 1), k = (i * rows + j) * 3, wave = Math.sin(run * 2.1) * 0.24 + Math.sin(run * 3.7 + 1) * 0.12, out = 0.34 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2) + wave * t, len = 2.55 + 0.12 * Math.sin(run * 1.3);
        sp[k] = p.x + p.ox * out; sp[k + 1] = this.sBase[i * rows + j] = -len * (t < 0.18 ? t * t * 2.8 : t - 0.0893); sp[k + 2] = p.z + p.oz * out;
        su[(i * rows + j) * 2] = (p.x + p.ox * t * len - BED.x0) / W; su[(i * rows + j) * 2 + 1] = (p.z + p.oz * t * len - BED.z0) / D;
        if (i < L - 1 && j < rows - 1) { const a = i * rows + j, b = a + rows; si.push(a, a + 1, b, b, a + 1, b + 1); }
      }
    }
    const sg = (this.skirtGeo = new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.BufferAttribute(su, 2)); sg.setIndex(si); sg.computeVertexNormals(); this.rows = rows;
    this.skirtMat = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide });
    const skirt = new THREE.Mesh(sg, this.skirtMat); skirt.castShadow = skirt.receiveShadow = true; skirt.frustumCulled = false; this.scene.add(skirt);
  }

  buildActors() {
    const P = sheepParts(), std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...o });
    const inst = (g, m, n = MAXF, colors = false) => { const e = new THREE.InstancedMesh(g, m, n); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.count = 0; if (colors) e.setColorAt(0, new THREE.Color('#fff')); this.scene.add(e); return e; };
    this.wool = inst(P.wool, std({ roughness: 1 }), MAXF, true); this.tuft = inst(P.tuft, std({ roughness: 1 }), MAXF, true); this.face = inst(P.face, std({ roughness: 0.6 })); this.legs = inst(P.legs, std()); this.horns = inst(P.horns, std()); this.wolves = inst(wolfGeometry(), std({ roughness: 0.75 }), 8);
    this.btns = inst(buttonGeometry(), std({ roughness: 0.45 }), 12, true);
    this.posts = inst(postGeometry(), new THREE.MeshStandardMaterial({ color: '#fff4dd', roughness: 0.7, emissive: '#3a3040' }), MAXP); this.rails = inst(new THREE.BoxGeometry(1, 0.1, 0.13), new THREE.MeshStandardMaterial({ color: '#ffe6bd', roughness: 0.75, emissive: '#3a3040' }), MAXP * 2);
    this.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 18), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),v));float h=pow(max(0.,dot(normalize(n),normalize(vec3(-.5,.7,.6)))),40.);gl_FragColor=vec4(mix(vec3(.65,.8,1.),vec3(1.),f)+h,.1+.75*f*f*f+h*.8);\n#include <colorspace_fragment>\n}' }), MAXF);
    this.bubbles.frustumCulled = false; this.bubbles.count = 0; this.bubbles.renderOrder = 4; this.scene.add(this.bubbles);
  }

  setTheme(i) {
    if (this.themeId === i) return; this.themeId = i;
    const t = (this.theme = QUILT_THEMES[i % QUILT_THEMES.length]);
    this.clothMat.map?.dispose(); const map = quiltTexture(t, this.lowEnd ? 160 : 256); this.clothMat.map = this.skirtMat.map = map; this.clothMat.needsUpdate = this.skirtMat.needsUpdate = true;
    this.foldMat.color.set(t.piping); this.skyMat.uniforms.a.value.set(t.sky[0]); this.skyMat.uniforms.b.value.set(t.sky[1]); this.skyMat.uniforms.c.value.set(t.sky[2]);
    this.scene.fog.color.set(t.sky[1]); this.cloudMat.color.set(t.sky[2]).lerp(C.set('#ffffff'), 0.35); this.cloudMat.emissive.set(t.sky[1]).multiplyScalar(0.55);
  }

  reset(sim) {
    this.look = {}; this.asleep = false; this.fencePts = []; this.jolt = 0;
    for (const f of sim.fences) { const L = Math.hypot(f.bx - f.ax, f.bz - f.az), n = Math.max(1, Math.round(L / 0.6)), row = []; for (let i = 0; i <= n; i++) row.push([f.ax + ((f.bx - f.ax) * i) / n, f.az + ((f.bz - f.az) * i) / n]); this.fencePts.push(row); }
  }

  // ---- camera ---------------------------------------------------------------------------------
  resize(w, h, inset = { top: 0, bottom: 0 }) {
    this.w = w; this.h = h; this.inset = inset;
    this.renderer.setPixelRatio(Math.min(this.maxPR, window.devicePixelRatio || 1)); this.renderer.setSize(w, h, false);
    this.portrait = w / h < 0.92;
    const cam = this.camera; cam.aspect = w / h; cam.fov = this.portrait ? 30 : 32;
    const el = (this.portrait ? 61 : 53) * (Math.PI / 180), dir = this.portrait ? new THREE.Vector3(-Math.cos(el), Math.sin(el), 0) : new THREE.Vector3(0, Math.sin(el), Math.cos(el));
    const pts = []; for (const z of [-5.35, 5.35]) { pts.push([-8.4, -0.6, z], [-8.3, 0.2, z], [8, 0.4, z]); } pts.push([-8.4, -1.3, 0], [9.6, 3.9, -1.1], [9.6, 3.9, 1.1], [11.2, 2.4, 0]);
    if (this.portrait) pts.push([10.8, 3.7, 0]); else pts.push([11.4, 0, 3], [0, -1.5, 5.4]);
    const target = new THREE.Vector3(1, 0, 0), right = new THREE.Vector3(), up = new THREE.Vector3(); let dist = 40;
    const yTop = 1 - (2 * inset.top) / h - 0.02, yBot = -1 + (2 * inset.bottom) / h + 0.03;
    for (let it = 0; it < 24; it++) {
      cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of pts) { V.set(...p).project(cam); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); }
      const s = Math.max((x1 - x0) / 1.95, (y1 - y0) / (yTop - yBot)), hh = Math.tan((cam.fov * Math.PI) / 360) * dist;
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
      target.addScaledVector(right, ((x0 + x1) / 2) * hh * cam.aspect).addScaledVector(up, ((y0 + y1) / 2 - (yTop + yBot) / 2) * hh);
      dist *= lerp(1, s, 0.85);
    }
    cam.near = Math.max(1, dist - 30); cam.far = dist + 130; cam.updateProjectionMatrix(); this.scene.fog.near = dist + 2; this.scene.fog.far = dist + 40;
    this.camBase = cam.position.clone(); this.camTarget = target.clone(); this.camUp = up.clone(); this.camRight = right.clone();
    const px = this.renderer.getPixelRatio(); this.skyMat.uniforms.res.value.set(w * px, h * px); this.fx.mat.uniforms.px.value = (h * px) / (2 * Math.tan((cam.fov * Math.PI) / 360));
  }
  pick(px, py) { // screen pixel to bed coordinates
    V.set((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const t = (0.25 - this.camera.position.y) / V.y; return [this.camera.position.x + V.x * t, this.camera.position.z + V.z * t];
  }
  project(x, y, z) { V.set(x, y, z).project(this.camera); return [((V.x + 1) / 2) * this.w, ((1 - V.y) / 2) * this.h]; }

  // ---- per frame ------------------------------------------------------------------------------
  surface(sim, x, z) { return sim.heightAt(x, z) + puff(Math.max(BED.x0, Math.min(BED.x1, x)), Math.max(BED.z0, Math.min(BED.z1, z))); }

  // Ears face the camera so the shape reads at a glance; long shapes (dino, snail) turn with the movement instead.
  frontAngle(h) {
    const cam = this.portrait ? Math.PI : Math.PI / 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let want;
    if (this.friend.profile) { const side = this.portrait ? h.vz : h.vx; if (Math.abs(side) > 0.8) this.side = Math.sign(side); want = (this.portrait ? Math.PI / 2 : 0) + ((this.side ?? 1) < 0 ? Math.PI - 0.35 : 0.35) * (this.portrait ? 1 : 1); }
    else want = cam + Math.max(-0.6, Math.min(0.6, wrap(h.heading - cam) * 0.4)) * Math.min(1, Math.hypot(h.vx, h.vz) / 3);
    this.front = (this.front ?? want) + wrap(want - (this.front ?? want)) * 0.16; return this.front;
  }

  updateCloth(sim) {
    const { H } = sim, { Y, puffs, cPos, cNor } = this, h = sim.hill, n = NX * NZ;
    for (let k = 0; k < n; k++) Y[k] = H[k] + puffs[k];
    // shape of whoever is under there
    const scale = Math.min(1.25, (h.height / 1.45) * 0.72 + 0.3), fr = this.frontAngle(h), c = Math.cos(fr), s = Math.sin(fr), grow = 0.75 + 0.25 * Math.min(1, h.height);
    for (const b of this.friend.bumps) {
      const wag = b.wag ? Math.sin(this.time * 7 + b.f) * b.wag * 0.5 : 0, bs = b.s + wag, bx = h.x + (b.f * c - bs * s) * grow, bz = h.z + (b.f * s + bs * c) * grow, R = b.r;
      const i0 = Math.max(0, Math.ceil((bx - R - BED.x0) / CELL)), i1 = Math.min(NX - 1, Math.floor((bx + R - BED.x0) / CELL)), j0 = Math.max(0, Math.ceil((bz - R - BED.z0) / CELL)), j1 = Math.min(NZ - 1, Math.floor((bz + R - BED.z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(BED.x0 + i * CELL - bx, BED.z0 + j * CELL - bz) / R; if (d < 1) Y[j * NX + i] += b.a * scale * (1 - Math.pow(d, b.p)); }
    }
    for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) {
      const gx = (Y[i < NX - 1 ? k + 1 : k] - Y[i > 0 ? k - 1 : k]) / (CELL * (i > 0 && i < NX - 1 ? 2 : 1)), gz = (Y[j < NZ - 1 ? k + NX : k] - Y[j > 0 ? k - NX : k]) / (CELL * (j > 0 && j < NZ - 1 ? 2 : 1)), l = 1 / Math.sqrt(1 + gx * gx + gz * gz);
      cPos[k * 3 + 1] = Y[k]; cNor[k * 3] = -gx * l; cNor[k * 3 + 1] = l; cNor[k * 3 + 2] = -gz * l;
    }
    this.clothGeo.attributes.position.needsUpdate = this.clothGeo.attributes.normal.needsUpdate = true;
    const { path, sPos, sBase, rows } = this;
    for (let i = 0; i < path.length; i++) { const p = path[i], k = Math.round((p.z - BED.z0) / CELL) * NX + Math.round((p.x - BED.x0) / CELL), top = Y[k]; for (let j = 0; j < rows; j++) sPos[(i * rows + j) * 3 + 1] = sBase[i * rows + j] + top * (1 - j / rows); }
    this.skirtGeo.attributes.position.needsUpdate = true;
    sim.moons.forEach((m, i) => { this.moonU.mP.value[i].set(m.x, m.z, m.r, m.glow); C.set(m.color ? WOOL[m.color] : '#ffd98a'); this.moonU.mC.value[i].set(C.r, C.g, C.b); this.moonU.mK.value[i] = m.color ? 0.62 : 0; }); this.moonU.mN.value = sim.moons.length;
    const cam = this.portrait ? Math.PI : Math.PI / 2, va = Math.min(1, Math.hypot(h.vx, h.vz) / 4), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); this.faceA = (this.faceA ?? cam) + wrap(cam + Math.max(-0.5, Math.min(0.5, -wrap(cam - h.heading) * 0.35)) * va - (this.faceA ?? cam)) * 0.14;
    const cf = Math.cos(this.faceA), sf = Math.sin(this.faceA), k = va * 0.9 / (Math.hypot(h.vx, h.vz) || 1), size = 0.62 + 0.38 * Math.min(1, h.raise * 1.1 + (h.hopT < 0.34 ? 0.6 : 0)), blink = this.time % 4.3 < 0.12 ? 0.12 : 1;
    this.eyeX = lerp(this.eyeX ?? 0, (-sf * h.vx + cf * h.vz) * k, 0.2); this.eyeY = lerp(this.eyeY ?? 0, (cf * h.vx + sf * h.vz) * k, 0.2);
    this.moonU.hP.value.set(h.x, h.z, this.faceA, size); this.moonU.hL.value.set(this.eyeX, this.eyeY, blink, h.hopT < 0.45 ? 1 : 0); this.moonU.uT.value = this.time;
  }

  updateFlock(sim, dt) {
    let nw = 0, nl = 0, nh = 0, nwolf = 0, nb = 0;
    for (const s of sim.flock) {
      const o = this.look[s.id] || (this.look[s.id] = { q: new THREE.Quaternion().setFromAxisAngle(UP, -s.face), tuck: s.dropping ? 1 : 0, x: s.x, z: s.z, sq: 0, face: s.face, wasAir: s.air });
      const dx = s.x - o.x, dz = s.z - o.z, dist = Math.hypot(dx, dz), sp = Math.hypot(s.vx, s.vz), standing = !s.air && s.state === 'live' && s.calm > 0.22;
      o.x = s.x; o.z = s.z;
      if (o.wasAir && !s.air) o.sq = 1; o.wasAir = s.air; o.sq = Math.max(0, o.sq - dt * 5);
      if (sp > 0.8) o.face = Math.atan2(s.vz, s.vx); if (s.kind === 'wolf' && standing && s.walk) { o.face = s.face; }
      if (standing) {
        if (s.kind !== 'wolf') { const want = (this.portrait ? Math.PI : Math.PI / 2) + Math.sin(s.id * 2.4) * 0.9, da = Math.atan2(Math.sin(want - o.face), Math.cos(want - o.face)); o.face += da * (1 - Math.exp(-1.6 * dt)); }
        Q.setFromAxisAngle(UP, -o.face + Math.sin(this.time * 0.6 + s.id * 2) * 0.35); o.q.slerp(Q, 1 - Math.exp(-9 * dt)); o.tuck = lerp(o.tuck, 0, 1 - Math.exp(-10 * dt)); }
      else {
        o.tuck = lerp(o.tuck, 1, 1 - Math.exp(-18 * dt));
        const spin = s.air || s.state === 'falling' ? (sp * 0.9 + 2) * dt / s.r : dist / s.r;
        if (spin > 1e-5 && (dist > 1e-6 || s.air)) { const a = dist > 1e-6 ? [dz / dist, 0, -dx / dist] : [1, 0, 0]; V.set(...a); Q.setFromAxisAngle(V, Math.min(spin, 0.6) * (s.dropping ? 0.3 : 1)); o.q.premultiply(Q); }
      }
      let scale = s.r * 1.08, x = s.x, z = s.z, stand = 0.3 * (1 - o.tuck), y;
      if (s.state === 'counted') {
        const t = s.t / 1.6, m = s.moon, k = 1 - (1 - t) ** 2; x = lerp(s.x, m.x, Math.min(1, t * 3)); z = lerp(s.z, m.z, Math.min(1, t * 3)); y = s.y + s.r + 0.2 + k * 3.6; scale *= t < 0.12 ? 1 + t * 2 : t > 0.72 ? Math.max(0.001, 1 - (t - 0.72) / 0.28) : 1.22;
        Q.setFromAxisAngle(UP, -Math.PI * 0.8 + Math.sin(this.time * 2) * 0.4); o.q.slerp(Q, 1 - Math.exp(-8 * dt)); o.tuck = 1;
        if (t > 0.05 && nb < MAXF) { const bs = scale * 1.55 * Math.min(1, (t - 0.05) * 8); M.compose(V.set(x, y, z), Q2.identity(), SC.set(bs, bs, bs)); this.bubbles.setMatrixAt(nb++, M); }
      } else y = (s.air || s.state === 'falling' ? s.y : this.surface(sim, s.x, s.z)) + s.r * (0.92 + stand);
      const breathe = standing ? Math.sin(this.time * 3 + s.id) * 0.018 : 0, sq = Math.sin(o.sq * Math.PI) * 0.16, hopw = s.kind === 'wolf' && standing && s.boo <= 1.2 ? Math.abs(Math.sin((s.walk || 0) * 9)) * 0.12 : 0;
      SC.set(scale * (1 + sq * 0.6), scale * (1 - sq + breathe), scale * (1 + sq * 0.6)); M.compose(V.set(x, y + hopw, z), o.q, SC);
      if (s.kind === 'wolf') { if (nwolf < 8) this.wolves.setMatrixAt(nwolf++, M); continue; }
      if (nw >= MAXF) continue;
      C.set(s.kind === 'gold' ? '#ffc93c' : WOOL[s.color]);
      this.wool.setMatrixAt(nw, M); this.wool.setColorAt(nw, C); this.tuft.setMatrixAt(nw, M); this.tuft.setColorAt(nw, C); this.face.setMatrixAt(nw, M); nw++;
      if (s.kind === 'ram' && nh < MAXF) this.horns.setMatrixAt(nh++, M);
      if (o.tuck < 0.95) { V2.set(0, 0.55 * o.tuck, 0).applyQuaternion(o.q).multiplyScalar(scale); M.compose(V.add(V2), o.q, SC.set(scale, scale * (1 - o.tuck * 0.85), scale)); this.legs.setMatrixAt(nl++, M); }
    }
    const fin = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = n > 0; };
    fin(this.wool, nw); fin(this.tuft, nw); fin(this.face, nw); fin(this.legs, nl); fin(this.horns, nh); fin(this.wolves, nwolf); fin(this.bubbles, nb);
    let i = 0; for (const b of sim.buttons) { const k = Math.sin(b.hit * Math.PI * 3) * b.hit * 0.22; M.compose(V.set(b.x, this.surface(sim, b.x, b.z) - 0.02, b.z), Q.setFromAxisAngle(UP, i * 1.1), SC.set(b.r * (1 + k), b.r * 1.15 * (1 - k * 1.4), b.r * (1 + k))); this.btns.setMatrixAt(i, M); this.btns.setColorAt(i, C.set(this.theme.button[i % 2])); i++; } fin(this.btns, i);
    let np = 0, nr = 0;
    for (const row of this.fencePts || []) row.forEach(([px, pz], k) => {
      const y = this.surface(sim, px, pz), nx = row[Math.min(k + 1, row.length - 1)], pv = row[Math.max(k - 1, 0)], ang = -Math.atan2(nx[1] - pv[1], nx[0] - pv[0]);
      if (np < MAXP) { M.compose(V.set(px, y, pz), Q.setFromAxisAngle(UP, ang), SC.set(1, 1, 1)); this.posts.setMatrixAt(np++, M); }
      if (k + 1 < row.length) { const y2 = this.surface(sim, nx[0], nx[1]), ex = nx[0] - px, ez = nx[1] - pz, ey = y2 - y, L = Math.hypot(ex, ey, ez); Q.setFromUnitVectors(V2.set(1, 0, 0), V.set(ex / L, ey / L, ez / L)); for (const hh of [0.2, 0.42]) if (nr < MAXP * 2) { M.compose(V.set(px + ex / 2, (y + y2) / 2 + hh, pz + ez / 2), Q, SC.set(L, 1, 1)); this.rails.setMatrixAt(nr++, M); } }
    });
    fin(this.posts, np); fin(this.rails, nr);
  }

  updateChild(sim, dt) {
    const c = this.child, t = this.time; this.jolt = Math.max(0, this.jolt - dt * 0.9); this.yawn = Math.max(0, this.yawn - dt * 0.7);
    const target = this.asleep ? 1 : Math.max(0, Math.min(0.78, this.sleep) - this.jolt * 1.2); this.lid = lerp(this.lid ?? 0, target, 1 - Math.exp(-(this.jolt > 0.5 ? 14 : 4) * dt));
    const blink = !this.asleep && t % 3.7 < 0.13 ? 1 : 0, L = Math.max(this.lid, blink);
    const h = sim.hill, ex = 9.55 - h.x, ez = h.z, yaw = Math.max(-0.7, Math.min(0.7, Math.atan2(ez, ex))), pitch = Math.max(-0.2, Math.min(0.5, 1.6 / ex));
    for (const e of c.eyes) { e.lid.rotation.z = lerp(-1.32 - this.jolt * 0.2, 0.72, L); e.lower.rotation.z = Math.PI + lerp(1.05, 0.55, L); e.look.rotation.set(0, lerp(yaw * 0.75, 0, this.lid), lerp(pitch, 0.2, this.lid)); }
    const yaw0 = this.portrait ? 0 : 0.62, nod = this.asleep ? 1 : 0; this.nod = lerp(this.nod ?? 0, nod, 1 - Math.exp(-2.5 * dt));
    c.head.rotation.set(this.nod * -0.32 + Math.sin(t * 0.9) * 0.02, yaw0 + yaw * 0.25 * (1 - this.nod), -0.16 + this.lid * 0.2 * (0.6 + 0.4 * Math.sin(t * 1.3)) + this.nod * 0.12); c.head.position.y = -this.nod * 0.22 + Math.sin(t * 1.4) * 0.02 * (1 + this.nod * 2); c.root.position.y = 1.95 + this.jolt * 0.25;
    const y = Math.sin(Math.min(1, this.yawn) * Math.PI); c.mouth.scale.set(0.35 + y * 0.25, lerp(this.asleep ? 0.22 : 0.3, 1.35, Math.max(y, this.jolt * 0.8)), lerp(1, 0.85, y));
    if (this.asleep && (this.zT = (this.zT || 0) - dt) <= 0) { this.zT = 0.55; const p = c.root.position; this.fx.add({ x: p.x - 0.6, y: p.y + 1.1, z: p.z + 0.5, vx: this.portrait ? 0 : -0.5, vy: 1.1, vz: this.portrait ? 0.6 : 0, spr: SPR.zzz, size: 0.5, grow: 1.2, life: 2.4, color: '#dfe6ff', wob: 1 }); }
  }

  render(sim, dt) {
    this.time += dt; this.shake = Math.max(0, this.shake - dt * 2.6);
    this.updateCloth(sim); this.updateFlock(sim, dt); this.updateChild(sim, dt); this.fx.update(dt);
    this.cloudData.forEach((c, i) => { M.makeScale(c.s * 1.25, c.s * 0.62, c.s).setPosition(c.x + Math.sin(this.time * 0.12 + c.ph) * 1.2, c.y + Math.sin(this.time * 0.3 + c.ph * 2) * 0.25, c.z); this.clouds.setMatrixAt(i, M); }); this.clouds.instanceMatrix.needsUpdate = true;
    this.stars.material.opacity = 0.62 + Math.sin(this.time * 1.7) * 0.12;
    const cam = this.camera, k = this.calm ? 0 : this.shake * this.shake * 0.35; cam.position.copy(this.camBase).addScaledVector(this.camRight, Math.sin(this.time * 61) * k + Math.sin(this.time * 0.25) * 0.12).addScaledVector(this.camUp, Math.cos(this.time * 53) * k);
    cam.lookAt(this.camTarget); this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    this.renderer.render(this.scene, cam);
  }

  degrade() { // step quality down on slow devices
    if (this.maxPR > 1.5) this.maxPR = 1.5; else if (this.maxPR > 1) this.maxPR = 1;
    else if (this.key.shadow.mapSize.x > 1024) { this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.map?.dispose(); this.key.shadow.map = null; }
    else if (this.maxPR > 0.75) this.maxPR = 0.75; else if (this.key.castShadow) this.key.castShadow = false; else return false;
    this.resize(this.w, this.h, this.inset); return true;
  }
}
