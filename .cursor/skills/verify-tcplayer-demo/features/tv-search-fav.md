# TV search, favourites and recent

The search box filters the current list by channel name or category. Starring a playing channel saves it to ⭐ 收藏; channels played appear under 🕘 最近. Both live in `localStorage`.

## Sub-features

- `tv-search-narrow`: typing part of a channel name narrows the list.
- `tv-search-none`: a nonsense query shows "没有符合的台".
- `tv-search-clear`: clearing the query restores the full list.
- `tv-fav`: ☆ 收藏 becomes ★ 已收藏, `tv.favs` stores the channel, and the ⭐ 收藏 tab lists it.
- `tv-recent`: the 🕘 最近 tab lists channels that were played.

## How to get to it (user POV)

Type in "🔍 搜索台名 / 类别". To favourite, click a channel, then `☆ 收藏` in the now-playing panel. Open the ⭐ 收藏 or 🕘 最近 tab.

## Driving it with Playwright

Preconditions: Malaysia list loaded.

- **Search.** Run `node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive tv-search-fav`. It types the start of the first channel name into `#q`, then `zzzz-no-such-channel`, then clears.
- **Favourite.** Clicks the first `#list .ch`, clicks `button[data-act="fav"]`, reads `localStorage["tv.favs"]`.
- **Tabs.** Clicks `.tab[data-tab="fav"]` and `.tab[data-tab="recent"]` and records the rows.
- **Proof.** `tv-search.png`, `tv-fav.png`, `tv-search-fav.json`.

## Gotchas

- Search matches name or category, so a short query can match more rows than expected.
- A channel that failed to play shows "✖ 刚才播不了" in the favourites and recent lists; that is expected for blocked streams.
