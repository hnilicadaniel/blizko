// Serverové admin akcie pre Windows program Správa ?BLIZKO! (28. 12. 2026).
// Daniel jedným klikom: zapnúť/vypnúť údržbu, zapnúť/vypnúť hru,
// poslať push oznam. Všetko chránené PIN-om údržby (secret
// MAINTENANCE_PIN — hodnota nie je v kóde ani v programe).
// Nastavenia žijú v samostatnom zázname BLIZKO-ADMIN (vzor záloh),
// takže netreba migráciu. Daniel 28. 12. 2026 o 14:09 nariadil
// údržbu ukončiť a stránku otvoriť; Bingo a Bleskové slová majú
// zostať vypnuté. Staršie nastavenia sa preto jednorazovo prečítajú
// ako otvorené s týmito dvoma hrami vypnutými. Novšie explicitné
// zmeny z programu (s novším updatedAt) platia normálne.
// deno-lint-ignore-file no-explicit-any
import webpush from 'npm:web-push@3.6.7'
import { envGet } from './env.ts'
import { supabase } from './db.ts'

export const ADMIN_GAME_KEYS = [
  'blizko', 'hadaj', 'chameleon', 'cmaranica', 'hadajkto', 'schody',
  'asociacie', 'neprezrad', 'kviz', 'pesnicka', 'obrazok', 'ktoznas',
  'blesk', 'pripad', 'bingo', 'faraon', 'sarady', 'clovece', 'suboj',
] as const

const ADMIN_CODE = 'BLIZKO-ADMIN'
const DEFAULT_DISABLED = ['blesk', 'bingo', 'sarady', 'clovece']
/** Jednorazové znovuotvorenie stránky na Danielov pokyn. */
const REOPENED_AT_MS = Date.parse('2026-12-28T13:09:00.000Z')

interface AdminSettings {
  blizkoAdmin: true
  version: number
  /** Explicitný stav údržby; secret MAINTENANCE_PIN je už len PIN. */
  maintenance: boolean
  disabledGames: string[]
  updatedAt: string
}

let cache: { at: number; settings: AdminSettings } | null = null
const CACHE_MS = 5_000

export function normalizeAdminSettings(raw: any): AdminSettings {
  const updatedAt = typeof raw?.updatedAt === 'string' ? raw.updatedAt : ''
  const updatedAtMs = Date.parse(updatedAt)
  const beforeReopen = !Number.isFinite(updatedAtMs) || updatedAtMs < REOPENED_AT_MS
  const disabledGames = Array.isArray(raw?.disabledGames)
    ? raw.disabledGames.filter((g: unknown) => typeof g === 'string' && (ADMIN_GAME_KEYS as readonly string[]).includes(g))
    : [...DEFAULT_DISABLED]
  return {
    blizkoAdmin: true,
    version: typeof raw?.version === 'number' ? raw.version : 1,
    // Pred znovuotvorením mohol byť stav null (rozhodoval secret)
    // alebo true; Danielov pokyn oba stavy ukončuje. Po ňom môže
    // Daniel údržbu v programe opäť explicitne zapnúť.
    maintenance: beforeReopen ? false : raw?.maintenance === true,
    disabledGames: beforeReopen
      ? [...new Set([...disabledGames, ...DEFAULT_DISABLED])]
      : disabledGames,
    updatedAt,
  }
}

const normalize = normalizeAdminSettings

async function fetchSettings(force = false): Promise<{ id: string; settings: AdminSettings }> {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) {
    return { id: '', settings: cache.settings }
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, error } = await supabase
      .from('games').select('id, kviz_state').eq('code', ADMIN_CODE).maybeSingle()
    if (!error && data) {
      const settings = normalize(data.kviz_state)
      cache = { at: Date.now(), settings }
      return { id: data.id as string, settings }
    }
    if (error && (error as { code?: string }).code !== 'PGRST116') {
      throw new Error('Admin nastavenia sa nepodarilo načítať.')
    }
    const settings = normalize(null)
    const { data: inserted, error: insertError } = await supabase
      .from('games')
      .insert({
        code: ADMIN_CODE, status: 'finished', mode: 'kviz',
        duration_seconds: null, ends_at: null, round: 1,
        target_score: null, kviz_state: settings, is_test: true,
      })
      .select('id').maybeSingle()
    if (!insertError && inserted) {
      cache = { at: Date.now(), settings }
      return { id: inserted.id as string, settings }
    }
    if ((insertError as { code?: string } | null)?.code !== '23505') {
      throw new Error('Admin nastavenia sa nepodarilo vytvoriť.')
    }
  }
  throw new Error('Admin nastavenia sa nepodarilo načítať.')
}

