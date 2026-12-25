// Every level is laid out in bed coordinates: x runs from the foot of the bed (-8) to the pillow (+8),
// z from the far side (-5) to the near side (+5). Colours: 0 any, 1 pink, 2 blue, 3 yellow.
// `way` is only a route hint for the automated player in the tests.

const ring = (x, z, r, gapDeg = null, gapWidth = 50) => {
  const n = 20, pts = [];
  const from = gapDeg == null ? 0 : gapDeg + gapWidth / 2, span = gapDeg == null ? 360 : 360 - gapWidth;
  for (let i = 0; i <= n; i++) { const a = ((from + (span * i) / n) * Math.PI) / 180; pts.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
  return pts;
};
// n animals in a loose sunflower cluster
const herd = (n, x, z, gap = 0.62, o = {}) => Array.from({ length: n }, (_, i) => {
  const a = i * 2.399963, d = gap * Math.sqrt(i + 0.35);
  return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, ...o };
});
const at = (list, o = {}) => list.map(([x, z]) => ({ x, z, ...o }));
const PINK = { color: 1 }, BLUE = { color: 2 }, GOLD = { color: 3 };
const lamb = { kind: 'lamb' }, ram = { kind: 'ram' }, wolf = { kind: 'wolf' };

export const LEVELS = [
  // ---- Quilt 1: Patchwork meadow ----
  { name: 'First yawn', tip: 'roll', hill: [-4.5, 0], quota: 2, flock: at([[1.2, 0], [-0.4, -1.3], [-0.4, 1.3]]), moons: [[5.3, 0, 1.9]] },
  { name: 'Round them up', hill: [-6, 2], quota: 4, flock: herd(5, -1.5, 1.2, 0.8), moons: [[4.8, -1.4, 1.7]] },
  { name: 'Over the fence', tip: 'hop', hill: [-5, 0], quota: 2, flock: at([[-0.3, 0], [-0.6, -1.8], [-0.6, 1.8]]), fences: [[[1.7, -4.9], [1.7, 4.9]]], moons: [[4.9, 0, 2]] },
  { name: 'Sheep fold', hill: [-6, 0], quota: 5, flock: [...herd(3, -2, -2, 0.7), ...herd(3, -2, 2, 0.7)], fences: [[[2.6, -2.1], [7.4, -2.1]], [[2.6, 2.1], [7.4, 2.1]]], moons: [[5.4, 0, 1.6]] },
  { name: 'Mind the edge', tip: 'edge', hill: [4, 2], quota: 3, flock: herd(5, 0, 0.4, 0.8), moons: [[-5.7, -2.6, 1.6]] },
  { name: 'Round pen', hill: [-6, 0], quota: 4, flock: at([[-3.6, 0], [3.6, 0], [0, -3.3], [0, 3.3], [-2.8, 2.6], [2.8, -2.6]]), fences: [ring(0, 0, 1.95)], moons: [[0, 0, 1.5]] },
  // ---- Quilt 2: Seaside ----
  { name: 'Little lambs', tip: 'lamb', hill: [-6.5, 0], quota: 6, flock: herd(8, -3, 0, 0.75, lamb), fences: [[[0.6, -4.9], [2.8, -1.7]], [[0.6, 4.9], [2.8, 1.7]]], moons: [[5.2, 0, 1.7]] },
  { name: 'Pink and blue', tip: 'color', hill: [-6, 0], quota: 4, flock: [...at([[-1, -1.4], [-2.2, 0.6], [-0.4, 1.8]], PINK), ...at([[-1.2, 0.2], [-2.4, -1], [0, -0.4]], BLUE)], moons: [[5.2, -2.7, 1.7, 1], [5.2, 2.7, 1.7, 2]] },
  { name: 'Button bounce', tip: 'button', hill: [-6.5, 0], quota: 5, flock: herd(6, -3.6, 0, 0.8), buttons: [[-0.6, -1.7], [-0.6, 1.7], [2, 0], [2, -3.6], [2, 3.6]], moons: [[5.3, 0, 1.8]] },
  { name: 'Pillow peak', hill: [-6, 0], quota: 4, flock: [...herd(3, -2.4, -1.8, 0.8), ...herd(3, -2.4, 1.8, 0.8)], mounds: [{ x: 3, z: 0, a: 0.95, r: 3.2 }], moons: [[3, 0, 1.3]] },
  { name: 'Big Mutton', tip: 'ram', hill: [-6.5, 0], quota: 3, flock: [{ x: -1, z: 0, ...ram }, ...at([[-2.6, -2], [-2.6, 2], [-3.4, 0]])], fences: [[[1.6, -4.9], [1.6, -1.6]], [[1.6, 4.9], [1.6, 1.6]]], moons: [[5.1, 0, 1.8]] },
  { name: 'Swap sides', hill: [-6.5, 0], quota: 4, flock: [...herd(3, -2.5, -2.4, 0.7, BLUE), ...herd(3, -2.5, 2.4, 0.7, PINK)], fences: [[[-4.6, 0], [1.4, 0]]], moons: [[5.2, -2.7, 1.7, 1], [5.2, 2.7, 1.7, 2]] },
  // ---- Quilt 3: Autumn ----
  { name: 'Uninvited guest', tip: 'wolf', hill: [-6.5, 0], quota: 4, flock: [...herd(6, -1.5, 0, 0.95), { x: 2, z: 3.4, ...wolf }], moons: [[5.2, -1.2, 1.7]] },
  { name: 'Zigzag', hill: [-7, -2], quota: 4, flock: herd(6, -5, -1, 0.7), fences: [[[-2, -4.9], [-2, 0.7]], [[1.8, 4.9], [1.8, -0.7]]], moons: [[5.2, 0, 1.8]], way: [[-1.7, 2.4], [2.1, -2.4]] },
  { name: 'Dimples', hill: [-6.5, 0], quota: 5, flock: [...herd(2, -3.4, -2, 0.4), ...herd(2, -3.4, 2, 0.4), ...herd(2, 0.4, -2, 0.4), ...herd(2, 0.4, 2, 0.4)], mounds: [{ x: -3.4, z: -2, a: -0.55, r: 1.6 }, { x: -3.4, z: 2, a: -0.55, r: 1.6 }, { x: 0.4, z: -2, a: -0.55, r: 1.6 }, { x: 0.4, z: 2, a: -0.55, r: 1.6 }], moons: [[5, 0, 1.8]] },
  { name: 'Two pens', hill: [-1, 0], quota: 5, flock: [...at([[-0.6, -2.6], [0.8, -1.4], [-1.4, 1.3], [0.5, 2.8]], PINK), ...at([[0.9, 0.4], [-1.8, -0.8], [1.2, -3.2], [-0.8, 3.4]], BLUE)], fences: [ring(-5, 0, 1.9), ring(5, 0, 1.9)], moons: [[-5, 0, 1.45, 1], [5, 0, 1.45, 2]] },
  { name: 'Cliffhanger', hill: [6, 0], quota: 5, flock: herd(9, 1.5, 0, 0.8, lamb), buttons: [[-2.6, -2.4], [-2.6, 2.4]], moons: [[-6, 0, 1.6]] },
  { name: 'Wolves at the gate', hill: [-7, 0], quota: 6, flock: [...herd(4, -3, -2.2, 0.8), ...herd(4, -3, 2.2, 0.8), { x: 0.5, z: -3.4, ...wolf }, { x: 0.5, z: 3.4, ...wolf }], fences: [ring(4.9, 0, 2.3, 180, 80)], moons: [[4.9, 0, 1.6]] },
  // ---- Quilt 4: Winter night ----
  { name: 'Three of a kind', hill: [0, 0], quota: 7, flock: [...at([[-1.4, -1], [0.2, 1.6], [1.6, -0.6]], PINK), ...at([[-0.2, -1.8], [1.3, 0.8], [-1.7, 0.6]], BLUE), ...at([[-0.6, 0.4], [0.7, -0.5], [-0.7, 2.6]], GOLD)], moons: [[-5.4, -2.6, 1.6, 1], [-5.4, 2.6, 1.6, 2], [5.4, 0, 1.7, 3]] },
  { name: 'Pinball lambs', hill: [-7, 0], quota: 6, flock: herd(10, -4.6, 0, 0.7, lamb), buttons: [[-1.6, -3.3], [-1.6, 0], [-1.6, 3.3], [1.2, -1.7], [1.2, 1.7]], moons: [[5.2, 0, 1.7]] },
  { name: 'Moon crater', hill: [-6.5, 0], quota: 5, flock: at([[-4, -2.6], [-4, 2.6], [-4.4, 0], [4.8, -3], [4.8, 3], [5.4, 0], [-2.2, -3.6]]), mounds: [{ x: 0.4, z: 0, a: 1.25, r: 3.6 }, { x: 0.4, z: 0, a: -1.05, r: 2 }], moons: [[0.4, 0, 1.25]] },
  { name: 'Heavy sleepers', hill: [-7, 0], quota: 4, flock: [...at([[-3.4, -2.2], [-3.8, 0], [-3.4, 2.2]], ram), ...at([[-1.6, -1.1], [-1.6, 1.1]]), { x: -0.2, z: 3.6, ...wolf }], fences: [[[1.4, -4.9], [1.4, 4.9]]], moons: [[4.9, 0, 2]] },
  { name: 'Wool traffic', hill: [-7, 0], quota: 8, flock: [...herd(5, -4.6, -2.2, 0.7, PINK), ...herd(5, -4.6, 2.2, 0.7, BLUE), { x: 1.4, z: 0, ...wolf }], fences: [[[-2.2, -4.9], [-2.2, -1.2]], [[-2.2, 1.2], [-2.2, 4.9]], [[1, -1.4], [1, 1.4]]], buttons: [[3, 0]], moons: [[5.2, 2.7, 1.7, 1], [5.2, -2.7, 1.7, 2]] },
  { name: 'The big sleep', hill: [0, 0], quota: 11, flock: [...herd(7, -2.6, -1.8, 0.75, PINK), ...herd(7, 2.6, 1.8, 0.75, BLUE), { x: 0, z: 0.4, ...ram }, { x: -0.5, z: 2.6, ...lamb }, { x: 0.5, z: -2.6, ...lamb }, { x: -5.6, z: 3.4, ...wolf }, { x: 5.6, z: -3.4, ...wolf }], buttons: [[0, -4], [0, 4]], moons: [[5.6, 2.6, 1.6, 1], [-5.6, -2.6, 1.6, 2]] },
];

export const ENDLESS = { name: 'Sleepless', endless: true, hill: [-3, 0], moons: [[4.2, 0, 1.75]], buttons: [], flock: [] };

export const QUILTS = 4;
export const PER_QUILT = 6;
