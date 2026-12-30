// PIN brána detektívnej hry Prípad večera (Daniel, 20. 12. 2026).
// Hodnota PIN-u je len v Supabase secrecte PRIPAD_PIN — nie je v kóde,
// v klientovi ani v repozitári. Prázdny ani nesprávny PIN neprejde.
// Po overení PIN-u server vydá HMAC token (platnosť 12 h); prípady sa
// klientovi vydávajú len s platným tokenom (akcie v pripad.ts), PIN
// samotný sa ďalej neposiela ani neukladá.
//
// Podpisový kľúč tokenu je ODDELENÝ od PIN-u (26. 12. 2026): predtým
// bol kľúčom samotný PIN, takže kto získal jeden token, vedel offline
// prebrať všetky 4–8-miestne PIN-y a nájsť ten správny. Teraz PIN
// slúži len na overenie vstupu a token podpisuje serverový secret
// (vzor signingSecret v schody-daily.ts).

import { envGet } from './env.ts'
function pripadPin(): string {
  const pin = envGet('PRIPAD_PIN').trim()
  if (!/^\d{4,8}$/.test(pin)) {
    throw new Error('PIN pre Prípad večera nie je nastavený na serveri.')
  }
  return pin
}

/**
 * Podpisový kľúč: prednostne vlastný secret PRIPAD_SIGNING_SECRET,
 * inak serverový (service) kľúč Supabase. Nikdy PIN a nikdy sa
 * neposiela klientovi. Bez kľúča sa token nevydá ani neoverí
 * (fail closed).
 */
function signingSecret(): string {
  const own = envGet('PRIPAD_SIGNING_SECRET').trim()
  if (own) return own
  // Cloudflare (presun 30. 12. 2026): všeobecné serverové podpisové
  // secrety — bez nich sign() padal a správny PIN hlásil, že PIN
  // „nie je nastavený na serveri“ (rovnaká oprava ako schody-daily).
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

async function sign(expiresAt: number): Promise<string> {
  const secret = signingSecret()
  if (!secret) {
    throw new Error('PIN pre Prípad večera nie je nastavený na serveri.')
  }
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
    new TextEncoder().encode(`blizko-pripad:${expiresAt}`),
  )
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

export async function pripadVerifyPin(pin: string): Promise<{ ok: true; token: string }> {
  const clean = String(pin ?? '').trim()
  if (!/^\d{4,8}$/.test(clean) || !samePin(clean, pripadPin())) {
    throw new Error('Nesprávny PIN.')
  }
  const expiresAt = Date.now() + TOKEN_TTL_MS
  return { ok: true, token: `${expiresAt}.${await sign(expiresAt)}` }
}

/** Overí token z pripadVerifyPin; neplatný/expirovaný hodí chybu. */
export async function assertPripadToken(token: unknown): Promise<void> {
  // PIN musí byť nastavený, aj keď sa podpisuje iným secretom —
  // bez PIN-u brána neexistuje a staré tokeny nesmú prejsť.
  pripadPin()
  if (typeof token !== 'string') {
    throw new Error('Prístup k Prípadu večera vypršal — zadaj PIN znova.')
  }
  const [expRaw, sig] = token.split('.')
  const expiresAt = Number(expRaw)
  if (!sig || !Number.isFinite(expiresAt) || expiresAt < Date.now() ||
    !samePin(sig, await sign(expiresAt))) {
    throw new Error('Prístup k Prípadu večera vypršal — zadaj PIN znova.')
  }
}
