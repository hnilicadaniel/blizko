// GET media endpoint game-api (26. 12. 2026) — serverové dlaždice
// Čo je to? a orezaná ukážka Hádaj pesničku.
// ---------------------------------------------------------------
// Každá požiadavka nesie kód hry + neuhádnuteľný kľúč kola (view ho
// posiela len v media URL). Endpoint vždy čerstvo overí stav hry
// v DB (obrazok_state / pesnicka_state: kľúč, fáza, čas odkrytia,
// segmentIdx) a vydá len to, čo je práve povolené:
//  - obrazok-tile:    jedna odkrytá dlaždica 6×5 (JPEG výrez),
//  - obrazok-full:    celý obrázok, len reveal/finished,
//  - obrazok-gallery: obrázok z galérie (už odhalené kolo),
//  - pesnicka:        M4A orezaná na povolený úsek; celých 30 s
//                     len reveal/finished.
//  - suboj-img:       celý obrázok bežiacej obrázkovej otázky
//                     Súboja mozgov, kedykoľvek počas current (TV
//                     pred časomierou, dlaždice robí CSS klienta).
//  - suboj-audio:     celá hudobná ukážka bežiacej hudobnej otázky
//                     Súboja, len po štarte časomiery / po odhalení
//                     (endpoint rolu nepozná, kľúč má aj guest ping).
// Starý ?img=<id> proxy (celý obrázok komukoľvek) je zrušený.
// Čistá logika (kľúče, URL, trim) je v media-proxy.ts.
// deno-lint-ignore-file no-explicit-any
import { supabase } from './db.ts'
import {
  isMediaKey,
  mediaKeyEquals,
  obrazokRevealedTileCount,
  OBRAZOK_TILE_COLS,
  OBRAZOK_TILE_COUNT,
  OBRAZOK_TILE_ROWS,
  parseRangeHeader,
  PESNICKA_SEGMENT_SECONDS,
  subojMediaTarget,
  trimM4aToSeconds,
  wikimediaThumbUrl,
} from './media-proxy.ts'
import { OBRAZKY } from './data/obrazky.ts'

// Súboj obrázková otázka nesie len imageId; URL z banky pozná len
// server (názov v ceste Wikimedia URL je odpoveď).
const OBRAZOK_IMG_BY_ID = new Map(OBRAZKY.map((o) => [o.id, o.img]))

const CANVAS_W = 960
const CANVAS_H = 720
const TILE_W = CANVAS_W / OBRAZOK_TILE_COLS
const TILE_H = CANVAS_H / OBRAZOK_TILE_ROWS
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_AUDIO_BYTES = 4 * 1024 * 1024

// Jednoduchý rate-limit v pamäti izolátu. Limity sú voľné — partia
// pri stole zdieľa IP a dlaždice ťahá každý telefón zvlášť
// (30 dlaždíc × 10 hráčov na kolo).
const hits = new Map<string, number[]>()
function rateLimited(ip: string): boolean {
  const now = Date.now()
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000)
  arr.push(now)
  hits.set(ip, arr)
  if (hits.size > 5000) hits.clear()
  return arr.length > 1200
}

function fail(status: number, cors: Record<string, string>): Response {
  return new Response(status === 403 ? 'Forbidden' : status === 404 ? 'Not found' : 'Bad gateway', {
    status,
    headers: { ...cors, 'Cache-Control': 'no-store' },
  })
}

async function fetchGameMedia(code: string): Promise<any | null> {
  const { data, error } = await supabase
    .from('games')
    .select('code, mode, obrazok_state, pesnicka_state')
    .eq('code', code)
    .maybeSingle()
  if (error) {
    console.error('media: čítanie hry zlyhalo:', error)
    return null
  }
  return data ?? null
}

/** Súboj večer: z kviz_state len to, čo overenie média potrebuje
 *  (príznak suboj, bežiaca otázka s mediaKey, otázky s typom /
 *  imageId / previewUrl) — PIN ani tokeny sa neťahajú. */
async function fetchSubojMedia(code: string): Promise<any | null> {
  const { data, error } = await supabase
    .from('games')
    .select(
      'code, mode, suboj:kviz_state->suboj, current:kviz_state->current, questions:kviz_state->questions, practice:kviz_state->practice',
    )
    .eq('code', code)
    .maybeSingle()
  if (error) {
    console.error('media: čítanie Súboj večera zlyhalo:', error)
    return null
  }
  return data ?? null
}

function stateObject(raw: unknown): any | null {
  return raw && typeof raw === 'object' ? raw : null
}

