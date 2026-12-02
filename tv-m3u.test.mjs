// node tv-m3u.test.mjs — offline tests for the iptv-org playlist parsing used by tv.html
import assert from 'node:assert/strict'
import { parseM3U, splitTitle, groupChannels, playable, playlistUrl, matches } from './tv-m3u.js'

let n = 0
const t = (name, fn) => { fn(); n++; console.log('ok', name) }

const SAMPLE = `#EXTM3U x-tvg-url="https://example.com/guide.xml"
#EXTINF:-1 tvg-id="AlHijrahTV.my@SD" tvg-logo="https://i.imgur.com/a.png" group-title="Religious;General",Al-Hijrah TV (720p)
https://a.example/hijrah/index.m3u8
#EXTINF:-1 tvg-id="AlHijrahTV.my@HD" tvg-logo="" group-title="Religious",Al-Hijrah TV (1080p) [Not 24/7]
http://b.example/hijrah.m3u8
#EXTINF:-1 tvg-id="" tvg-logo="https://i.imgur.com/c.png" group-title="Undefined",TV, with comma (480p) [Geo-blocked]
#EXTVLCOPT:http-referrer=https://ref.example/
#EXTVLCOPT:http-user-agent=Mozilla/5.0 (X11)
https://c.example/live.m3u8
#EXTINF:-1 tvg-id="Bad.my",No url follows
#EXTINF:-1 tvg-id="Rtmp.my",Rtmp only
rtmp://d.example/live
#EXTINF:-1 tvg-id="Bernama.my" tvg-logo="https://i.imgur.com/b.png" group-title="News",Bernama TV (720p)
https://e.example/bernama.m3u8
`

t('splitTitle', () => {
  assert.deepEqual(splitTitle('Al-Hijrah TV (1080p) [Not 24/7] [Geo-blocked]'), { name: 'Al-Hijrah TV', quality: '1080p', labels: ['Not 24/7', 'Geo-blocked'] })
  assert.deepEqual(splitTitle('Plain'), { name: 'Plain', quality: '', labels: [] })
  assert.deepEqual(splitTitle('Channel (Malaysia) (576i)'), { name: 'Channel (Malaysia)', quality: '576i', labels: [] })
})

t('parseM3U reads attributes, title, vlc options; skips entries without an http(s) url', () => {
  const e = parseM3U(SAMPLE)
  assert.equal(e.length, 4)
  assert.equal(e[0].name, 'Al-Hijrah TV')
  assert.equal(e[0].id, 'AlHijrahTV.my@SD')
  assert.deepEqual(e[0].groups, ['Religious', 'General'])
  assert.equal(e[0].quality, '720p')
  assert.equal(e[2].name, 'TV, with comma')
  assert.deepEqual(e[2].groups, [])
  assert.equal(e[2].referrer, 'https://ref.example/')
  assert.equal(e[2].userAgent, 'Mozilla/5.0 (X11)')
  assert.deepEqual(e[2].labels, ['Geo-blocked'])
  assert.equal(e[3].name, 'Bernama TV')
})

t('parseM3U handles CRLF and a comma inside a quoted attribute', () => {
  const e = parseM3U('#EXTM3U\r\n#EXTINF:-1 tvg-id="X.my" group-title="A, B",Name X\r\nhttps://x.example/a.m3u8\r\n')
  assert.equal(e.length, 1)
  assert.equal(e[0].name, 'Name X')
  assert.deepEqual(e[0].groups, ['A, B'])
})

t('groupChannels merges feeds of one channel, https and higher quality first', () => {
  const ch = groupChannels(parseM3U(SAMPLE))
  assert.deepEqual(ch.map((c) => c.name), ['Al-Hijrah TV', 'Bernama TV', 'TV, with comma'])
  const h = ch[0]
  assert.equal(h.sources.length, 2)
  assert.equal(h.sources[0].url, 'https://a.example/hijrah/index.m3u8') // https before the 1080p http one
  assert.equal(h.sources[1].http, true)
  assert.deepEqual(h.groups, ['Religious', 'General'])
  assert.deepEqual(h.labels, ['Not 24/7'])
  assert.equal(h.logo, 'https://i.imgur.com/a.png')
  assert.equal(ch[2].sources[0].needsHeaders, true)
})

t('playable drops http sources on an https page', () => {
  const h = groupChannels(parseM3U(SAMPLE))[0]
  assert.equal(playable(h, true).length, 1)
  assert.equal(playable(h, false).length, 2)
})

t('playlistUrl', () => {
  assert.equal(playlistUrl({ type: 'country', code: 'MY' }), 'https://iptv-org.github.io/iptv/countries/my.m3u')
  assert.equal(playlistUrl({ type: 'language', code: 'zho' }), 'https://iptv-org.github.io/iptv/languages/zho.m3u')
  assert.equal(playlistUrl({ type: 'category', code: 'news' }), 'https://iptv-org.github.io/iptv/categories/news.m3u')
  assert.equal(playlistUrl({ type: 'country', code: '../x' }), 'https://iptv-org.github.io/iptv/countries/x.m3u')
  assert.throws(() => playlistUrl({ type: 'nope', code: 'x' }))
  assert.throws(() => playlistUrl({ type: 'country', code: '' }))
})

t('matches searches name and categories', () => {
  const ch = groupChannels(parseM3U(SAMPLE))
  assert.equal(ch.filter((c) => matches(c, 'bernama')).length, 1)
  assert.equal(ch.filter((c) => matches(c, 'religious')).length, 1)
  assert.equal(ch.filter((c) => matches(c, '')).length, 3)
})

console.log(`\n${n} passed`)
