// Serverové médium pre Čo je to? a Hádaj pesničku (26. 12. 2026).
// ---------------------------------------------------------------
// Klient už nikdy nedostane celé médium pred odhalením:
//  - Čo je to?: view posiela len URL jednotlivých odkrytých dlaždíc
//    (6×5) s neuhádnuteľným kľúčom kola; GET endpoint (media-
//    endpoint.ts) overí kľúč + stav hry v DB a vráti len orezanú
//    dlaždicu. Celý obrázok ide až po odhalení (fáza reveal/
//    finished), galéria cez samostatný kľúč galérie a len pre kolá,
//    ktoré už v galérii sú — nikdy priama Wikimedia URL s názvom.
//  - Hádaj pesničku: view neposiela Apple previewUrl, len proxy URL
//    s kľúčom kola; GET overí segmentIdx v DB a vráti M4A orezanú
//    na povolené sekundy (trimM4aToSeconds nižšie). Celých 30 s až
//    po odhalení.
//  - Súboj mozgov: view neposiela ?img=<id> ani Apple previewUrl,
//    len proxy URL s kľúčom bežiacej otázky (SubojCurrent.mediaKey,
//    rotuje pri každom openQuestion); GET overí kviz_state, kľúč aj
//    typ otázky (subojMediaTarget nižšie). Obrázok ide kedykoľvek
//    počas current (TV ho potrebuje pred časomierou, odkrývanie po
//    dlaždiciach robí CSS v klientovi), audio až po štarte
//    časomiery alebo po odhalení — endpoint rolu nepozná a kľúč sa
//    dostane aj do verejného guest pingu, takže pred časomierou
//    audio nevydá nikomu, ani moderátorovi.
// Tento modul je čistý (bez DB a siete), aby sa dal testovať mimo
// Dena; game-core.ts z neho berie konštanty a URL, aby sa hodnoty
// nerozišli medzi view a endpointom.
import { envBinding, envGet } from './env.ts'

// --- Konštanty (jediný zdroj pravdy pre core aj endpoint) ----------

/** Dĺžky úsekov ukážky v sekundách podľa segmentIdx (0 = 0,5 s). */
export const PESNICKA_SEGMENT_SECONDS = [0.5, 1, 2, 5, 10, 15]

export const OBRAZOK_TILE_COLS = 6
export const OBRAZOK_TILE_ROWS = 5
export const OBRAZOK_TILE_COUNT = OBRAZOK_TILE_COLS * OBRAZOK_TILE_ROWS

/** Celkový čas odkrytia celého obrázka podľa rýchlosti z lobby. */
export const OBRAZOK_REVEAL_MS_BY_SPEED: Record<string, number> = {
  pomala: 75_000,
  stredna: 45_000,
  rychla: 30_000,
}

// --- Kľúče kôl ------------------------------------------------------

/** Nový neuhádnuteľný kľúč kola/galérie: 32 náhodných bajtov
 *  (base64url). Žije len v serverovom stave hry (obrazok_state /
 *  pesnicka_state); klient ho vidí len ako súčasť media URL. */
export function newMediaKey(): string {
  const buf = new Uint8Array(32)
  crypto.getRandomValues(buf)
  let bin = ''
  buf.forEach((b) => {
    bin += String.fromCharCode(b)
  })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function isMediaKey(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{32,64}$/.test(value)
}

/** Porovnanie kľúčov v konštantnom čase (dĺžka sa neprezrádza
 *  skratkou — kľúče majú pevnú dĺžku, ale lacná poistka). */
export function mediaKeyEquals(a: unknown, b: unknown): boolean {
  if (!isMediaKey(a) || !isMediaKey(b)) return false
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  }
  return diff === 0
}

// --- URL pre view ---------------------------------------------------