async function saveSettings(mutator: (s: AdminSettings) => void): Promise<AdminSettings> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { id, settings } = await fetchSettings(true)
    const next: AdminSettings = { ...settings, disabledGames: [...settings.disabledGames] }
    mutator(next)
    next.version = settings.version + 1
    next.updatedAt = new Date().toISOString()
    const { data: updated, error } = await supabase
      .from('games').update({ kviz_state: next }).eq('id', id)
      .eq('kviz_state->>version', String(settings.version))
      .select('id').maybeSingle()
    if (error) throw new Error('Admin nastavenie sa nepodarilo uložiť.')
    if (updated) {
      cache = { at: Date.now(), settings: next }
      return next
    }
  }
  throw new Error('Admin nastavenie sa nepodarilo uložiť, skús znova.')
}


function samePin(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  return diff === 0
}

/** Admin PIN = PIN údržby zo secretu. Nikdy sa neukladá ani neloguje. */
export function assertAdminPin(pin: unknown): void {
  const expected = envGet('MAINTENANCE_PIN').trim()
  if (!/^\d{4,8}$/.test(expected)) throw new Error('Admin PIN nie je nastavený na serveri.')
  const clean = String(pin ?? '').trim()
  if (!/^\d{4,8}$/.test(clean) || !samePin(clean, expected)) {
    throw new Error('Nesprávny PIN.')
  }
}

export async function siteMaintenanceOn(): Promise<boolean> {
  try {
    const { settings } = await fetchSettings()
    return settings.maintenance
  } catch {
    // Pri chybe DB fail-closed: radšej krátko uzavreté než omylom
    // otvorené počas explicitne zapnutej údržby.
    return true
  }
}

/** Verejný stav pre klient: údržba + vypnuté hry. Žiadne tajné dáta. */
export async function getSiteStatus(): Promise<{ maintenance: boolean; disabledGames: string[] }> {
  const { settings } = await fetchSettings()
  return {
    maintenance: settings.maintenance,
    disabledGames: settings.disabledGames,
  }
}

export async function adminGetSettings(pin: string) {
  assertAdminPin(pin)
  const { settings } = await fetchSettings(true)
  return {
    maintenance: settings.maintenance,
    disabledGames: settings.disabledGames,
    games: [...ADMIN_GAME_KEYS],
    updatedAt: settings.updatedAt,
  }
}

export async function adminSetMaintenance(pin: string, on: boolean) {
  assertAdminPin(pin)
  const settings = await saveSettings((s) => { s.maintenance = Boolean(on) })
  return { maintenance: settings.maintenance, disabledGames: settings.disabledGames }
}

export async function adminSetGameEnabled(pin: string, gameKey: string, enabled: boolean) {
  assertAdminPin(pin)
  if (!(ADMIN_GAME_KEYS as readonly string[]).includes(gameKey)) {
    throw new Error('Neznáma hra.')
  }
  const settings = await saveSettings((s) => {
    s.disabledGames = enabled
      ? s.disabledGames.filter((g) => g !== gameKey)
      : [...new Set([...s.disabledGames, gameKey])]
  })
  return { maintenance: settings.maintenance, disabledGames: settings.disabledGames }
}

/** Push oznam všetkým zariadeniam s odberom. Text píše Daniel v programe. */
export async function adminSendPush(pin: string, title: string, body: string) {
  assertAdminPin(pin)
  const cleanTitle = String(title ?? '').trim().slice(0, 80)
  const cleanBody = String(body ?? '').trim().slice(0, 240)
  if (!cleanTitle || !cleanBody) throw new Error('Vyplň nadpis aj text oznamu.')
  const pub = envGet('VAPID_PUBLIC_KEY')
  const priv = envGet('VAPID_PRIVATE_KEY')
  const subject = envGet('VAPID_SUBJECT') || 'mailto:blizko@blizko.win'
  if (!pub || !priv) throw new Error('Push nie je na serveri nastavený (chýbajú VAPID kľúče).')
  webpush.setVapidDetails(subject, pub, priv)
  const { data, error } = await supabase
    .from('device_push_subscriptions')
    .select('device_id, endpoint, p256dh, auth')
    .limit(500)
  if (error) throw new Error('Odbery sa nepodarilo načítať.')
  const subs = (data ?? []) as { device_id: string; endpoint: string; p256dh: string; auth: string }[]
  let sent = 0
  let failed = 0
  const payload = JSON.stringify({ kind: 'oznam', title: cleanTitle, body: cleanBody, url: 'https://blizko.win' })
  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload,
      )
      sent++
    } catch (e: any) {
      failed++
      const status = e?.statusCode
      if (status === 404 || status === 410) {
        await supabase.from('device_push_subscriptions').delete().eq('device_id', sub.device_id)
      }
    }
  }
  return { sent, failed, total: subs.length }
}

