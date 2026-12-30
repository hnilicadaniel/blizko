// Push notifikácia pri splnení misie (claim) – priame odoslanie bez
// medzikroku cez samostatnú Edge Function, aby fungovalo aj na
// Cloudflare (Pages Functions), kde npm:web-push nie je dostupný.
// Implementácia Web Push (RFC 8291, aes128gcm) + VAPID (RFC 8292)
// cez WebCrypto, bez externých závislostí.
// deno-lint-ignore-file no-explicit-any
import { supabase } from './db.ts'
import { envGet } from './env.ts'

function b64urlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function bytesToB64url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm as BufferSource, 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: salt as BufferSource, info: info as BufferSource },
    key,
    length * 8,
  )
  return new Uint8Array(bits)
}

async function encryptPayload(subscription: any, payload: string): Promise<Uint8Array> {
  const receiverPublic = b64urlToBytes(subscription.p256dh)
  const authSecret = b64urlToBytes(subscription.auth)
  const senderKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const senderPublic = new Uint8Array(await crypto.subtle.exportKey('raw', senderKeys.publicKey))
  const receiverKey = await crypto.subtle.importKey(
    'raw',
    receiverPublic as BufferSource,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: receiverKey }, senderKeys.privateKey, 256),
  )
  const keyInfo = concatBytes(new TextEncoder().encode('WebPush: info\0'), receiverPublic, senderPublic)
  const ikm = await hkdf(authSecret, sharedSecret, keyInfo, 32)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const cek = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: nonce\0'), 12)
  const aesKey = await crypto.subtle.importKey('raw', cek as BufferSource, 'AES-GCM', false, ['encrypt'])
  const plaintext = concatBytes(new TextEncoder().encode(payload), new Uint8Array([2]))
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce as BufferSource }, aesKey, plaintext as BufferSource),
  )
  const header = new Uint8Array(16 + 4 + 1 + senderPublic.length)
  header.set(salt, 0)
  new DataView(header.buffer).setUint32(16, 4096)
  header[20] = senderPublic.length
  header.set(senderPublic, 21)
  return concatBytes(header, ciphertext)
}

async function vapidAuthorization(endpoint: string): Promise<string> {
  const publicKey = envGet('VAPID_PUBLIC_KEY')
  const privateKey = envGet('VAPID_PRIVATE_KEY')
  const subject = envGet('VAPID_SUBJECT') || 'mailto:admin@blizko.win'
  const publicBytes = b64urlToBytes(publicKey)
  const signingKey = await crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: bytesToB64url(publicBytes.slice(1, 33)),
      y: bytesToB64url(publicBytes.slice(33, 65)),
      d: privateKey,
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
  const audience = new URL(endpoint).origin
  const header = bytesToB64url(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = bytesToB64url(
    new TextEncoder().encode(
      JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60, sub: subject }),
    ),
  )
  const unsigned = `${header}.${claims}`
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signingKey, new TextEncoder().encode(unsigned)),
  )
  return `vapid t=${unsigned}.${bytesToB64url(signature)}, k=${publicKey}`
}

export async function sendClaimPushDirect(mission: any): Promise<void> {
  if (!envGet('VAPID_PUBLIC_KEY') || !envGet('VAPID_PRIVATE_KEY')) {
    console.log('claim push: chýbajú VAPID kľúče, preskakujem')
    return
  }
  const { data: subscriptions, error } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('player_id', mission.target_id)
  if (error) throw error
  if (!subscriptions?.length) {
    console.log('claim push: žiadny odber pre hráča', mission.target_id)
    return
  }
  const payload = JSON.stringify({
    title: 'BLÍZKO',
    body: 'Niekto splnil misiu na tebe! 👀',
    url: '/?tab=feed',
  })
  for (const subscription of subscriptions) {
    try {
      const body = await encryptPayload(subscription, payload)
      const response = await fetch(subscription.endpoint, {
        method: 'POST',
        headers: {
          Authorization: await vapidAuthorization(subscription.endpoint),
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '3600',
          Urgency: 'high',
        },
        body: body as BufferSource,
      })
      if (response.status === 404 || response.status === 410) {
        await supabase.from('push_subscriptions').delete().eq('id', subscription.id)
        console.log('claim push: odstránený neplatný odber', subscription.id)
      } else if (!response.ok) {
        console.error('claim push: push služba vrátila', response.status, await response.text())
      }
    } catch (pushError) {
      console.error('claim push: odoslanie zlyhalo', pushError)
    }
  }
}
