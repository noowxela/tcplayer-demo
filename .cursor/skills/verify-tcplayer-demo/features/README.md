# tcplayer-demo feature map

Maintained source for verifying the two pages. Read this index, then the feature file for the journey you are driving.

## Baseline preconditions

- Repo root served at `http://127.0.0.1:4420` by `verify.mjs launch`.
- `verify.mjs doctor` reports `TCPlayer=function` and a non-empty Malaysia list.
- Network access to the TCPlayer CDN and iptv-org.

## Features

- [Paste a URL and play](./player.md): `index.html` input, empty-input alert, HLS playback. Drive: `drive player`.
- [TV channel lists](./tv-list.md): country, category and language lists and remembered list. Drive: `drive tv-list`.
- [TV search, favourites and recent](./tv-search-fav.md): search narrowing, no-match state, starring, 收藏 and 最近 tabs. Drive: `drive tv-search-fav`.
- [TV playback and channel switching](./tv-play.md): choosing a channel, failed-source status, ↓ next channel. Drive: `drive tv-play`.