/** Dopyty na kvízový večer z blizko.win/subojmozgov (28. 12. 2026).
 *  Formulár ich ukladá cez reportBug do bug_reports s hlavičkou
 *  „DOPYT SÚBOJ MOZGOV“. Windows program Správa ?BLIZKO! si ich
 *  touto akciou (admin PIN) stiahne a zapíše do Kalendára večerov
 *  ako čakajúce objednávky — Daniel ich nemusí prepisovať ručne. */
export interface SubojDopyt {
  id: string
  createdAt: string
  podnik: string
  meno: string
  kontakt: string
  datum: string
  cas: string
  timy: string
  /** Detaily kvízu z rozšíreného formulára (29. 12. 2026): typ akcie,
   *  témy, obtiažnosť, dĺžka, technika a pod. ako jeden text do
   *  poznámky v Kalendári večerov. Staré dopyty ho majú prázdny. */
  detaily: string
  sprava: string
}

export function parseSubojDopyt(row: any): SubojDopyt | null {
  const message = String(row?.message ?? '')
  if (!message.startsWith('DOPYT SÚBOJ MOZGOV')) return null
  const field = (label: string): string => {
    const m = message.match(new RegExp('^' + label + ': (.*)$', 'm'))
    const v = (m?.[1] ?? '').trim()
    return v === '—' ? '' : v
  }
  const spravaMatch = message.match(/^Správa: ([\s\S]*)$/m)
  const sprava = (spravaMatch?.[1] ?? '').trim()
  const datumRaw = field('Termín')
  const casRaw = field('Čas začiatku')
  const detaily = [
    ['typ akcie', field('Typ akcie')],
    ['ľudí v tíme', field('Ľudí v tíme')],
    ['témy', field('Témy')],
    ['obtiažnosť', field('Obtiažnosť')],
    ['dĺžka večera', field('Dĺžka večera')],
    ['ako často', field('Ako často')],
    ['technika v podniku', field('Technika v podniku')],
    ['ceny pre víťazov', field('Ceny pre víťazov')],
    ['otázky na mieru', field('Otázky na mieru')],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v.slice(0, 300)}`)
    .join(' · ')
    .slice(0, 1500)
  return {
    id: String(row?.id ?? ''),
    createdAt: String(row?.created_at ?? ''),
    podnik: field('Podnik').slice(0, 200),
    meno: field('Meno').slice(0, 200) || String(row?.player_name ?? '').slice(0, 200),
    kontakt: field('Kontakt').slice(0, 200) || String(row?.email ?? '').slice(0, 200),
    datum: /^\d{4}-\d{2}-\d{2}$/.test(datumRaw) ? datumRaw : '',
    cas: /^\d{2}:\d{2}$/.test(casRaw) ? casRaw : '',
    timy: field('Počet tímov').slice(0, 20),
    detaily,
    sprava: sprava === '—' ? '' : sprava.slice(0, 1000),
  }
}

// Daniel 29. 12. 2026: dopyty majú ísť bez PIN-u. Starší program
// môže PIN ešte poslať ako argument, server ho zámerne ignoruje.
export async function adminListSubojDopyty() {
  const { data, error } = await supabase
    .from('bug_reports')
    .select('id, created_at, player_name, message, email')
    .ilike('message', 'DOPYT SÚBOJ MOZGOV%')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw new Error('Dopyty sa nepodarilo načítať.')
  const dopyty = (data ?? [])
    .map((row: any) => parseSubojDopyt(row))
    .filter((d: SubojDopyt | null): d is SubojDopyt => !!d && !!d.id && !!d.podnik)
  return { dopyty }
}

/** Stráženie hlásení chýb (31. 12. 2026): po presune na Cloudflare
 *  hlásenia žijú v D1, staré Supabase RPC bug_report_stats ich už
 *  nevidí. Táto akcia vracia len počet skutočných hlásení a čas
 *  posledného — žiadny text, meno ani e-mail. Dopyty Súboja
 *  (hlavička „DOPYT SÚBOJ MOZGOV“) sa nepočítajú, tie si program
 *  sťahuje cez adminListSubojDopyty. Bez PIN-u, ako getSiteStatus;
 *  počet a čas nie sú citlivé a stráženie beží bez prihlásenia. */
export async function bugReportStats() {
  const { data, error, count } = await supabase
    .from('bug_reports')
    .select('created_at', { count: 'exact' })
    .not('message', 'ilike', 'DOPYT SÚBOJ MOZGOV%')
    .order('created_at', { ascending: false })
    .limit(1)
  if (error) throw new Error('Hlásenia sa nepodarilo načítať.')
  return {
    count: count ?? 0,
    latest_at: (data?.[0]?.created_at as string | undefined) ?? null,
  }
}