function mediaUrl(params: Record<string, string>): string {
  const qs = new URLSearchParams(params).toString()
  // Cloudflare (29. 12. 2026): MEDIA_BASE_URL =
  // https://blizko.win/api/game-api (MIGRATION-MAP §4, nastavené
  // vo wrangler.toml.example / Pages vars). Keby premenná na
  // Cloudflare chýbala, D1 binding DB prezradí prostredie a
  // použije sa tá istá adresa natvrdo — médiá nesmú potichu
  // ukazovať na Supabase, ktorý tam už nebeží.
  // Supabase: SUPABASE_URL dodáva Edge Function automaticky.
  // Mimo servera (testy) je základ prázdny a URL je relatívna.
  const cfBase = envGet('MEDIA_BASE_URL').replace(/\/+$/, '')
  if (cfBase) return `${cfBase}?${qs}`
  const supabaseUrl = envGet('SUPABASE_URL').replace(/\/+$/, '')
  if (supabaseUrl) return `${supabaseUrl}/functions/v1/game-api?${qs}`
  if (envBinding('DB')) return `https://blizko.win/api/game-api?${qs}`
  return `/functions/v1/game-api?${qs}`
}

/** URL jednej dlaždice obrázka. Kód hry v URL nie je tajný (hráči ho
 *  poznajú); autorizuje až kľúč kola + stav v DB na serveri. */
export function obrazokTileUrl(code: string, key: string, tile: number): string {
  return mediaUrl({ media: 'obrazok-tile', code, key, t: String(tile) })
}

/** URL celého obrázka aktuálneho kola — server ju vydá len vo fáze
 *  reveal/finished. */
export function obrazokFullUrl(code: string, key: string): string {
  return mediaUrl({ media: 'obrazok-full', code, key })
}

/** URL obrázka z galérie (už odhalené kolo) — server overí kľúč
 *  galérie a to, že kolo v galérii naozaj je. */
export function obrazokGalleryUrl(code: string, galleryKey: string, round: number): string {
  return mediaUrl({ media: 'obrazok-gallery', code, key: galleryKey, round: String(round) })
}

/** URL ukážky pesničky. seg je len žiadaný úsek (alebo 'full');
 *  server nikdy nevydá viac, než dovoľuje segmentIdx/fáza v DB. */
export function pesnickaAudioUrl(code: string, key: string, seg: number | 'full'): string {
  return mediaUrl({ media: 'pesnicka', code, key, seg: String(seg) })
}

/** URL obrázka bežiacej obrázkovej otázky Súboja mozgov. Kód večera
 *  v URL nie je tajný; autorizuje kľúč otázky + kviz_state v DB. */
export function subojImageUrl(code: string, key: string): string {
  return mediaUrl({ media: 'suboj-img', code, key })
}

/** URL hudobnej ukážky bežiacej hudobnej otázky Súboja mozgov.
 *  Server ju vydá len po štarte časomiery alebo po odhalení. */
export function subojAudioUrl(code: string, key: string): string {
  return mediaUrl({ media: 'suboj-audio', code, key })
}

// --- Súboj mozgov: čo smie endpoint vydať ---------------------------
// Čistá kontrola nad kviz_state (endpoint si z DB ťahá len suboj,
// current, questions a practice), aby sa dala testovať mimo Dena.

export interface SubojMediaCurrentLike {
  index?: unknown
  practice?: unknown
  startedAt?: unknown
  revealed?: unknown
  mediaKey?: unknown
}

export interface SubojMediaStateLike {
  suboj?: unknown
  current?: SubojMediaCurrentLike | null
  questions?: unknown
  practice?: unknown
}

export type SubojMediaTarget =
  | { kind: 'image'; imageId: number }
  | { kind: 'audio'; previewUrl: string }

/** Overí kľúč bežiacej otázky a typ otázky; vráti, čo sa smie vydať,
 *  alebo null (403). Obrázok len pre obrazkova, kedykoľvek počas
 *  current (TV pred časomierou, dlaždice robí CSS). Audio len pre
 *  hudobna a až keď časomiera beží alebo je odhalené: endpoint rolu
 *  nepozná a kľúč dostane okrem oprávneného view aj verejný guest
 *  ping, takže samotný kľúč pred časomierou nestačí — ani pre
 *  moderátora. Starý večer bez mediaKey (pred touto zmenou) médium
 *  nedostane, kým sa neotvorí ďalšia otázka (fail closed). */
