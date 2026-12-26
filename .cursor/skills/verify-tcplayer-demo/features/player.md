# Paste a URL and play

On `index.html` a user pastes a video or M3U8 URL and presses `Play M3U8`. The placeholder overlay disappears, TCPlayer plays the stream, and the button becomes `Update Video`. An empty input shows an alert.

## Sub-features

- `player-empty`: pressing `Play M3U8` with an empty input shows "Please enter a valid video URL."
- `player-play`: a valid HLS URL hides `#player-video-before` and starts playback.
- `player-update`: the button label changes to `Update Video`; pressing it again switches source.

## How to get to it (user POV)

Open `index.html` (site root). Type a URL into "Enter Video URL:" and press `Play M3U8`. The link "📺 网页电视" goes to `tv.html`.

## Driving it with Playwright

Preconditions: doctor passes, TCPlayer SDK loaded.

- **Empty.** Run `node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive player`. It clicks `#updateButton` with `#videoSource` empty and records the dialog text.
- **Play.** It fills `#videoSource` with `TEST_STREAM` (default `https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8`), clicks `#updateButton`, waits 8 s.
- **Check.** Overlay hidden, button "Update Video", `video.currentTime > 0`, not paused.
- **Proof.** `player-initial.png`, `player-playing.png`, `player.json`.

## Gotchas

- Read the video from `page.locator('video')`; the original `#player-container-id` element is replaced by TCPlayer.
- Playback depends on the test stream being reachable; set `TEST_STREAM` to another HLS URL if it is down.
