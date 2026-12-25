// All models are built from code: no external art files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const col = new THREE.Color();
export function tint(g, hex) {
  col.set(hex);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const strip = (g) => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'color'].includes(k)) h.deleteAttribute(k); return h; };
export const merge = (list) => mergeGeometries(list.map(strip));
export const ball = (r, hex, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 14) => {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, (seg * 0.7) | 0)); g.scale(sx, sy, sz); g.translate(x, y, z); return tint(g, hex);
};
const cyl = (r0, r1, h, hex, x, y, z, seg = 10) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y, z); return tint(g, hex); };

function woolGeometry() {
  // a sphere pushed out around evenly spread centres reads as curly wool
  const g = new THREE.IcosahedronGeometry(1, 9), p = g.attributes.position, v = new THREE.Vector3(), pts = [];
  const N = 34;
  for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let best = -1; for (const q of pts) best = Math.max(best, q.dot(v));
    const ang = Math.acos(Math.min(1, best)), k = Math.max(0, 1 - (ang / 0.36) ** 2);
    v.multiplyScalar(0.84 + 0.18 * Math.sqrt(k));
    p.setXYZ(i, v.x, v.y, v.z);
    const s = 0.8 + 0.2 * Math.sqrt(k); c.set([s, s, s * (0.98 + 0.02 * k)], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  // smooth normals from the displaced shape
  const m = new Map(), key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const k = key(i), e = m.get(k) || [0, 0, 0]; e[0] += n.getX(i); e[1] += n.getY(i); e[2] += n.getZ(i); m.set(k, e); }
  for (let i = 0; i < p.count; i++) { const e = m.get(key(i)), l = Math.hypot(...e) || 1; n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
  g.deleteAttribute('uv');
  return g;
}

const INK = '#453a52';
export function sheepParts() {
  const face = merge([
    ball(0.46, INK, 0.86, 0.2, 0, 0.92, 1.08, 0.86, 18),
    ball(0.17, INK, 0.72, 0.38, 0.5, 0.75, 0.5, 1.5), ball(0.17, INK, 0.72, 0.38, -0.5, 0.75, 0.5, 1.5),
    ball(0.135, '#ffffff', 1.2, 0.33, 0.19), ball(0.135, '#ffffff', 1.2, 0.33, -0.19),
    ball(0.075, '#15101f', 1.305, 0.33, 0.185), ball(0.075, '#15101f', 1.305, 0.33, -0.185),
    ball(0.06, '#f49ab0', 1.29, 0.1, 0, 0.6, 0.8, 1.4),
  ]);
  const legs = merge([[0.42, 0.36], [0.42, -0.36], [-0.42, 0.36], [-0.42, -0.36]].map(([x, z]) => cyl(0.13, 0.11, 0.62, INK, x, -1.0, z)));
  const tuft = ball(0.3, '#ffffff', 0.72, 0.68, 0, 1.1, 0.8, 1.15);
  const horns = [];
  for (const s of [1, -1]) { const t = new THREE.TorusGeometry(0.3, 0.12, 8, 16, Math.PI * 1.55); t.rotateY(s * 0.35); t.translate(0.72, 0.32, s * 0.62); horns.push(tint(t, '#d9a65c')); }
  return { wool: woolGeometry(), face, legs, tuft: merge([tuft]), horns: merge(horns) };
}

export function wolfGeometry() {
  const G = '#7d8596', D = '#5b6274', L = '#c9cfdb';
  const ear = (s) => { const g = new THREE.ConeGeometry(0.2, 0.46, 8); g.translate(0.62, 0.95, s * 0.3); return tint(g, D); };
  const tail = new THREE.SphereGeometry(0.28, 12, 10); tail.scale(1.9, 0.9, 0.9); tail.rotateZ(-0.6); tail.translate(-1.15, 0.3, 0);
  const tooth = (s) => { const g = new THREE.ConeGeometry(0.05, 0.14, 6); g.rotateX(Math.PI); g.translate(1.36, -0.02, s * 0.12); return tint(g, '#ffffff'); };
  return merge([
    ball(0.86, G, 0, 0, 0, 1.08, 0.92, 0.95, 20), ball(0.6, L, 0.1, -0.28, 0, 1.1, 0.8, 1.05, 16),
    ball(0.52, G, 0.74, 0.42, 0, 1, 0.95, 1, 16), ball(0.27, L, 1.18, 0.24, 0, 1.25, 0.8, 0.9), ball(0.1, '#241d30', 1.5, 0.32, 0),
    ear(1), ear(-1), tint(tail, D), tooth(1), tooth(-1),
    ball(0.11, '#ffe27a', 1.1, 0.58, 0.2), ball(0.11, '#ffe27a', 1.1, 0.58, -0.2), ball(0.055, '#241d30', 1.2, 0.58, 0.2), ball(0.055, '#241d30', 1.2, 0.58, -0.2),
    ...[[0.45, 0.4], [0.45, -0.4], [-0.45, 0.4], [-0.45, -0.4]].map(([x, z]) => cyl(0.15, 0.13, 0.5, D, x, -0.92, z)),
  ]);
}

export function buttonGeometry() {
  const pts = [[0, 0.2], [0.55, 0.2], [0.68, 0.3], [0.86, 0.34], [1, 0.24], [1, 0.02], [0.92, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.LatheGeometry(pts.reverse(), 36); tint(body, '#ffffff');
  const holes = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => cyl(0.1, 0.1, 0.03, '#6b4a55', a * 0.2, 0.2, b * 0.2, 14));
  const bar = (r) => { const g = new THREE.BoxGeometry(0.62, 0.045, 0.07); g.rotateY(r); g.translate(0, 0.225, 0); return tint(g, '#fff3dc'); };
  return merge([body, ...holes, bar(Math.PI / 4), bar(-Math.PI / 4)]);
}

export function postGeometry() {
  const s = new THREE.Shape(); s.moveTo(-0.085, 0); s.lineTo(0.085, 0); s.lineTo(0.085, 0.56); s.lineTo(0, 0.7); s.lineTo(-0.085, 0.56); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 });
  g.translate(0, -0.05, -0.045); g.deleteAttribute('uv'); return g;
}