async function fetchUpstream(
  url: string,
  maxBytes: number,
  accept: (contentType: string) => boolean,
): Promise<Uint8Array | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 8000)
      try {
        const res = await fetch(url, {
          signal: ctrl.signal,
          headers: { 'User-Agent': 'Blizko/1.0 (https://blizko.win)' },
        })
        if (!res.ok) continue
        const contentType = res.headers.get('content-type') ?? ''
        if (!accept(contentType)) return null
        const declared = Number(res.headers.get('content-length') ?? 0)
        if (declared > maxBytes) return null
        const bytes = new Uint8Array(await res.arrayBuffer())
        if (bytes.length === 0 || bytes.length > maxBytes) return null
        return bytes
      } finally {
        clearTimeout(timer)
      }
    } catch {
      // Sieťový výpadok / timeout — jeden retry, potom 502.
    }
  }
  return null
}

// --- Obrázky: dekódovanie, zloženie plátna, dlaždice ----------------

let imageScriptPromise: Promise<any> | null = null
function loadImageScript(): Promise<any> {
  // Dynamický import: keby npm balík v Dene zlyhal, padnú len
  // dlaždice, nie celá game-api. esbuild bundle necháva npm:*
  // externé (scripts/build-game-api-bundle.mjs).
  if (!imageScriptPromise) {
    imageScriptPromise = import('npm:imagescript@4.5.1').catch((e) => {
      imageScriptPromise = null
      throw e
    })
  }
  return imageScriptPromise
}

interface CanvasEntry {
  canvas: any
  tiles: Map<number, Uint8Array>
  full: Uint8Array | null
}

// Cache zložených plátien v pamäti izolátu (960×720 RGBA ≈ 2,7 MB
// na obrázok + zakódované dlaždice); LRU strop 6 obrázkov.
const canvasCache = new Map<string, Promise<CanvasEntry>>()

function isWikimediaUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && /(^|\.)wikimedia\.org$/.test(u.hostname)
  } catch {
    return false
  }
}

async function composeCanvas(imgUrl: string): Promise<CanvasEntry> {
  const { Image } = await loadImageScript()
  const candidates = [wikimediaThumbUrl(imgUrl), imgUrl].filter(
    (u, i, arr): u is string => !!u && arr.indexOf(u) === i,
  )
  let lastError: unknown = null
  for (const candidate of candidates) {
    const bytes = await fetchUpstream(candidate, MAX_IMAGE_BYTES, (ct) =>
      ct.startsWith('image/'))
    if (!bytes) continue
    try {
      const img = await Image.decode(bytes, {
        maxPixels: 16_000_000,
        threads: 1,
      })
      // Plátno 4:3 ako doterajšia scéna v klientovi: rozmazané
      // pozadie (cover, blur, stmavenie) + celý obrázok (contain),
      // aby hlavy neboli orezané a dlaždice sedeli na mriežku.
      const backdrop = img.clone()
        .resize({ width: CANVAS_W, height: CANVAS_H, fit: 'cover' })
        .blur(18)
        .brightness(0.75)
      const fg = img.clone().resize({ width: CANVAS_W, height: CANVAS_H, fit: 'contain' })
      const canvas = backdrop.composite(fg, {
        x: Math.round((CANVAS_W - fg.width) / 2),
        y: Math.round((CANVAS_H - fg.height) / 2),
      })
      return { canvas, tiles: new Map(), full: null }
    } catch (e) {
      lastError = e
    }
  }
  throw lastError ?? new Error('obrázok sa nepodarilo načítať')
}

function getCanvas(imgUrl: string): Promise<CanvasEntry> {
  let entry = canvasCache.get(imgUrl)
  if (!entry) {
    entry = composeCanvas(imgUrl).catch((e) => {
      canvasCache.delete(imgUrl)
      throw e
    })
    canvasCache.set(imgUrl, entry)
    while (canvasCache.size > 6) {
      const oldest = canvasCache.keys().next().value as string
      if (oldest === imgUrl) break
      canvasCache.delete(oldest)
    }
  } else {
    // LRU: presuň na koniec.
    canvasCache.delete(imgUrl)
    canvasCache.set(imgUrl, entry)
  }
  return entry
}

