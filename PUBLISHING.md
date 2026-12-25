# Putting Be the Hill on a game site

Upload `be-the-hill.zip`. It holds one `index.html` with everything inside.

## CrazyGames

1. Make an account at [developer.crazygames.com](https://developer.crazygames.com) and create a new HTML5 game.
2. Upload the zip.
3. Fill in the listing with the text below, and add the files from [`store/`](store/):

| CrazyGames asks for | File |
|---|---|
| Landscape cover, 1920x1080 | `cover-landscape-1920x1080.png` |
| Portrait cover, 800x1200 | `cover-portrait-800x1200.png` |
| Square cover, 800x800 | `cover-square-800x800.png` |
| Landscape video, 1080p, under 20 s, no sound | `preview-landscape-1920x1080.mp4` |
| Portrait video, 2:3, under 20 s, no sound | `preview-portrait-1080x1620.mp4` |

4. Orientation: both landscape and portrait. Mobile: yes. Controls: mouse, touch and keyboard.
5. Use their preview tool before you submit. It is the first time the game talks to the real CrazyGames SDK.

What is already in place, checked against [their requirements](https://docs.crazygames.com/requirements/intro/) on 25 December 2026:

| Requirement | Status |
|---|---|
| Under 50 MB to start (20 MB for the mobile home page) | About 0.7 MB |
| New players land in gameplay at once | First visit opens level 1, no menu |
| `gameplayStart` / `gameplayStop` events | Sent from `src/portal.js` |
| Follows the site's mute setting | Yes |
| Progress saving | Uses the CrazyGames data module there, and browser storage elsewhere |
| No custom fullscreen button, outside links or cross-promotion | None |
| Readable text on an 800x450 frame | Smallest text is 12 px |
| Same physics on any screen refresh rate | Steps follow real time |
| Ads | None. They aren't allowed in a Basic launch; add them in `src/portal.js` for a Full launch |

The SDK connection has been tested with a stand-in SDK, not the live one.

## itch.io and other sites

- **itch.io:** new project, kind "HTML", upload the zip, tick "This file will be played in the browser", size 1280x720,
  and enable the fullscreen button and mobile support.
- **Poki, GameDistribution and others:** the zip runs as it is, but each has its own SDK. Add its calls to the functions
  in `src/portal.js`; nothing else in the game needs to change.
- **Your own site:** put `index.html` on any static host.

## Listing text

**Title:** Be the Hill

**Short description:** You are the hill under the quilt. Roll the sheep to sleep!

**Description:** A child can't sleep, and a flock of sheep has landed on the bed. You are the lump under the patchwork
quilt. Rise into a hill and the sheep tumble away from you. Roll them onto the moon, bounce them over fences, bump
them off buttons, and keep the wolves away. Lose none for three stars, unlock new hill shapes, then see how many sheep
you can count in Sleepless mode. A new dream arrives every day.

**Controls:** Hold the mouse button (or press and drag) to rise and push. Click or tap quickly, or press Space, to
bounce sheep. Arrow keys or WASD also move the hill.

**Tags:** physics, casual, puzzle, animal, cute, 3D, mouse, mobile