export function subojMediaTarget(
  state: SubojMediaStateLike | null | undefined,
  key: unknown,
  media: string,
): SubojMediaTarget | null {
  if (!state || state.suboj !== true) return null
  const cur = state.current
  if (!cur || typeof cur !== 'object') return null
  if (!mediaKeyEquals(key, cur.mediaKey)) return null
  const arr = cur.practice === true ? state.practice : state.questions
  if (!Array.isArray(arr)) return null
  const idx = cur.index
  if (typeof idx !== 'number' || !Number.isInteger(idx)) return null
  const q = arr[idx] as { type?: unknown; imageId?: unknown; previewUrl?: unknown } | undefined
  if (!q || typeof q !== 'object') return null
  if (media === 'suboj-img') {
    if (q.type !== 'obrazkova') return null
    if (typeof q.imageId !== 'number' || !Number.isInteger(q.imageId)) return null
    return { kind: 'image', imageId: q.imageId }
  }
  if (media === 'suboj-audio') {
    if (q.type !== 'hudobna') return null
    if (typeof q.previewUrl !== 'string' || !q.previewUrl) return null
    const timerRunning =
      typeof cur.startedAt === 'string' && !Number.isNaN(Date.parse(cur.startedAt))
    if (!timerRunning && cur.revealed !== true) return null
    return { kind: 'audio', previewUrl: q.previewUrl }
  }
  return null
}

// --- Čas odkrytia dlaždíc (zrkadlí game-core) -----------------------

export interface ObrazokMediaStateLike {
  phase: string
  speed?: string
  dailyActive?: boolean
  startedAt?: string | null
  pausedMs?: number
  pauseStartedAt?: string | null
}

/** Koľko dlaždíc je práve odkrytých — riadi server časom
 *  (startedAt + rýchlosť + pauzy pri „Viem!"). Denná výzva má pre
 *  všetkých strednú rýchlosť. game-core používa túto funkciu, aby
 *  view a media endpoint počítali rovnako. */
export function obrazokRevealedTileCount(
  s: ObrazokMediaStateLike,
  now = Date.now(),
): number {
  if (s.phase === 'last' || s.phase === 'reveal' || s.phase === 'finished') {
    return OBRAZOK_TILE_COUNT
  }
  if (s.phase !== 'round' || !s.startedAt) return 0
  const speed = s.dailyActive ? 'stredna' : (s.speed ?? 'stredna')
  const totalMs = OBRAZOK_REVEAL_MS_BY_SPEED[speed] ?? OBRAZOK_REVEAL_MS_BY_SPEED.stredna
  const end = s.pauseStartedAt ? Date.parse(s.pauseStartedAt) : now
  const activeMs = Math.max(0, end - Date.parse(s.startedAt) - (s.pausedMs ?? 0))
  const perTile = totalMs / OBRAZOK_TILE_COUNT
  return Math.min(OBRAZOK_TILE_COUNT, Math.floor(activeMs / perTile))
}

// --- Wikimedia náhľad -----------------------------------------------

/** Z originálnej Wikimedia URL spraví 960px náhľad (thumb), aby
 *  server nedekódoval niekoľkomegabajtové originály a aby sa
 *  aplikovala EXIF orientácia. Vráti null, keď URL už náhľad je
 *  alebo transformácia nedáva zmysel (vtedy sa použije originál).
 *  WebP náhľad sa žiada ako PNG (.webp.png), lebo časť dekodérov
 *  WebP nevie; serverový dekodér ho síce vie, PNG je istota. */
