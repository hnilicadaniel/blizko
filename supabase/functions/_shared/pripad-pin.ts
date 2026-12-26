// PIN brána detektívnej hry Prípad večera (Daniel, 20. 12. 2026).
// Hodnota PIN-u je len v Supabase secrecte PRIPAD_PIN — nie je v kóde,
// v klientovi ani v repozitári. Prázdny ani nesprávny PIN neprejde.
// Po overení PIN-u server vydá HMAC token (kľúč = secret PRIPAD_PIN,
// platnosť 12 h); prípady sa klientovi vydávajú len s platným tokenom
// (akcie v pripad.ts), PIN samotný sa ďalej neposiela ani neukladá.
function pripadPin(): string {
  const pin = typeof Deno !== 'undefined' ? (Deno.env.get('PRIPAD_PIN') ?? '').trim() : ''
  if (!/^\d{4,8}$/.test(pin)) {
    throw new Error('PIN pre Prípad večera nie je nastavený na serveri.')
  }
  return pin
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

async function sign(pin: string, expiresAt: number): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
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
  return { ok: true, token: `${expiresAt}.${await sign(pripadPin(), expiresAt)}` }
}

/** Overí token z pripadVerifyPin; neplatný/expirovaný hodí chybu. */
export async function assertPripadToken(token: unknown): Promise<void> {
  const pin = pripadPin()
  if (typeof token !== 'string') {
    throw new Error('Prístup k Prípadu večera vypršal — zadaj PIN znova.')
  }
  const [expRaw, sig] = token.split('.')
  const expiresAt = Number(expRaw)
  if (!sig || !Number.isFinite(expiresAt) || expiresAt < Date.now() ||
    !samePin(sig, await sign(pin, expiresAt))) {
    throw new Error('Prístup k Prípadu večera vypršal — zadaj PIN znova.')
  }
}
