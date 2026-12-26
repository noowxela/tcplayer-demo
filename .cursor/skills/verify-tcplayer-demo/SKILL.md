---
name: verify-tcplayer-demo
description: Verify tcplayer-demo, the static TCPlayer pages (index.html paste-a-URL player and tv.html iptv-org web TV with lists, search, favourites and channel switching), in headless Chrome. Use after changing index.html, tv.html, or tv-m3u.js.
---

# Verify tcplayer-demo

Two static pages, no build step. `index.html`: paste a video / M3U8 URL, press `Play M3U8` (then `Update Video`). `tv.html` (📺 网页电视): channel lists from iptv-org with tabs 国家 / 语言 / 类别 / ⭐ 收藏 / 🕘 最近, quick chips, search `#q`, and a player with 收藏, 重试, 上一台, 下一台; ↑ / ↓ change channel.

All commands run from the repo root. Helper: `node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs <launch|doctor|drive <feature>|cleanup>`.

Needs: python3, Node 24, Google Chrome, Playwright (`PLAYWRIGHT=/workspace/verify-tools/node_modules/playwright/index.mjs`), and network access: TCPlayer loads from `web.sdk.qcloud.com`, channel lists from `iptv-org.github.io`.

## Launch

```bash
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs launch
```

Serves the repo root with `python3 -m http.server` on `127.0.0.1:4420` (override with `PORT`). Pid and log are in `/tmp/verify-tcplayer-demo-run/`. The pages are plain HTTP locally, so http streams are not blocked (they are on the https GitHub Pages site).

## Doctor

```bash
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs doctor
```

Checks `index.html`, `tv.html` and `tv-m3u.js` return 200, `window.TCPlayer` is a function, and the TV list renders channels; prints failed requests and console errors.

## Drive

```bash
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive player
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive tv-list
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive tv-search-fav
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive tv-play
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive checks
```

`checks` runs `node scripts/check-site.mjs` and `node tv-m3u.test.mjs`. See `features/README.md`.

## Evidence

`/tmp/verify-tcplayer-demo-evidence/`: screenshots (`doctor-index.png`, `doctor-tv.png`, `player-initial.png`, `player-playing.png`, `tv-my.png`, `tv-news.png`, `tv-search.png`, `tv-fav.png`, `tv-play-first.png`, `tv-play-next.png`) and `<feature>.json` with observed text, video state, dialogs and failed requests.

Proof standards: drive the page the way a user does (type, click, keys). For playback, read the `<video>` state (`currentTime > 0`, not paused). Live IPTV streams are often geo-blocked or offline, so for `tv-play` the proof is the UI state (now-playing panel, status message, source fallback), not that video plays.

## Cleanup

```bash
node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs cleanup
```

Stops only the server recorded in `server.pid`, deletes `/tmp/verify-tcplayer-demo-run`, and reports whether port 4420 is free and which evidence files remain.

## Helpers

- `scripts/verify.mjs`: the commands above.

## Notes

- TCPlayer replaces the `<video id="player-container-id">` with its own wrapper, so read playback from `page.locator('video')`.
- Each drive gets a fresh browser context, so `localStorage` (`tv.favs`, `tv.recent`, `tv.list`) starts empty and the TV opens the default Malaysia list.
- The browser's `/favicon.ico` request 404s; the helper ignores it.
