import { supabase } from './supabase'

/**
 * Web Push (upozornenia na nárok „ako hovor").
 *
 * VEREJNÝ kľúč VAPID páru. Súkromný kľúč z toho istého páru je uložený LEN
 * ako secret VAPID_PRIVATE_KEY Edge Function send-claim-push v Supabase —
 * nikdy nepatrí do repozitára, migrácie ani správ. Ak sa pár niekedy vymení,
 * treba vymeniť aj túto konštantu, aj secret funkcie (musia byť z jedného páru).
 */
export const VAPID_PUBLIC_KEY =
  'BPyA1cbKs3v6T8_i6UFsjkyeI-Q2ewGzpI5ZXnKaod4I7u_avY9v55e0IrDguBsBWb8MwhD1uIWDSBMF64kl56w'

export type PushState = 'unsupported' | 'default' | 'denied' | 'subscribed' | 'error'

/** V ktorom kroku prihlásenie na odber padlo — pre presnú hlášku v karte. */
export type PushFailStep = 'no-service-worker' | 'subscribe-failed' | 'save-failed'

export type PushSubscribeResult = { state: PushState; failStep: PushFailStep | null }

/** Push funguje len v zabezpečenom kontexte s podporou Service Workera a PushManageru. */
export function isPushSupported(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.isSecureContext &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    )
  } catch {
    return false
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i)
  return outputArray
}

function arrayBufferToBase64url(buffer: ArrayBuffer | null): string {
  if (!buffer) return ''
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  try {
    if (!('serviceWorker' in navigator)) return null
    const existing = await navigator.serviceWorker.getRegistration()
    if (existing) return existing
    // ready čaká na aktívny worker — keby registrácia zlyhala, visel by
    // navždy, preto timeout 5 s a potom null (push sa proste nezapne).
    const ready = navigator.serviceWorker.ready
    const timeout = new Promise<null>((resolve) =>
      window.setTimeout(() => resolve(null), 5000),
    )
    return await Promise.race([ready, timeout])
  } catch {
    return null
  }
}

async function saveSubscriptionRow(
  gameId: string,
  playerId: string,
  sub: PushSubscription,
): Promise<boolean> {
  const p256dh = arrayBufferToBase64url(sub.getKey('p256dh'))
  const auth = arrayBufferToBase64url(sub.getKey('auth'))
  if (!p256dh || !auth) return false
  const { error } = await supabase.from('push_subscriptions').upsert(
    { game_id: gameId, player_id: playerId, endpoint: sub.endpoint, p256dh, auth },
    { onConflict: 'game_id,player_id' },
  )
  return !error
}

/** ID zariadenia — rovnaké náhodné ID ako počítadlo návštevníkov. */
function getDeviceId(): string {
  const KEY = 'blizko.visitor.v1'
  try {
    let id = localStorage.getItem(KEY)
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
      localStorage.setItem(KEY, id)
    }
    return id
  } catch {
    return 'unknown-device'
  }
}

/**
 * Uloží odber zariadenia nezávisle od hry (migrácia 0017) — prežije aj
 * zmazanie hier, aby broadcast vedel zariadenie osloviť. Best-effort.
 */
async function saveDeviceSubscription(sub: PushSubscription): Promise<boolean> {
  try {
    const p256dh = arrayBufferToBase64url(sub.getKey('p256dh'))
    const auth = arrayBufferToBase64url(sub.getKey('auth'))
    if (!p256dh || !auth) return false
    const row = {
      device_id: getDeviceId(),
      endpoint: sub.endpoint,
      p256dh,
      auth,
      updated_at: new Date().toISOString(),
    }
    const { error } = await supabase
      .from('device_push_subscriptions')
      .upsert(row, { onConflict: 'device_id' })
    if (!error) return true
    // Rovnaký endpoint už môže existovať pod iným device_id (legacy prenos
    // z migrácie) — vtedy záznam len aktualizuj podľa endpointu.
    const { error: error2 } = await supabase
      .from('device_push_subscriptions')
      .update(row)
      .eq('endpoint', sub.endpoint)
    return !error2
  } catch {
    return false
  }
}

