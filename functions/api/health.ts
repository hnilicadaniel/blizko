// Kontrola Cloudflare Pages Functions (presun servera 29. 12. 2026).
// GET /api/health — overí, že Functions bežia a či sú nastavené
// bindingy/secrets (len názvy a prítomnosť, nikdy hodnoty).
interface Env {
  DB?: unknown
  SPRAVA_BUCKET?: unknown
  MAINTENANCE_PIN?: string
  SUBOJ_DEFAULT_PIN?: string
  PRIPAD_PIN?: string
  VAPID_PUBLIC_KEY?: string
  VAPID_PRIVATE_KEY?: string
  MEDIA_BASE_URL?: string
}

export async function onRequestGet(context: { env: Env }): Promise<Response> {
  const env = context.env
  return Response.json({
    ok: true,
    runtime: 'cloudflare-pages-functions',
    bindings: {
      DB: Boolean(env.DB),
      SPRAVA_BUCKET: Boolean(env.SPRAVA_BUCKET),
    },
    secretsPresent: {
      MAINTENANCE_PIN: Boolean(env.MAINTENANCE_PIN),
      SUBOJ_DEFAULT_PIN: Boolean(env.SUBOJ_DEFAULT_PIN),
      PRIPAD_PIN: Boolean(env.PRIPAD_PIN),
      VAPID_PUBLIC_KEY: Boolean(env.VAPID_PUBLIC_KEY),
      VAPID_PRIVATE_KEY: Boolean(env.VAPID_PRIVATE_KEY),
      MEDIA_BASE_URL: Boolean(env.MEDIA_BASE_URL),
    },
  })
}
