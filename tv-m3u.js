// iptv-org M3U parsing for tv.html. No dependencies; runs in the browser and in Node (for tv-m3u.test.mjs).
//
// An iptv-org entry looks like:
//   #EXTINF:-1 tvg-id="AlHijrahTV.my@SD" tvg-logo="https://…/logo.png" group-title="Religious;General",Al-Hijrah TV (720p) [Not 24/7]
//   #EXTVLCOPT:http-referrer=https://example.com/
//   #EXTVLCOPT:http-user-agent=Mozilla/5.0 …
//   https://…/index.m3u8

const ATTR = /([a-zA-Z0-9-]+)="([^"]*)"/g

/** @returns {{ name: string, id: string, logo: string, groups: string[], url: string, quality: string, labels: string[], referrer: string, userAgent: string }[]} */
export function parseM3U(text) {
  const out = []
  let cur = null
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('#EXTINF')) {
      const comma = findTitleComma(line)
      const head = comma < 0 ? line : line.slice(0, comma)
      const title = comma < 0 ? '' : line.slice(comma + 1).trim()
      const attrs = {}
      for (const m of head.matchAll(ATTR)) attrs[m[1].toLowerCase()] = m[2]
      const t = splitTitle(title)
      cur = {
        name: t.name || attrs['tvg-name'] || attrs['tvg-id'] || '未命名',
        id: attrs['tvg-id'] || '',
        logo: attrs['tvg-logo'] || '',
        groups: (attrs['group-title'] || '').split(';').map((s) => s.trim()).filter((g) => g && g !== 'Undefined'),
        url: '',
        quality: t.quality,
        labels: t.labels,
        referrer: attrs['http-referrer'] || '',
        userAgent: attrs['http-user-agent'] || '',
      }
    } else if (line.startsWith('#EXTVLCOPT:')) {
      if (!cur) continue
      const opt = line.slice(11)
      const eq = opt.indexOf('=')
      if (eq < 0) continue
      const k = opt.slice(0, eq).trim().toLowerCase(), v = opt.slice(eq + 1).trim()
      if (k === 'http-referrer') cur.referrer = v
      if (k === 'http-user-agent') cur.userAgent = v
    } else if (line.startsWith('#')) {
      continue
    } else if (cur) {
      if (/^https?:\/\//i.test(line)) { cur.url = line; out.push(cur) }
      cur = null
    }
  }
  return out
}

// The title comma is the first comma that is not inside a quoted attribute value.
function findTitleComma(line) {
  let q = false
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') q = !q
    else if (line[i] === ',' && !q) return i
  }
  return -1
}

// "Name (720p) [Not 24/7] [Geo-blocked]" -> { name: 'Name', quality: '720p', labels: ['Not 24/7', 'Geo-blocked'] }
export function splitTitle(title) {
  let s = String(title || '').trim()
  const labels = []
  s = s.replace(/\[([^\]]+)\]/g, (_, l) => { labels.push(l.trim()); return ' ' })
  let quality = ''
  s = s.replace(/\((\d{3,4}[pi])\)/i, (_, q) => { quality = q.toLowerCase(); return ' ' })
  return { name: s.replace(/\s+/g, ' ').trim(), quality, labels }
}

const qn = (q) => parseInt(q, 10) || 0

/**
 * One channel per tvg-id (or name when there is no id), all its streams as sources.
 * Sources: https first (an https page cannot load http), then higher quality, then streams without referrer / user-agent needs.
 */
export function groupChannels(entries) {
  const map = new Map()
  for (const e of entries) {
    const key = (e.id ? e.id.replace(/@.*$/, '') : '') || e.name.toLowerCase()
    let ch = map.get(key)
    if (!ch) { ch = { key, name: e.name, logo: e.logo, groups: [], sources: [] }; map.set(key, ch) }
    if (!ch.logo && e.logo) ch.logo = e.logo
    for (const g of e.groups) if (!ch.groups.includes(g)) ch.groups.push(g)
    if (!ch.sources.some((s) => s.url === e.url)) {
      ch.sources.push({ url: e.url, quality: e.quality, labels: e.labels, http: /^http:/i.test(e.url), needsHeaders: !!(e.referrer || e.userAgent) })
    }
  }
  for (const ch of map.values()) {
    ch.sources.sort((a, b) => (a.http - b.http) || (qn(b.quality) - qn(a.quality)) || (a.needsHeaders - b.needsHeaders))
    ch.labels = [...new Set(ch.sources.flatMap((s) => s.labels))]
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** Sources this page can try: on an https page, http streams are blocked by the browser (mixed content). */
export function playable(ch, pageIsHttps) {
  return pageIsHttps ? ch.sources.filter((s) => !s.http) : ch.sources.slice()
}

/** iptv-org playlist URL for a list key like {type:'country', code:'my'}. */
export function playlistUrl(list) {
  const base = 'https://iptv-org.github.io/iptv/'
  const code = String(list.code || '').toLowerCase().replace(/[^a-z0-9-]/g, '')
  if (!code) throw new Error('empty code')
  if (list.type === 'country') return `${base}countries/${code}.m3u`
  if (list.type === 'language') return `${base}languages/${code}.m3u`
  if (list.type === 'category') return `${base}categories/${code}.m3u`
  throw new Error('unknown list type ' + list.type)
}

export function matches(ch, q) {
  q = String(q || '').trim().toLowerCase()
  if (!q) return true
  return ch.name.toLowerCase().includes(q) || ch.groups.some((g) => g.toLowerCase().includes(q))
}
