const svg = (d, vb = 24) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${d}</svg>`;
const S = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
export const I = {
  home: svg(`<path ${S} d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9"/>`),
  sound: svg(`<path fill="currentColor" d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path ${S} d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>`),
  mute: svg(`<path fill="currentColor" d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path ${S} d="m16 9.5 5 5m0-5-5 5"/>`),
  music: svg(`<path ${S} d="M9 17V6l10-2v11"/><circle cx="6.8" cy="17" r="2.6" fill="currentColor"/><circle cx="16.8" cy="15" r="2.6" fill="currentColor"/>`),
  star: svg('<path fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>'),
  sheep: svg('<g fill="currentColor"><circle cx="8" cy="9.5" r="3.6"/><circle cx="12.5" cy="7.8" r="3.8"/><circle cx="16.6" cy="10" r="3.6"/><circle cx="15.4" cy="13.8" r="3.6"/><circle cx="9.4" cy="14" r="3.8"/><path d="M8.5 16h1.9v4.4H8.5zM14.4 16h1.9v4.4h-1.9z"/></g><ellipse cx="5.4" cy="11.6" rx="2.5" ry="3" fill="#453a52"/>'),
  moon: svg('<path fill="currentColor" d="M19.6 14.8A8.4 8.4 0 0 1 9.2 4.4a8.4 8.4 0 1 0 10.4 10.4z"/>'),
  eye: svg(`<path ${S} d="M2.8 12S6 6 12 6s9.2 6 9.2 6-3.2 6-9.2 6-9.2-6-9.2-6z"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>`),
  lock: svg(`<rect x="5" y="10.5" width="14" height="9.5" rx="2.4" fill="currentColor"/><path ${S} d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>`),
  retry: svg(`<path ${S} d="M5 12a7.2 7.2 0 1 0 2.3-5.3M5 4.4v4h4"/>`),
  next: svg(`<path ${S} d="M5 12h13M12.5 6l6 6-6 6"/>`),
  grid: svg('<g fill="currentColor"><rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/></g>'),
  help: svg(`<path ${S} d="M8.6 9a3.5 3.5 0 1 1 5 3.2c-1.2.6-1.6 1.2-1.6 2.3"/><circle cx="12" cy="18.6" r="1.7" fill="currentColor"/>`),
  hop: svg(`<path ${S} d="M4 18.5C5.500 9 13 5.500 18 12M18.600 6.500V12.300H12.800"/><circle cx="4.500" cy="19" r="2.200" fill="currentColor"/>`),
  hill: svg(`<path fill="currentColor" d="M2.5 18.5c4 0 4.700-11 9.500-11s5.500 11 9.500 11z"/>`),
  share: svg(`<path ${S} d="M12 14.500V4M8 7.500 12 3.600l4 3.900M5 12.500V20h14v-7.500"/>`),
  close: svg(`<path ${S} d="m6.500 6.500 11 11m0-11-11 11"/>`),
  hand: svg('<path fill="#fff" stroke="#1b1e4b" stroke-width="1.700" stroke-linejoin="round" d="M9 21c-1-2.600-4.600-5.400-4.600-7 0-1.500 1.700-1.900 2.800-.700l1.300 1.300V5.200a1.700 1.700 0 0 1 3.400 0v5l5 .900c1.700.300 2.700 1.400 2.500 3.200L18.600 21z"/>'),
};
