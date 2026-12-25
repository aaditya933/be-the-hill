// What is hiding under the quilt? Each friend is a set of extra bumps added on top of the hill.
// f: forward, s: sideways, a: height, r: radius, p: pointiness (1 cone, 2 soft)
const pair = (f, s, a, r, p = 1.1) => [{ f, s, a, r, p }, { f, s: -s, a, r, p }];
export const FRIENDS = [
  { id: 'lump', name: 'Just a lump', stars: 0, bumps: [] },
  { id: 'cat', name: 'Cat', stars: 3, bumps: [...pair(-0.05, 0.86, 1.5, 0.58, 0.95), { f: -1.5, s: 0, a: 0.3, r: 0.36, p: 2, wag: 0.5 }, { f: -1.95, s: 0, a: 0.32, r: 0.34, p: 2, wag: 0.9 }] },
  { id: 'bunny', name: 'Bunny', stars: 9, bumps: [...pair(-0.1, 0.5, 2.0, 0.4, 2.4), { f: -1.6, s: 0, a: 0.5, r: 0.46, p: 2 }] },
  { id: 'bear', name: 'Bear', stars: 16, bumps: [...pair(-0.05, 1.0, 1.3, 0.6, 3)] },
  { id: 'dino', name: 'Dino', stars: 25, profile: true, bumps: [[1.25, 0.6], [0.62, 1.05], [-0.05, 1.3], [-0.72, 1.15], [-1.36, 0.85], [-1.95, 0.55]].map(([f, a]) => ({ f, s: 0, a, r: 0.42, p: 1 })) },
  { id: 'toes', name: 'Five toes', stars: 36, bumps: [[-0.3, -0.95, 1.5, 0.52], [-0.35, -0.28, 1.05, 0.38], [-0.35, 0.24, 0.98, 0.36], [-0.3, 0.7, 0.95, 0.34], [-0.2, 1.12, 0.9, 0.32]].map(([f, s, a, r]) => ({ f, s, a, r, p: 2.4 })) },
  { id: 'snail', name: 'Snail', stars: 48, profile: true, bumps: [{ f: -0.7, s: 0, a: 1.3, r: 1.0, p: 2.6 }, ...pair(1.05, 0.36, 1.35, 0.32, 1.8)] },
  { id: 'unicorn', name: 'Unicorn', stars: 62, bumps: [{ f: 0.1, s: 0, a: 2.3, r: 0.46, p: 1 }, ...pair(-0.1, 0.86, 1.05, 0.5, 1), { f: -1.6, s: 0, a: 0.35, r: 0.42, p: 2, wag: 0.6 }] },
];