async function imageResponse(
  imgUrl: string,
  tile: number | null,
  cors: Record<string, string>,
): Promise<Response> {
  if (!isWikimediaUrl(imgUrl)) return fail(502, cors)
  try {
    const entry = await getCanvas(imgUrl)
    let bytes: Uint8Array
    if (tile === null) {
      if (!entry.full) entry.full = await entry.canvas.encodeJPEG({ quality: 85 })
      bytes = entry.full
    } else {
      let tileBytes = entry.tiles.get(tile)
      if (!tileBytes) {
        const x = (tile % OBRAZOK_TILE_COLS) * TILE_W
        const y = Math.floor(tile / OBRAZOK_TILE_COLS) * TILE_H
        tileBytes = await entry.canvas.extract(x, y, TILE_W, TILE_H)
          .encodeJPEG({ quality: 82 })
        entry.tiles.set(tile, tileBytes)
      }
      bytes = tileBytes
    }
    return new Response(bytes as BodyInit, {
      headers: {
        ...cors,
        'Content-Type': 'image/jpeg',
        'Content-Length': String(bytes.length),
        // Obsah je pre daný kľúč+dlaždicu nemenný; private, lebo
        // URL nesie kľúč kola (nesmie do zdieľanej cache).
        'Cache-Control': 'private, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (e) {
    console.error('media: obrázok zlyhal:', e)
    return fail(502, cors)
  }
}

// --- Pesnička: proxy + trim -----------------------------------------

const audioCache = new Map<string, Promise<Uint8Array>>()
const trimmedCache = new Map<string, Uint8Array>()

function isApplePreviewUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' &&
      (/(^|\.)apple\.com$/.test(u.hostname) || /(^|\.)mzstatic\.com$/.test(u.hostname))
  } catch {
    return false
  }
}

function getPreviewBytes(previewUrl: string): Promise<Uint8Array> {
  let entry = audioCache.get(previewUrl)
  if (!entry) {
    entry = (async () => {
      const bytes = await fetchUpstream(previewUrl, MAX_AUDIO_BYTES, (ct) =>
        ct.startsWith('audio/') || ct.startsWith('application/octet-stream'))
      if (!bytes) throw new Error('ukážka sa nepodarila načítať')
      return bytes
    })().catch((e) => {
      audioCache.delete(previewUrl)
      throw e
    })
    audioCache.set(previewUrl, entry)
    while (audioCache.size > 4) {
      const oldest = audioCache.keys().next().value as string
      if (oldest === previewUrl) break
      audioCache.delete(oldest)
    }
  }
  return entry
}

async function audioResponse(
  req: Request,
  previewUrl: string,
  limitSeconds: number | null,
  etag: string,
  cors: Record<string, string>,
): Promise<Response> {
  if (!isApplePreviewUrl(previewUrl)) return fail(502, cors)
  try {
    const cacheKey = `${previewUrl}|${limitSeconds ?? 'full'}`
    let bytes = trimmedCache.get(cacheKey)
    if (!bytes) {
      const original = await getPreviewBytes(previewUrl)
      const trimmed = trimM4aToSeconds(original, limitSeconds)
      if (!trimmed) {
        // Pred odhalením nikdy celé médium (fail closed); po
        // odhalení je originál v poriadku (názov už je známy).
        if (limitSeconds !== null) return fail(502, cors)
        bytes = original
      } else {
        bytes = trimmed
      }
      trimmedCache.set(cacheKey, bytes)
      while (trimmedCache.size > 24) {
        const oldest = trimmedCache.keys().next().value as string
        if (oldest === cacheKey) break
        trimmedCache.delete(oldest)
      }
    }
    const headers: Record<string, string> = {
      ...cors,
      'Content-Type': 'audio/mp4',
      'Accept-Ranges': 'bytes',
      // no-cache + ETag: seg=full URL sa po odhalení nesmie
      // servírovať zo starej cache a naopak.
      'Cache-Control': 'private, no-cache',
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
    }
    if (req.headers.get('if-none-match') === etag) {
      return new Response(null, { status: 304, headers })
    }
    const range = parseRangeHeader(req.headers.get('range'), bytes.length)
    if (range === 'unsatisfiable') {
      return new Response(null, {
        status: 416,
        headers: { ...headers, 'Content-Range': `bytes */${bytes.length}` },
      })
    }
    if (range) {
      const slice = bytes.slice(range.start, range.end + 1)
      return new Response(slice as BodyInit, {
        status: 206,
        headers: {
          ...headers,
          'Content-Length': String(slice.length),
          'Content-Range': `bytes ${range.start}-${range.end}/${bytes.length}`,
        },
      })
    }
    return new Response(bytes as BodyInit, {
      headers: { ...headers, 'Content-Length': String(bytes.length) },
    })
  } catch (e) {
    console.error('media: ukážka zlyhala:', e)
    return fail(502, cors)
  }
}

// --- Vstup ------------------------------------------------------------

/** Obslúži GET media požiadavku; null = nie je to media (volajúci
 *  vráti health odpoveď). Starý ?img=<id> proxy je mŕtvy (404). */
export async function handleMediaGet(
  req: Request,
  cors: Record<string, string>,
): Promise<Response | null> {
  const params = new URL(req.url).searchParams
  const media = params.get('media')
  if (!media) {
    return params.has('img') ? fail(404, cors) : null
  }
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (rateLimited(ip)) return fail(429, cors)

  const code = (params.get('code') ?? '').trim().toUpperCase()
  const key = params.get('key') ?? ''
  if (!/^[A-Z0-9-]{3,16}$/.test(code) || !isMediaKey(key)) return fail(403, cors)

  if (media === 'suboj-img' || media === 'suboj-audio') {
    const evening = await fetchSubojMedia(code)
    if (!evening) return fail(404, cors)
    if (evening.mode !== 'kviz') return fail(403, cors)
    // Kľúč + typ + časovanie overí čistá kontrola nad kviz_state:
    // obrázok len obrazkova (kedykoľvek current), audio len hudobna
    // a až po štarte časomiery alebo po odhalení.
    const target = subojMediaTarget(evening, key, media)
    if (!target) return fail(403, cors)
    if (target.kind === 'image') {
      const img = OBRAZOK_IMG_BY_ID.get(target.imageId)
      if (!img) return fail(403, cors)
      return imageResponse(img, null, cors)
    }
    return audioResponse(req, target.previewUrl, null, `"${key.slice(0, 12)}-suboj"`, cors)
  }

  const game = await fetchGameMedia(code)
  if (!game) return fail(404, cors)

  if (media === 'obrazok-tile' || media === 'obrazok-full' || media === 'obrazok-gallery') {
    if (game.mode !== 'obrazok') return fail(403, cors)
    const state = stateObject(game.obrazok_state)
    if (!state) return fail(403, cors)

    if (media === 'obrazok-gallery') {
      if (!mediaKeyEquals(key, state.galleryKey)) return fail(403, cors)
      const round = Number(params.get('round'))
      const item = Array.isArray(state.gallery)
        ? state.gallery.find((g: any) => g?.round === round)
        : null
      if (!item || typeof item.img !== 'string') return fail(403, cors)
      return imageResponse(item.img, null, cors)
    }

    if (!mediaKeyEquals(key, state.mediaKey)) return fail(403, cors)
    const picture = stateObject(state.picture)
    if (!picture || typeof picture.img !== 'string') return fail(403, cors)

    if (media === 'obrazok-full') {
      if (state.phase !== 'reveal' && state.phase !== 'finished') return fail(403, cors)
      return imageResponse(picture.img, null, cors)
    }
    // Dlaždica: len keď ju serverový čas už odkryl.
    const tile = Number(params.get('t'))
    if (!Number.isInteger(tile) || tile < 0 || tile >= OBRAZOK_TILE_COUNT) {
      return fail(403, cors)
    }
    const tileOrder = Array.isArray(state.tileOrder) ? state.tileOrder : []
    const revealed = obrazokRevealedTileCount(state)
    if (!tileOrder.slice(0, revealed).includes(tile)) return fail(403, cors)
    return imageResponse(picture.img, tile, cors)
  }

  if (media === 'pesnicka') {
    if (game.mode !== 'pesnicka') return fail(403, cors)
    const state = stateObject(game.pesnicka_state)
    if (!state || !mediaKeyEquals(key, state.mediaKey)) return fail(403, cors)
    const song = stateObject(state.song)
    if (!song || typeof song.previewUrl !== 'string') return fail(403, cors)
    const revealed = state.phase === 'reveal' || state.phase === 'finished'
    if (!revealed && state.phase !== 'round') return fail(403, cors)

    const segParam = params.get('seg') ?? ''
    if (revealed) {
      return audioResponse(req, song.previewUrl, null, `"${key.slice(0, 12)}-full"`, cors)
    }
    if (segParam === 'full') return fail(403, cors)
    const requested = segParam === '' ? Number(state.segmentIdx ?? 0) : Number(segParam)
    if (!Number.isInteger(requested) || requested < 0) return fail(403, cors)
    // Nikdy viac, než dovoľuje segmentIdx v DB; menší úsek je OK
    // (view mohol byť starší než stav).
    const allowedIdx = Math.min(
      requested,
      Math.max(0, Math.min(Number(state.segmentIdx ?? 0), PESNICKA_SEGMENT_SECONDS.length - 1)),
    )
    return audioResponse(
      req,
      song.previewUrl,
      PESNICKA_SEGMENT_SECONDS[allowedIdx],
      `"${key.slice(0, 12)}-${allowedIdx}"`,
      cors,
    )
  }

  return fail(404, cors)
}
