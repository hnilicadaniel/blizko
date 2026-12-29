// Vstupný bod herného servera pre Cloudflare Pages Functions.
// Pri builde (scripts/build-cloudflare-function.mjs) sa zbalí do
// functions/api/game-api.js, takže beží na https://blizko.win/api/game-api.
// Rovnaký handler ako Supabase Edge Function (game-api/index.ts),
// len prostredie (D1 binding DB + secrets) príde z kontextu požiadavky.
// deno-lint-ignore-file no-explicit-any
import { handleGameApiRequest } from '../supabase/functions/game-api/index.ts'

export async function onRequest(context: {
  request: Request
  env: Record<string, unknown>
  waitUntil?: (p: Promise<unknown>) => void
}): Promise<Response> {
  ;(globalThis as any).__BLIZKO_ENV__ = context.env
  return handleGameApiRequest(context.request)
}
