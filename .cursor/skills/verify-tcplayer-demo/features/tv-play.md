# TV playback and channel switching

Clicking a channel plays it in the stage on the right. The now-playing panel shows the channel, the source number, and 收藏 / 重试 / 上一台 / 下一台. If a source fails, the next source is tried; if all fail, a status says so. ↑ / ↓ change channel.

## Sub-features

- `tv-play-select`: clicking `#list .ch` fills `#now` with the channel and "来源 n / m".
- `tv-play-fail`: when every source fails, `#status` shows "✖ <channel> 的来源现在都播不了. 按 ⏭ 下一台."
- `tv-play-keys`: ArrowDown moves to the next channel.

## How to get to it (user POV)

On `tv.html`, click a channel in the list. Use ↓ / ↑ or ⏭ / ⏮ to change channel.

## Driving it with Playwright

Preconditions: Malaysia list loaded.

- **Select.** Run `node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive tv-play`. Clicks the first channel and waits 12 s.
- **Observe.** Records `#now`, `#status` and the video state.
- **Next.** Presses ArrowDown, waits, records `#now` again; it names a different channel.
- **Proof.** `tv-play-first.png`, `tv-play-next.png`, `tv-play.json`.

## Gotchas

- Live streams are often geo-blocked (403) or offline from this machine. Do not treat failed playback as a page bug unless the status message or fallback is missing.
- A failed source can log a TCPlayer error and a page error "Cannot set properties of undefined (setting 'url')"; record it, it does not stop the UI.
