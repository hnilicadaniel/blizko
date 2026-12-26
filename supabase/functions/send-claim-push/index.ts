// Supabase Edge Function: send-claim-push
// ---------------------------------------------------------------
// Odosielateľ push upozornení na nárok („ako hovor").
// Volá sa cez Database Webhook pri UPDATE na tabuľke missions.
// Keď misia prejde do statusu 'pending' (lovec nahlásil splnenie),
// pošle cieľovému hráčovi Web Push upozornenie.
//
// Bezpečnosť (26. 12. 2026): payload webhooku sa neverí — misia sa
// spätne overí v DB (status pending + zhoda id/game/target),
// duplicitné webhooky tlmí dedupe 1 push / misia / 120 s, telo má
// strop a odpoveď je jednotná { ok } bez dôvodov, aby sa z nej
// nedalo zistiť, či misia/odber existuje. Anon fallback je preč:
// číta sa len service-role kľúčom.
//
// NIKDY neloguj obsah subscription (endpoint, p256dh, auth) ani text misie —
// push aj tak nesie len všeobecný text „Niekto tvrdí…", bez mena lovca.
//
// Potrebné secrety (Supabase Dashboard → Edge Functions → send-claim-push):
//   VAPID_PUBLIC_KEY  — verejný kľúč VAPID páru (rovnaký ako v src/lib/push.ts)
//   VAPID_PRIVATE_KEY — súkromný kľúč VAPID páru (NIKDY do repozitára!)
//   VAPID_SUBJECT     — napr. mailto:blizko@blizko.win
// SUPABASE_URL a SUPABASE_SERVICE_ROLE_KEY dodáva Supabase automaticky.
//
// Database Webhook (Dashboard → Database → Webhooks):
//   tabuľka public.missions, event UPDATE, metóda POST,
//   URL: https://<ref>.functions.supabase.co/send-claim-push
//   hlavička: Authorization: Bearer <anon-key>
//   (funkcia sama ignoruje updaty, ktoré nie sú do 'pending')

// deno-lint-ignore-file no-explicit-any
import { createClient } from 'npm:@supabase/supabase-js@2.45.0'
import webpush from 'npm:web-push@3.6.7'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''

/** Serverový kľúč — rovnaké poradie ako _shared/db.ts: legacy JWT
 *  service_role má prednosť (supabase-js ho posiela aj ako
 *  Authorization Bearer a nový sb_secret_ formát tam PostgREST
 *  odmieta), SUPABASE_SECRET_KEYS je fallback. */
function resolveServiceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (legacy.startsWith('eyJ')) return legacy
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS') ?? ''
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      const values: unknown[] = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? Object.values(parsed)
          : [parsed]
      for (const v of values) {
        if (typeof v === 'string' && v.startsWith('sb_secret_')) return v
      }
      for (const v of values) {
        if (typeof v === 'string' && v) return v
      }
    } catch (e) {
      console.error('SUPABASE_SECRET_KEYS sa nedá parsovať:', e)
      if (raw.startsWith('sb_secret_')) return raw
    }
  }
  return legacy
}

const SERVICE_ROLE_KEY = resolveServiceKey()
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:blizko@blizko.win'

const TITLE = '?BLIZKO! — Nachytal ťa?'
const BODY = 'Niekto tvrdí, že sa mu podarilo nachytať ťa.'

const MAX_BODY_BYTES = 64 * 1024
const DEDUPE_MS = 120_000
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Dedupe v pamäti izolátu: missionId -> čas posledného odoslania.
// Webhook vie prísť viackrát (retry, ďalší UPDATE v pending stave)
// a bez dedupe by cieľ dostal push opakovane; zároveň to bráni
// zneužitiu funkcie ako push spamu cez falošné webhooky.
const lastSentAt = new Map<string, number>()

function dedupeSeen(missionId: string, now: number): boolean {
  const prev = lastSentAt.get(missionId)
  return prev !== undefined && now - prev < DEDUPE_MS
}

function dedupeMark(missionId: string, now: number): void {
  lastSentAt.set(missionId, now)
  if (lastSentAt.size > 5000) {
    for (const [id, at] of lastSentAt) {
      if (now - at >= DEDUPE_MS) lastSentAt.delete(id)
    }
    for (const id of lastSentAt.keys()) {
      if (lastSentAt.size <= 4000) break
      if (id !== missionId) lastSentAt.delete(id)
    }
  }
}

