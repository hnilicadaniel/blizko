// Supabase Edge Function: send-claim-push
// ---------------------------------------------------------------
// Odosielateľ push upozornení na nárok („ako hovor").
// Volá sa cez Database Webhook pri UPDATE na tabuľke missions.
// Keď misia prejde do statusu 'pending' (lovec nahlásil splnenie),
// pošle cieľovému hráčovi Web Push upozornenie.
//
// NIKDY neloguj obsah subscription (endpoint, p256dh, auth) ani text misie —
// push aj tak nesie len všeobecný text „Niekto tvrdí…", bez mena lovca.
//
// Potrebné secrety (Supabase Dashboard → Edge Functions → send-claim-push):
//   VAPID_PUBLIC_KEY  — verejný kľúč VAPID páru (rovnaký ako v src/lib/push.ts)
//   VAPID_PRIVATE_KEY — súkromný kľúč VAPID páru (NIKDY do repozitára!)
//   VAPID_SUBJECT     — napr. mailto:blizko@blizko.win
// SUPABASE_URL a SUPABASE_SERVICE_ROLE_KEY dodáva Supabase automaticky.
//
// Database Webhook (Dashboard → Database → Webhooks):
//   tabuľka public.missions, event UPDATE, metóda POST,
//   URL: https://<ref>.functions.supabase.co/send-claim-push
//   hlavička: Authorization: Bearer <anon-key>
//   (funkcia sama ignoruje updaty, ktoré nie sú do 'pending')

// deno-lint-ignore-file no-explicit-any
import { createClient } from 'npm:@supabase/supabase-js@2.45.0'
import webpush from 'npm:web-push@3.6.7'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:blizko@blizko.win'

const TITLE = '?BLIZKO! — Nachytal ťa?'
const BODY = 'Niekto tvrdí, že sa mu podarilo nachytať ťa.'

Deno.serve(async (req: Request) => {
  if (req.method === 'GET') {
    return Response.json({ ok: true, function: 'send-claim-push' })
  }
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  let payload: any
  try {
    payload = await req.json()
  } catch {
    return Response.json({ sent: false, reason: 'bad-json' }, { status: 400 })
  }

  const record = payload?.record
  if (!record || record.status !== 'pending') {
    return Response.json({ sent: false, reason: 'not-pending' })
  }
  const gameId = record.game_id as string | undefined
  const targetId = record.target_id as string | undefined
  if (!gameId || !targetId) {
    return Response.json({ sent: false, reason: 'bad-record' }, { status: 400 })
  }
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return Response.json({ sent: false, reason: 'misconfigured' }, { status: 500 })
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)
  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('game_id', gameId)
    .eq('player_id', targetId)
    .order('created_at', { ascending: false })
    .limit(1)
  if (error || !subs || subs.length === 0) {
    return Response.json({ sent: false, reason: 'no-subscription' })
  }
  const sub = subs[0]

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify({ title: TITLE, body: BODY, url: '/' }),
    )
    return Response.json({ sent: true })
  } catch (e: any) {
    const status = e?.statusCode as number | undefined
    if (status === 404 || status === 410) {
      // Odber expiroval (prehliadač ho zrušil) — vymaž ho, nech sa nehromadí.
      await supabase.from('push_subscriptions').delete().eq('id', sub.id)
      return Response.json({ sent: false, reason: 'expired' })
    }
    return Response.json({ sent: false, reason: 'send-error' }, { status: 502 })
  }
})
