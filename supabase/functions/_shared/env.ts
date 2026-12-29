// Jednotné čítanie serverových premenných pre Supabase (Deno) aj
// Cloudflare Workers/Pages Functions (presun 29. 12. 2026).
// Na Cloudflare vstupný bod (cloudflare/game-api-entry.ts,
// zbalený do functions/api/game-api/[[path]].js) nastaví
// globalThis.__BLIZKO_ENV__ = env z kontextu požiadavky; na Supabase
// sa číta Deno.env ako doteraz. Hodnoty secretov nikdy nie sú v kóde.
// deno-lint-ignore-file no-explicit-any

export function envGet(key: string): string {
  const g = globalThis as any
  const injected = g.__BLIZKO_ENV__
  if (injected && typeof injected[key] === 'string') return injected[key]
  if (typeof g.Deno !== 'undefined' && g.Deno?.env?.get) {
    return g.Deno.env.get(key) ?? ''
  }
  return g.process?.env?.[key] ?? ''
}

/** Cloudflare binding (napr. D1 databáza DB, R2 bucket), ak existuje. */
export function envBinding<T = any>(key: string): T | undefined {
  const g = globalThis as any
  const injected = g.__BLIZKO_ENV__
  return injected ? (injected[key] as T | undefined) : undefined
}