/** Jednotná odpoveď bez dôvodov — z odpovede sa nesmie dať zistiť,
 *  či misia existuje, je pending alebo má cieľ push odber. */
function reply(ok: boolean, status = 200): Response {
  return Response.json({ ok }, { status })
}

async function readJsonCapped(
  req: Request,
): Promise<{ ok: true; value: any } | { ok: false; tooLarge: boolean }> {
  const declared = Number(req.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return { ok: false, tooLarge: true }
  }
  if (!req.body) return { ok: false, tooLarge: false }
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {})
      return { ok: false, tooLarge: true }
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) }
  } catch {
    return { ok: false, tooLarge: false }
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'GET') {
    return Response.json({ ok: true, function: 'send-claim-push' })
  }
  if (req.method !== 'POST') return reply(false, 405)

  const body = await readJsonCapped(req)
  if (!body.ok) return reply(false, body.tooLarge ? 413 : 400)
  const payload = body.value

  // Validácia tvaru webhooku: len UPDATE na missions, record s UUID
  // id/game/target a statusom pending; ak je old_record, musí ísť
  // o prechod DO pending (nie ďalší update už pending misie).
  const record = payload?.record
  const oldRecord = payload?.old_record
  if (
    !payload || typeof payload !== 'object' ||
    (payload.type !== undefined && payload.type !== 'UPDATE') ||
    (payload.table !== undefined && payload.table !== 'missions') ||
    !record || typeof record !== 'object' ||
    record.status !== 'pending' ||
    !UUID_RE.test(String(record.id ?? '')) ||
    !UUID_RE.test(String(record.game_id ?? '')) ||
    !UUID_RE.test(String(record.target_id ?? '')) ||
    (oldRecord && typeof oldRecord === 'object' && oldRecord.status === 'pending')
  ) {
    return reply(true)
  }
  const missionId = String(record.id)
  const gameId = String(record.game_id)
  const targetId = String(record.target_id)

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.error('send-claim-push: chýba konfigurácia (URL/kľúč/VAPID)')
    return reply(false, 500)
  }
  if (dedupeSeen(missionId, Date.now())) return reply(true)

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Spätné overenie v DB: payloadu sa neverí, misia musí naozaj
  // existovať, byť pending a sedieť id/game/target. Inak ticho
  // nič (jednotná odpoveď ako pri úspechu).
  const { data: mission, error: missionError } = await supabase
    .from('missions')
    .select('id, game_id, target_id, status')
    .eq('id', missionId)
    .maybeSingle()
  if (missionError) {
    console.error('send-claim-push: overenie misie zlyhalo:', missionError.code ?? 'db')
    return reply(false, 502)
  }
  if (
    !mission || mission.status !== 'pending' ||
    mission.game_id !== gameId || mission.target_id !== targetId
  ) {
    return reply(true)
  }

  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('game_id', gameId)
    .eq('player_id', targetId)
    .order('created_at', { ascending: false })
    .limit(1)
  if (error) {
    console.error('send-claim-push: čítanie odberu zlyhalo:', error.code ?? 'db')
    return reply(false, 502)
  }
  if (!subs || subs.length === 0) return reply(true)
  const sub = subs[0]
  if (
    typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://') ||
    sub.endpoint.length > 2048 ||
    typeof sub.p256dh !== 'string' || sub.p256dh.length > 512 ||
    typeof sub.auth !== 'string' || sub.auth.length > 512
  ) {
    return reply(true)
  }

  // Dedupe check-and-mark bez await medzi nimi: súbežný duplicitný
  // webhook v tom istom izoláte druhý push nepošle.
  const now = Date.now()
  if (dedupeSeen(missionId, now)) return reply(true)
  dedupeMark(missionId, now)

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify({ title: TITLE, body: BODY, url: '/' }),
    )
    return reply(true)
  } catch (e: any) {
    const status = e?.statusCode as number | undefined
    if (status === 404 || status === 410) {
      // Odber expiroval (prehliadač ho zrušil) — vymaž ho, nech sa nehromadí.
      await supabase.from('push_subscriptions').delete().eq('id', sub.id)
      return reply(true)
    }
    console.error('send-claim-push: odoslanie zlyhalo:', status ?? 'send')
    return reply(false, 502)
  }
})
