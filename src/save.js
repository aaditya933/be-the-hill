// Progress is kept in this browser (or in the player's CrazyGames account when that is available).
import { portal } from './portal.js';
const KEY = 'be-the-hill-v1';
const fresh = () => ({ stars: [], best: 0, daily: {}, friend: 'lump', sound: true, music: true, tips: {}, seen: ['lump'] });
export const save = { data: fresh() };
export function loadSave() {
  try { save.data = { ...fresh(), ...JSON.parse(portal.store().getItem(KEY) || '{}') }; } catch { save.data = fresh(); }
}
export function writeSave() { try { portal.store().setItem(KEY, JSON.stringify(save.data)); } catch { /* storage blocked: play on without saving */ } }
export const totalStars = () => save.data.stars.reduce((a, b) => a + (b || 0), 0);
