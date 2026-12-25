// One place for everything a game portal needs. On CrazyGames it loads their SDK; anywhere else it does nothing.
// To support another portal (Poki, GameDistribution...), add its calls to the same functions.
const onCrazyGames = /(^|\.)crazygames\.[a-z.]+$/.test(location.hostname) || /[?&]useLocalSdk=true/.test(location.search);
let sdk = null, playing = false;
const call = (f) => { if (sdk) try { f(sdk); } catch { /* the portal is optional: never break the game */ } };

export const portal = {
  embedded: (() => { try { return window.self !== window.top; } catch { return true; } })(),
  async init(onMute) {
    if (!onCrazyGames) return;
    try {
      await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'; s.onload = ok; s.onerror = no; document.head.append(s); setTimeout(no, 4000); });
      await window.CrazyGames.SDK.init();
      if (window.CrazyGames.SDK.environment === 'disabled') return;
      sdk = window.CrazyGames.SDK;
      call((s) => { onMute(!!s.game.settings?.muteAudio); s.game.addSettingsChangeListener((v) => onMute(!!v.muteAudio)); });
    } catch { sdk = null; }
  },
  store: () => sdk?.data || window.localStorage,
  start() { if (!playing) { playing = true; call((s) => s.game.gameplayStart()); } },
  stop() { if (playing) { playing = false; call((s) => s.game.gameplayStop()); } },
  celebrate() { call((s) => s.game.happytime()); },
};