export function makeChild() {
  const skin = '#c98a5f', root = new THREE.Group(), head = new THREE.Group();
  const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(geo, m); e.position.set(x, y, z); e.castShadow = true; e.receiveShadow = true; parent.add(e); return e; };
  const skinM = mat({ color: skin }), hairM = mat({ color: '#38252c' });
  // the head looks along -x, towards the sheep
  add(head, new THREE.SphereGeometry(1, 36, 28), skinM);
  const hair = add(head, new THREE.SphereGeometry(1.06, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), hairM, 0.12, 0.02, 0); hair.rotation.z = -0.42;
  for (const s of [1, -1]) add(head, new THREE.SphereGeometry(0.2, 16, 12), skinM, 0.08, -0.05, s * 1.0);
  add(head, new THREE.SphereGeometry(0.11, 14, 10), mat({ color: '#b87750' }), -1.02, -0.12, 0);
  const cheeks = []; for (const s of [1, -1]) { const c = add(head, new THREE.SphereGeometry(0.17, 14, 10), mat({ color: '#e08a72' }), -0.8, -0.27, s * 0.52); c.scale.set(0.45, 0.8, 1); cheeks.push(c); }
  const eyes = [];
  for (const s of [1, -1]) {
    const e = new THREE.Group(); e.position.set(-0.8, 0.13, s * 0.37); head.add(e);
    const white = add(e, new THREE.SphereGeometry(0.27, 22, 16), mat({ color: '#ffffff', roughness: 0.3 }));
    const look = new THREE.Group(); e.add(look);
    const pupil = add(look, new THREE.SphereGeometry(0.15, 18, 14), mat({ color: '#1c1420', roughness: 0.2 }), -0.165, 0, 0);
    add(look, new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.29, 0.06, 0.05);
    const lid = add(e, new THREE.SphereGeometry(0.29, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), skinM);
    const lower = add(e, new THREE.SphereGeometry(0.285, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), skinM);
    eyes.push({ look, lid, lower, white, pupil });
  }
  const mouth = add(head, new THREE.SphereGeometry(0.17, 18, 12), mat({ color: '#7a3038' }), -0.93, -0.46, 0); mouth.scale.set(0.35, 0.3, 1);
  // nightcap
  const cap = new THREE.Group(); cap.position.set(0.18, 0.62, 0); cap.rotation.z = -0.3; head.add(cap);
  const capC = document.createElement('canvas'); capC.width = 8; capC.height = 128; const cx = capC.getContext('2d');
  for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#fff3dc' : '#e85d5d'; cx.fillRect(0, i * 16, 8, 16); }
  const capT = new THREE.CanvasTexture(capC); capT.colorSpace = THREE.SRGBColorSpace;
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(0.94 * Math.pow(1 - t, 0.85) + 0.05, t * 1.75)); }
  const cone = new THREE.LatheGeometry(pts, 28), cp = cone.attributes.position;
  for (let i = 0; i < cp.count; i++) { const y = cp.getY(i), k = Math.max(0, y - 0.5); cp.setX(i, cp.getX(i) + k * k * 0.75); cp.setY(i, y - k * k * 0.42); }
  cone.computeVertexNormals(); add(cap, cone, mat({ map: capT, side: THREE.DoubleSide }));
  const brim = add(cap, new THREE.TorusGeometry(0.93, 0.15, 14, 36), mat({ color: '#fff3dc' }), 0, 0.02, 0); brim.rotation.x = Math.PI / 2;
  add(cap, new THREE.SphereGeometry(0.24, 18, 14), mat({ color: '#fff3dc' }), 1.24, 1.12, 0);
  root.add(head);
  const pj = mat({ color: '#6f9bd1' });
  const body = add(root, new THREE.SphereGeometry(1, 24, 18), pj, 0.15, -1.25, 0); body.scale.set(0.85, 0.95, 1.25);
  const hands = [];
  for (const s of [1, -1]) {
    const h = add(root, new THREE.SphereGeometry(0.27, 16, 12), skinM, -1.35, -1.02, s * 1.0); h.scale.set(1, 0.85, 1.15); hands.push(h);
    const arm = add(root, new THREE.CapsuleGeometry(0.27, 0.75, 6, 14), pj, -0.72, -1.12, s * 1.06); arm.rotation.z = Math.PI / 2;
  }
  return { root, head, eyes, mouth, hands, cap };
}
