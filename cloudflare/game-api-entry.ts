// Vstupný bod herného servera pre Cloudflare Pages Functions.
// Pri builde (scripts/build-cloudflare-function.mjs) sa zbalí do
// catch-all functions/api/game-api/[[path]].js (podcesty
// /api/game-api/*, napr. sprava/...); presnú cestu /api/game-api
// obslúži functions/api/game-api/index.js re-exportom odtiaľ.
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
