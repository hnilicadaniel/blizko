// PIN brána údržby celej stránky ?BLIZKO! (Daniel, 26. 12. 2026).
// Hodnota PIN-u je len v Supabase secrecte MAINTENANCE_PIN — nie je
// v kóde, v klientovi ani v repozitári. Kým je secret nastavený,
// server odmietne všetky herné akcie bez platného tokenu z tejto brány.
// Koniec údržby: zmazať secret MAINTENANCE_PIN a v klientovi nastaviť
// MAINTENANCE = false (src/main.tsx), potom nasadiť oboje.
//
// Podpisový kľúč tokenu je ODDELENÝ od PIN-u (26. 12. 2026): predtým
// bol kľúčom samotný PIN, takže kto získal jeden token, vedel offline
// prebrať všetky 4–8-miestne PIN-y a nájsť ten správny. Teraz PIN
// slúži len na overenie vstupu a token podpisuje serverový secret
// (vzor signingSecret v schody-daily.ts).

import { envGet } from './env.ts'
function maintenancePin(): string | null {
  const pin = envGet('MAINTENANCE_PIN').trim()
  return /^\d{4,8}$/.test(pin) ? pin : null
}

export function maintenanceActive(): boolean {
  return maintenancePin() !== null
}

/**
 * Podpisový kľúč: prednostne vlastný secret MAINTENANCE_SIGNING_SECRET,
 * inak serverový (service) kľúč Supabase. Nikdy PIN a nikdy sa
 * neposiela klientovi. Bez kľúča sa token nevydá ani neoverí
 * (fail closed — údržba vtedy nepustí nikoho).
 */
function signingSecret(): string {
  const own = envGet('MAINTENANCE_SIGNING_SECRET').trim()
  if (own) return own
  // Cloudflare (presun 30. 12. 2026): všeobecné serverové podpisové
  // secrety — bez nich sign() vracal null a správny PIN neprešiel
  // (rovnaká oprava ako schody-daily a pripad-pin).
  const service = envGet('SERVICE_SIGNING_SECRET').trim()
  if (service) return service
  const session = envGet('SESSION_SIGNING_SECRET').trim()
  if (session) return session
  const legacy = envGet('SUPABASE_SERVICE_ROLE_KEY').trim()
  if (legacy) return legacy
  const raw = envGet('SUPABASE_SECRET_KEYS').trim()
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      const values: unknown[] = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? Object.values(parsed)
          : [parsed]
      for (const v of values) if (typeof v === 'string' && v) return v
    } catch {
      if (raw.startsWith('sb_secret_')) return raw
    }
  }
  return ''
}

function samePin(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  }
  return diff === 0
}

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000

async function sign(expiresAt: number): Promise<string | null> {
  const secret = signingSecret()
  if (!secret) return null
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`blizko-maintenance:${expiresAt}`),
  )
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

export async function maintenanceVerifyPin(pin: string): Promise<{ ok: true; token: string }> {
  const expected = maintenancePin()
  const clean = String(pin ?? '').trim()
  if (!expected) throw new Error('PIN údržby nie je nastavený na serveri.')
  if (!/^\d{4,8}$/.test(clean) || !samePin(clean, expected)) {
    throw new Error('Nesprávny PIN.')
  }
  const expiresAt = Date.now() + TOKEN_TTL_MS
  const sig = await sign(expiresAt)
  if (!sig) throw new Error('PIN údržby nie je nastavený na serveri.')
  return { ok: true, token: `${expiresAt}.${sig}` }
}

export async function maintenanceTokenValid(token: unknown): Promise<boolean> {
  const expected = maintenancePin()
  if (!expected) return true
  if (typeof token !== 'string') return false
  const [expRaw, sig] = token.split('.')
  const expiresAt = Number(expRaw)
  if (!sig || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  const expectedSig = await sign(expiresAt)
  return expectedSig !== null && samePin(sig, expectedSig)
}
