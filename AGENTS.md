# Agent notes: tcplayer-demo

Static TCPlayer demo deployed to GitHub Pages from `main` by `.github/workflows/static.yml`. No build step.

- `index.html`: paste a video / M3U8 URL and play it with TCPlayer (loaded from the Tencent CDN).
- `tv.html`: 网页电视 using iptv-org playlists; parsing lives in `tv-m3u.js`, tested offline by `node tv-m3u.test.mjs`.
- Serve the repo root with any static server to run locally.

## Rules

| Rule | Enforced by |
| --- | --- |
| Every local `src`/`href` in `index.html` and `tv.html` points at a file in the repo. `index.html` referenced `./icons8-media-96.114a71ee.png`, which was never committed (404 on the live site). | `scripts/check-site.mjs` in `.github/workflows/ci.yml` |
| Inline scripts in `index.html` and `tv.html` parse, and `tv-m3u.js` passes `node --check`. | `scripts/check-site.mjs` in `.github/workflows/ci.yml` |
| Playlist parsing keeps passing its offline tests. | `tv-m3u.test.mjs`, run by `scripts/check-site.mjs` |
| Never commit `.env*` or keys. | `.gitignore` |
| Player and TV changes are proven in a browser with evidence. | `.cursor/skills/verify-tcplayer-demo/SKILL.md` |
