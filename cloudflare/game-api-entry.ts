// Vstupný bod herného servera pre Cloudflare Pages Functions.
// Pri builde (scripts/build-cloudflare-function.mjs) sa zbalí do
// jediného catch-all functions/api/[[path]].js, ktorý chytá celé
// /api/* — preto guard nižšie pustí do handlera len presnú cestu
// /api/game-api a podcesty /api/game-api/* (napr. sprava/...),
// ostatné vráti 404 JSON. Špecifickejší functions/api/health.ts
// má v Pages routingu prednosť pred catch-all, takže /api/health
// sem vôbec nedorazí.
// Rovnaký handler ako Supabase Edge Function (game-api/index.ts),
// len prostredie (D1 binding DB + secrets) príde z kontextu požiadavky.
// deno-lint-ignore-file no-explicit-any
import { handleGameApiRequest } from '../supabase/functions/game-api/index.ts'

export async function onRequest(context: {
  request: Request
  env: Record<string, unknown>
  waitUntil?: (p: Promise<unknown>) => void
}): Promise<Response> {
  // Catch-all functions/api/[[path]].js chytá celé /api/*; herný
  // server patrí len na /api/game-api a /api/game-api/*.
  const { pathname } = new URL(context.request.url)
  if (pathname !== '/api/game-api' && !pathname.startsWith('/api/game-api/')) {
    return Response.json({ error: 'Nenájdené.' }, { status: 404 })
  }
  ;(globalThis as any).__BLIZKO_ENV__ = context.env
  return handleGameApiRequest(context.request)
}
