# tcplayer-demo

Simple demos of [TCPlayer](https://cloud.tencent.com/document/product/266/63004).

- `index.html` — paste a video / M3U8 URL and play it.
- `tv.html` — 📺 网页电视: channels from [iptv-org](https://github.com/iptv-org/iptv), played with TCPlayer.

## 📺 tv.html

- Lists come from iptv-org playlists: `countries/<code>.m3u`, `languages/<code>.m3u`, `categories/<id>.m3u`. Quick buttons for common countries / languages / categories, and "更多…" loads the full lists from the [iptv-org API](https://github.com/iptv-org/api).
- One row per channel (all feeds of a `tvg-id` are its sources), with logo and categories. Search by name or category.
- ⭐ favourites and 🕘 recently watched live in `localStorage`; the last list you opened is remembered.
- A source that errors or shows nothing for 15 s is skipped and the next source of the same channel is tried. Failed sources are remembered for the browser session; 🔄 重试 clears them for that channel.
- On an https page (GitHub Pages) `http://` streams are blocked by the browser, so channels with only http sources are shown dimmed at the end of the list.
- Some streams still won't play: geo-blocked, not 24/7, or the server does not allow other sites (CORS / referrer). There is no proxy.
- Keys: ↑ / ↓ change channel.

Tests for the playlist parsing (no network): `node tv-m3u.test.mjs`
