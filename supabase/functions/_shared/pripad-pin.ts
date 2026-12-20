// PIN brána detektívnej hry Prípad večera (Daniel, 20. 12. 2026).
// Hodnota PIN-u je len v Supabase secrecte PRIPAD_PIN — nie je v kóde,
// v klientovi ani v repozitári. Prázdny ani nesprávny PIN neprejde.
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

export async function pripadVerifyPin(pin: string): Promise<{ ok: true }> {
  const clean = String(pin ?? '').trim()
  if (!/^\d{4,8}$/.test(clean) || !samePin(clean, pripadPin())) {
    throw new Error('Nesprávny PIN.')
  }
  return { ok: true }
}
