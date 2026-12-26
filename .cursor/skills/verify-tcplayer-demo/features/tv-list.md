# TV channel lists

`tv.html` lists iptv-org channels by country, language or category. Quick chips switch lists, "更多…" offers the full list, and the last opened list is remembered.

## Sub-features

- `tv-list-default`: opens the Malaysia country list (or the remembered list) with a count like "6 / 6 台".
- `tv-list-category`: 类别 tab, 📰 新闻 chip loads the news category.
- `tv-list-language`: 语言 tab, 中文 chip loads Chinese-language channels.
- `tv-list-remember`: `localStorage["tv.list"]` stores the last list.

## How to get to it (user POV)

Open `tv.html`, or follow "📺 网页电视 (iptv-org 频道列表) →" on `index.html`. Click a tab, then a chip.

## Driving it with Playwright

Preconditions: fresh context, network to iptv-org.

- **Default.** Run `node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive tv-list`. Rows `#list .ch` are counted and the first five recorded.
- **News.** Clicks `.tab[data-tab="category"]` then `.chip[data-list="news"]`; about 1000 rows.
- **Chinese.** Clicks `.tab[data-tab="language"]` then `.chip[data-list="zho"]`; stored list is `{"type":"language","code":"zho",...}`.
- **Proof.** `tv-my.png`, `tv-news.png`, `tv-list.json`.

## Gotchas

- iptv-org lists change over time; assert non-empty lists, not exact counts.
- Channels whose sources are all http are dimmed and sorted last.