export function wikimediaThumbUrl(img: string): string | null {
  let url: URL
  try {
    url = new URL(img)
  } catch {
    return null
  }
  if (!/(^|\.)wikimedia\.org$/.test(url.hostname)) return null
  const parts = url.pathname.split('/').filter(Boolean)
  // .../wikipedia/commons/thumb/a/ab/File.jpg/960px-File.jpg
  const thumbIdx = parts.indexOf('thumb')
  if (thumbIdx >= 0) {
    const last = parts[parts.length - 1]
    if (/\.webp$/i.test(last)) {
      parts[parts.length - 1] = `${last}.png`
      url.pathname = `/${parts.join('/')}`
      return url.toString()
    }
    return null
  }
  // .../wikipedia/commons/a/ab/File.jpg -> .../thumb/a/ab/File.jpg/960px-File.jpg
  if (parts.length < 4) return null
  const file = parts[parts.length - 1]
  if (!/\.(jpe?g|png|webp|gif)$/i.test(file)) return null
  const thumbName = /\.webp$/i.test(file) ? `960px-${file}.png` : `960px-${file}`
  url.pathname = `/${[...parts.slice(0, -3), 'thumb', ...parts.slice(-3), thumbName].join('/')}`
  return url.toString()
}

// --- Range hlavička (audio na iOS Safari) ---------------------------

export type RangeResult = { start: number; end: number } | 'unsatisfiable' | null

/** Jednoduchý single-range parser: bytes=start-end / start- / -suffix.
 *  null = hlavička chýba/neplatná (vráti sa celé telo, 200). */
export function parseRangeHeader(header: string | null, total: number): RangeResult {
  if (!header || total <= 0) return null
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!m || (m[1] === '' && m[2] === '')) return null
  if (m[1] === '') {
    const suffix = Number(m[2])
    if (suffix <= 0) return 'unsatisfiable'
    return { start: Math.max(0, total - suffix), end: total - 1 }
  }
  const start = Number(m[1])
  const end = m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1)
  if (start >= total || end < start) return 'unsatisfiable'
  return { start, end }
}

// --- M4A/MP4 trim ---------------------------------------------------
// Apple preview je M4A (AAC v MP4): ftyp, moov (vpredu), mdat.
// Orezanie na povolené sekundy bez dekódovania: ponechajú sa len
// samply (AAC rámce), ktoré začínajú pred limitom, prestavajú sa
// tabuľky stts/stsc/stsz/stco, duration v mvhd/tkhd/mdhd/elst a
// mdat sa oreže na hranici samplov. Metadata (udta/meta/ilst —
// iTunSMPB s celkovou dĺžkou, prípadný názov) a roll skupiny
// (sgpd/sbgp) sa zahadzujú. Všetky samply idú do jedného chunku.
// Pri nečakanom tvare súboru vráti null — volajúci pred odhalením
// nesmie v takom prípade poslať celé médium (fail closed).

interface Mp4Box {
  type: string
  start: number
  size: number
  headerSize: number
}

function parseBoxes(bytes: Uint8Array, start: number, end: number): Mp4Box[] | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const boxes: Mp4Box[] = []
  let off = start
  while (off + 8 <= end) {
    let size = view.getUint32(off)
    const type = String.fromCharCode(bytes[off + 4], bytes[off + 5], bytes[off + 6], bytes[off + 7])
    let headerSize = 8
    if (size === 1) {
      if (off + 16 > end) return null
      const big = view.getBigUint64(off + 8)
      if (big > BigInt(Number.MAX_SAFE_INTEGER)) return null
      size = Number(big)
      headerSize = 16
    } else if (size === 0) {
      size = end - off
    }
    if (size < headerSize || off + size > end) return null
    boxes.push({ type, start: off, size, headerSize })
    off += size
  }
  return off === end ? boxes : null
}

function boxBytes(type: string, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + payload.length)
  new DataView(out.buffer).setUint32(0, out.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(payload, 8)
  return out
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(total)
  let off = 0
  for (const p of parts) {
    out.set(p, off)
    off += p.length
  }
  return out
}

