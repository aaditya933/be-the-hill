# Be the Hill

**You are the hill under the quilt. Roll the sheep to sleep.**

![Be the Hill](store/cover-landscape-1920x1080.png)

A 3D physics game for the browser. Press to rise into a hill, and toy sheep tumble away from you. Roll them onto the
moon patch so a wide-awake child can count them. 24 levels, an endless mode, a daily challenge and 8 hill shapes.
Works with mouse, touch and keyboard, in landscape and portrait.

- **Play:** download [`dist/index.html`](dist/index.html) and open it. It is one file and works offline.
- **How to play:** [HOW_TO_PLAY.md](HOW_TO_PLAY.md)
- **The idea and the originality check:** [IDEA.md](IDEA.md)
- **Putting it on a game site:** [PUBLISHING.md](PUBLISHING.md)

## How it's built

HTML5, JavaScript and WebGL through [three.js](https://threejs.org). There is no server, no tracking and no external
file: models, fabric textures, sounds and music are all made in code.

| File | What it does |
|---|---|
| `src/sim.js` | The whole game simulation: quilt height field, hill, flock, fences, wolves, scoring. No drawing, so it can be tested on its own. |
| `src/levels.js` | The 24 levels and the endless mode setup. |
| `src/scene.js`, `src/models.js`, `src/shapes.js` | The quilt, bed, sheep, child, particles, camera and hill shapes. |
| `src/main.js`, `src/style.css`, `src/icons.js` | Menus, input, results and the game loop. |
| `src/audio.js` | Synthesised sounds and the music-box lullaby. |
| `src/portal.js`, `src/save.js` | Game-portal connection (CrazyGames) and saved progress. |
| `src/bot.js` | An automated player, used for the menu background, tests and videos. |

## Develop

```bash
npm install
npm run build          # writes dist/index.html
npm test               # physics checks, and an automated player attempts every level
npm run test:browser   # plays the built game in Chrome: mouse, touch, keyboard, saving, 8 screen sizes, portal connection
npm run covers         # re-renders the cover images in store/
npm run previews       # re-renders the preview videos in store/ (needs ffmpeg)
npm run package        # writes be-the-hill.zip, ready to upload
```

The browser scripts use your installed Google Chrome. Set `CHROME_PATH` to use another Chromium.

To add a level, copy an entry in `src/levels.js`, then run `npm test` to check that it can be finished.

Third-party licences: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
