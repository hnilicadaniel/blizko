// PIN brána údržby celej stránky ?BLIZKO! (Daniel, 26. 12. 2026).
// Hodnota PIN-u je len v Supabase secrecte MAINTENANCE_PIN — nie je
// v kóde, v klientovi ani v repozitári. Kým je secret nastavený,
// server odmietne všetky herné akcie bez platného tokenu z tejto brány.
// Koniec údržby: zmazať secret MAINTENANCE_PIN a v klientovi nastaviť
// MAINTENANCE = false (src/main.tsx), potom nasadiť oboje.
function maintenancePin(): string | null {
  const pin = typeof Deno !== 'undefined' ? (Deno.env.get('MAINTENANCE_PIN') ?? '').trim() : ''
  return /^\d{4,8}$/.test(pin) ? pin : null
}

export function maintenanceActive(): boolean {
  return maintenancePin() !== null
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
  return { ok: true, token: `${expiresAt}.${await sign(expected, expiresAt)}` }
}

export async function maintenanceTokenValid(token: unknown): Promise<boolean> {
  const expected = maintenancePin()
  if (!expected) return true
  if (typeof token !== 'string') return false
  const [expRaw, sig] = token.split('.')
  const expiresAt = Number(expRaw)
  if (!sig || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  return samePin(sig, await sign(expected, expiresAt))
}