function u32Payload(values: number[]): Uint8Array {
  const out = new Uint8Array(values.length * 4)
  const view = new DataView(out.buffer)
  values.forEach((v, i) => view.setUint32(i * 4, v >>> 0))
  return out
}

/** Oreže M4A/MP4 na limitSeconds (null = celé, len očistené od
 *  metadát a prestavané). Vráti null pri nepodporovanom tvare. */
export function trimM4aToSeconds(
  input: Uint8Array,
  limitSeconds: number | null,
): Uint8Array | null {
  try {
    return trimM4aInner(input, limitSeconds)
  } catch {
    return null
  }
}

function trimM4aInner(input: Uint8Array, limitSeconds: number | null): Uint8Array | null {
  const top = parseBoxes(input, 0, input.length)
  if (!top) return null
  const ftyp = top.find((b) => b.type === 'ftyp')
  const moov = top.find((b) => b.type === 'moov')
  if (!ftyp || !moov) return null
  const moovChildren = parseBoxes(input, moov.start + moov.headerSize, moov.start + moov.size)
  if (!moovChildren) return null
  const traks = moovChildren.filter((b) => b.type === 'trak')
  if (traks.length !== 1) return null
  const mvhd = moovChildren.find((b) => b.type === 'mvhd')
  if (!mvhd) return null

  const childOf = (parent: Mp4Box, type: string): Mp4Box | null => {
    const kids = parseBoxes(input, parent.start + parent.headerSize, parent.start + parent.size)
    return kids?.find((b) => b.type === type) ?? null
  }
  const trak = traks[0]
  const mdia = childOf(trak, 'mdia')
  const mdhd = mdia ? childOf(mdia, 'mdhd') : null
  const minf = mdia ? childOf(mdia, 'minf') : null
  const stbl = minf ? childOf(minf, 'stbl') : null
  if (!mdia || !mdhd || !minf || !stbl) return null
  const stts = childOf(stbl, 'stts')
  const stsc = childOf(stbl, 'stsc')
  const stsz = childOf(stbl, 'stsz')
  const stco = childOf(stbl, 'stco') ?? childOf(stbl, 'co64')
  if (!stts || !stsc || !stsz || !stco) return null

  const view = new DataView(input.buffer, input.byteOffset, input.byteLength)
  const payload = (b: Mp4Box) => b.start + b.headerSize
  // Timescale/duration z mvhd a mdhd (verzia 0 aj 1).
  const readTimescaleDuration = (b: Mp4Box): { timescale: number; duration: number } | null => {
    const p = payload(b)
    const version = input[p]
    if (version === 1) {
      return {
        timescale: view.getUint32(p + 20),
        duration: Number(view.getBigUint64(p + 24)),
      }
    }
    if (version === 0) {
      return { timescale: view.getUint32(p + 12), duration: view.getUint32(p + 16) }
    }
    return null
  }
  const movie = readTimescaleDuration(mvhd)
  const media = readTimescaleDuration(mdhd)
  if (!movie || !media || movie.timescale <= 0 || media.timescale <= 0) return null

  // stts: (count, delta) páry -> delta každého samplu.
  const deltas: number[] = []
  {
    const p = payload(stts)
    const entries = view.getUint32(p + 4)
    if (stts.size < stts.headerSize + 8 + entries * 8) return null
    for (let i = 0; i < entries; i++) {
      const count = view.getUint32(p + 8 + i * 8)
      const delta = view.getUint32(p + 12 + i * 8)
      if (count > 200_000 || deltas.length + count > 200_000) return null
      for (let j = 0; j < count; j++) deltas.push(delta)
    }
  }
  // stsz: veľkosti samplov.
  const sizes: number[] = []
  {
    const p = payload(stsz)
    const uniform = view.getUint32(p + 4)
    const count = view.getUint32(p + 8)
    if (count !== deltas.length || count === 0) return null
    if (uniform > 0) {
      for (let i = 0; i < count; i++) sizes.push(uniform)
    } else {
      if (stsz.size < stsz.headerSize + 12 + count * 4) return null
      for (let i = 0; i < count; i++) sizes.push(view.getUint32(p + 12 + i * 4))
    }
  }
  // stsc + stco/co64: offset každého samplu v súbore.
  const sampleOffsets: number[] = new Array(sizes.length)
  let sampleDescIdx = 1
  {
    const pSc = payload(stsc)
    const scEntries: { firstChunk: number; perChunk: number; descIdx: number }[] = []
    const scCount = view.getUint32(pSc + 4)
    if (scCount === 0 || stsc.size < stsc.headerSize + 8 + scCount * 12) return null
    for (let i = 0; i < scCount; i++) {
      scEntries.push({
        firstChunk: view.getUint32(pSc + 8 + i * 12),
        perChunk: view.getUint32(pSc + 12 + i * 12),
        descIdx: view.getUint32(pSc + 16 + i * 12),
      })
    }
    const pCo = payload(stco)
    const chunkCount = view.getUint32(pCo + 4)
    const is64 = stco.type === 'co64'
    if (chunkCount === 0 || stco.size < stco.headerSize + 8 + chunkCount * (is64 ? 8 : 4)) {
      return null
    }
    let sample = 0
    for (let chunk = 1; chunk <= chunkCount && sample < sizes.length; chunk++) {
      let perChunk = 0
      for (const e of scEntries) {
        if (e.firstChunk <= chunk) perChunk = e.perChunk
      }
      if (perChunk <= 0) return null
      let off = is64
        ? Number(view.getBigUint64(pCo + 8 + (chunk - 1) * 8))
        : view.getUint32(pCo + 8 + (chunk - 1) * 4)
      for (let i = 0; i < perChunk && sample < sizes.length; i++) {
        sampleOffsets[sample] = off
        off += sizes[sample]
        sample++
      }
    }
    if (sample !== sizes.length) return null
    sampleDescIdx = scEntries[0].descIdx || 1
  }

  // Koľko samplov sa zmestí do limitu (samplu začínajúceho pred
  // limitom; AAC rámec je ~23 ms, klient aj tak stopne presne).
  let kept = sizes.length
  if (limitSeconds !== null) {
    const limitUnits = limitSeconds * media.timescale
    let acc = 0
    kept = 0
    while (kept < sizes.length && acc < limitUnits - 1e-6) {
      acc += deltas[kept]
      kept++
    }
    kept = Math.max(1, kept)
  }
  const keptDuration = deltas.slice(0, kept).reduce((a, b) => a + b, 0)
  const movieDuration = Math.round((keptDuration * movie.timescale) / media.timescale)

  // Over, že dáta ponechaných samplov sú v súbore.
  for (let i = 0; i < kept; i++) {
    if (sampleOffsets[i] < 0 || sampleOffsets[i] + sizes[i] > input.length) return null
  }

  // Nové tabuľky.
  const sttsEntries: number[] = []
  for (let i = 0; i < kept;) {
    let j = i
    while (j < kept && deltas[j] === deltas[i]) j++
    sttsEntries.push(j - i, deltas[i])
    i = j
  }
  const newStts = boxBytes('stts', u32Payload([0, sttsEntries.length / 2, ...sttsEntries]))
  const newStsc = boxBytes('stsc', u32Payload([0, 1, 1, kept, sampleDescIdx]))
  const newStsz = boxBytes('stsz', u32Payload([0, 0, kept, ...sizes.slice(0, kept)]))
  // stco sa dopíše, keď bude známa veľkosť moov (placeholder 0).
  const newStco = boxBytes('stco', u32Payload([0, 1, 0]))

  const patchDuration = (b: Mp4Box, duration: number, kind: 'mvhd' | 'tkhd' | 'mdhd'): Uint8Array => {
    const raw = input.slice(b.start, b.start + b.size)
    const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
    const p = b.headerSize
    const version = raw[p]
    // Offset duration poľa od začiatku payloadu podľa typu a verzie.
    const off = kind === 'tkhd'
      ? (version === 1 ? 28 : 20)
      : (version === 1 ? 24 : 16)
    if (version === 1) v.setBigUint64(p + off, BigInt(duration))
    else v.setUint32(p + off, duration >>> 0)
    return raw
  }
  const patchElst = (b: Mp4Box): Uint8Array | null => {
    const raw = input.slice(b.start, b.start + b.size)
    const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
    const p = b.headerSize
    const version = raw[p]
    const entries = v.getUint32(p + 4)
    if (entries !== 1) return null // viac záznamov: edts radšej zahodiť
    if (version === 1) {
      const origSeg = Number(v.getBigUint64(p + 8))
      const priming = Math.max(0, movie.duration - origSeg)
      v.setBigUint64(p + 8, BigInt(Math.max(0, movieDuration - priming)))
    } else if (version === 0) {
      const origSeg = v.getUint32(p + 8)
      const priming = Math.max(0, movie.duration - origSeg)
      v.setUint32(p + 8, Math.max(0, movieDuration - priming) >>> 0)
    } else {
      return null
    }
    return raw
  }

  const DROP = new Set(['udta', 'free', 'sgpd', 'sbgp'])
  const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts'])
  const rebuild = (b: Mp4Box): Uint8Array | null => {
    if (DROP.has(b.type)) return new Uint8Array(0)
    if (b.type === 'stts') return newStts
    if (b.type === 'stsc') return newStsc
    if (b.type === 'stsz') return newStsz
    if (b.type === 'stco' || b.type === 'co64') return newStco
    if (b.type === 'mvhd') return patchDuration(b, movieDuration, 'mvhd')
    if (b.type === 'tkhd') return patchDuration(b, movieDuration, 'tkhd')
    if (b.type === 'mdhd') return patchDuration(b, keptDuration, 'mdhd')
    if (b.type === 'elst') return patchElst(b)
    if (CONTAINERS.has(b.type)) {
      const kids = parseBoxes(input, b.start + b.headerSize, b.start + b.size)
      if (!kids) return null
      const parts: Uint8Array[] = []
      for (const kid of kids) {
        const rebuilt = rebuild(kid)
        if (rebuilt === null) {
          if (kid.type === 'edts') continue
          return null
        }
        parts.push(rebuilt)
      }
      return boxBytes(b.type, concatBytes(parts))
    }
    return input.slice(b.start, b.start + b.size)
  }

  const newMoov = rebuild(moov)
  if (!newMoov) return null
  const ftypBytes = input.slice(ftyp.start, ftyp.start + ftyp.size)
  const mdatDataOffset = ftypBytes.length + newMoov.length + 8
  // Dopíš stco: nájdi placeholder (jediný stco box v novom moov).
  {
    const needle = [0x73, 0x74, 0x63, 0x6f] // 'stco'
    let found = -1
    for (let i = 0; i + 4 <= newMoov.length; i++) {
      if (needle.every((c, j) => newMoov[i + j] === c)) {
        // Veľkosť boxu pred typom musí sedieť (20 bajtov).
        const size = new DataView(newMoov.buffer, newMoov.byteOffset + i - 4, 4).getUint32(0)
        if (size === 20) {
          found = i
          break
        }
      }
    }
    if (found < 0) return null
    new DataView(newMoov.buffer, newMoov.byteOffset + found + 4 + 8, 4)
      .setUint32(0, mdatDataOffset >>> 0)
  }
  const sampleData = concatBytes(
    Array.from({ length: kept }, (_, i) =>
      input.slice(sampleOffsets[i], sampleOffsets[i] + sizes[i])),
  )
  return concatBytes([ftypBytes, newMoov, boxBytes('mdat', sampleData)])
}