/** Aktuálny stav odberu pre tento prehliadač (bez zápisu do DB). */
export async function getPushState(): Promise<PushState> {
  if (!isPushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  try {
    const reg = await getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    return sub ? 'subscribed' : 'default'
  } catch {
    return 'error'
  }
}

/**
 * Prihlási prehliadač na odber push upozornení. Ak sú zadané gameId aj
 * playerId, záznam sa hneď uloží aj do DB; bez nich (zapnutie z obrazovky
 * Viac mimo hry) vznikne len odber v prehliadači a záznam do DB doplní
 * ensurePushRow pri vstupe do hry.
 * Systémový prompt sa ukáže len po ťuknutí na tlačidlo (nikdy automaticky)
 * — výnimka je tiché obnovenie, keď je povolenie už udelené (vtedy sa
 * prompt vôbec neukazuje). Vráti aj krok, v ktorom to prípadne padlo.
 */
export async function subscribePush(
  gameId?: string,
  playerId?: string,
): Promise<PushSubscribeResult> {
  if (!isPushSupported()) return { state: 'unsupported', failStep: null }
  if (Notification.permission === 'denied') return { state: 'denied', failStep: null }
  if (Notification.permission === 'default') {
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') return { state: 'denied', failStep: null }
  }
  let reg: ServiceWorkerRegistration | null
  try {
    reg = await getRegistration()
  } catch {
    return { state: 'error', failStep: 'subscribe-failed' }
  }
  if (!reg) return { state: 'error', failStep: 'no-service-worker' }
  let sub: PushSubscription | null
  try {
    sub = await reg.pushManager.getSubscription()
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        // TS 5.5: Uint8Array<ArrayBufferLike> nie je priamo BufferSource.
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      })
    }
  } catch {
    return { state: 'error', failStep: 'subscribe-failed' }
  }
  // Odber zariadenia ulož vždy — aj mimo hry, nech prežije zmazanie hier.
  await saveDeviceSubscription(sub)
  if (!gameId || !playerId) return { state: 'subscribed', failStep: null }
  const ok = await saveSubscriptionRow(gameId, playerId, sub)
  return ok
    ? { state: 'subscribed', failStep: null }
    : { state: 'error', failStep: 'save-failed' }
}

/**
 * Ak má prehliadač platný odber, (znova) uloží jeho záznam pre danú hru
 * a hráča — napr. po obnovení stránky, keď záznam v DB chýba.
 * Best-effort, nikdy nehádže.
 */
export async function ensurePushRow(gameId: string, playerId: string): Promise<void> {
  try {
    const reg = await getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (!sub) return
    await saveDeviceSubscription(sub)
    await saveSubscriptionRow(gameId, playerId, sub)
  } catch {
    /* ignore */
  }
}

/**
 * Odhlási z odberu a vymaže záznam (best-effort — nikdy nehádže).
 * Záznam v DB sa aj tak sám vymaže s hrou/hráčom (on delete cascade).
 * POZOR: nevolá sa pri odchode z hry — odber v telefóne má prežiť
 * odchod a preniesť sa do ďalšej hry. Len na výslovné vypnutie upozornení.
 */
export async function unsubscribePush(gameId: string, playerId: string): Promise<void> {
  try {
    const reg = await getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (sub) await sub.unsubscribe()
  } catch {
    /* ignore */
  }
  try {
    await supabase
      .from('push_subscriptions')
      .delete()
      .eq('game_id', gameId)
      .eq('player_id', playerId)
    // Výslovné vypnutie upozornení maže aj odber zariadenia.
    await supabase
      .from('device_push_subscriptions')
      .delete()
      .eq('device_id', getDeviceId())
  } catch {
    /* ignore */
  }
}
