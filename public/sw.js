// ?BLIZKO! — service worker: push upozornenia na nárok („ako hovor")
// + minimálna offline škrupina (B10, dávka 3).
//
// Push: keď lovec nahlási splnenie, cieľ dostane push upozornenie, aj keď
// má zamknutú obrazovku alebo je práve v inej aplikácii. Service worker
// NEMÁ prístup k session hráča (token je v localStorage, kam worker
// nevidí), preto zo seba nikdy nič nezapisuje do databázy — len zobrazí
// upozornenie a otvorí (alebo preberie) appku.
//
// Offline škrupina: pri inštalácii sa uloží vstupná stránka a ikony,
// statické súbory appky (/assets/…) sa ukladajú pri prvom načítaní.
// Reload bez siete tak ukáže appku (resp. slovenskú offline hlášku)
// namiesto anglickej chybovej stránky prehliadača. Dáta hry (Supabase)
// sa nikdy nekešujú — bez spojenia hra ukáže chybu spojenia v appke.

const CLAIM_TAG = 'blizko-claim'
// v2 (16. 12. 2026): stará keš držala predchádzajúcu verziu appky,
// ktorá po nasadení ťahala už zmazaný chunk a padala na chybovú obrazovku.
// v3 (dávka 4, 18. 12. 2026): maskoti/intrá (.b64.txt) sa kešujú
// s tichou obnovou na pozadí — návrat do appky je okamžitý aj offline.
// v4 (25. 12. 2026): po rýchlych nasadeniach mohla keš obsahovať HTML
// (SPA fallback) uložené namiesto chýbajúceho JS assetu; appka potom
// vôbec nenaštartovala. Nová verzia keše staré záznamy zmaže a HTML
// sa už ako JS/CSS asset nikdy neuloží.
const SHELL_CACHE = 'blizko-shell-v5'
const SHELL_URLS = [
  '/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/favicon-32.png',
]

const OFFLINE_HTML = `<!doctype html>
<html lang="sk">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>?BLIZKO! — bez spojenia</title>
  </head>
  <body style="margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;color:#fff;font-family:system-ui,sans-serif;background:linear-gradient(165deg,#3b1178 0%,#1d0740 100%)">
    <p style="font-size:40px;font-weight:900;margin:0"><span style="color:#facc15">?</span>BLIZKO<span style="color:#ec4899">!</span></p>
    <p style="font-size:19px;margin:0">📡 Práve nemáš spojenie.</p>
    <p style="margin:0;opacity:.85;max-width:340px">Hra potrebuje internet — skontroluj wifi alebo dáta a skús to znova. Rozohraná hra na teba počká, vrátiš sa kódom a rovnakým menom.</p>
    <button onclick="location.reload()" style="padding:14px 22px;border:0;border-radius:12px;background:#facc15;color:#422006;font-weight:800;font-size:16px;cursor:pointer;min-height:44px">Skúsiť znova</button>
  </body>
</html>`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Cudzie originy (Supabase API/Realtime, fonty…) idú vždy na sieť.
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // Stránka: najprv sieť (čerstvá verzia), bez siete uložená škrupina,
    // inak slovenská offline hláška.
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          const type = response.headers.get('content-type') || ''
          if (response.ok && type.includes('text/html')) {
            const copy = response.clone()
            caches
              .open(SHELL_CACHE)
              .then((cache) => cache.put('/', copy))
              .catch(() => undefined)
          }
          return response
        })
        .catch(async () => {
          const cached = await caches.match('/', { ignoreSearch: true })
          if (cached) return cached
          return new Response(OFFLINE_HTML, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        }),
    )
    return
  }

  // Maskoti, intrá a avatary (.b64.txt): stale-while-revalidate —
  // z keše hneď, čerstvá verzia sa dotiahne na pozadí pre nabudúce.
  if (url.pathname.endsWith('.b64.txt')) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(request, { ignoreSearch: true })
        const network = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone()).catch(() => undefined)
            return response
          })
          .catch(() => cached)
        return cached || network
      }),
    )
    return
  }

  // Statické súbory appky: cache-first (názvy /assets/ majú hash),
  // chýbajúce sa stiahnu a uložia pre offline.
  const isShellAsset =
    url.pathname.startsWith('/assets/') ||
    SHELL_URLS.includes(url.pathname) ||
    /\.(?:js|css|png|jpg|jpeg|svg|webmanifest|woff2?)$/.test(url.pathname)
  if (!isShellAsset) return
  const expectedType = url.pathname.endsWith('.js')
    ? /(?:java|ecma)script/
    : url.pathname.endsWith('.css')
      ? /text\/css/
      : null
  const isUsable = (response) => {
    if (!response || !response.ok) return false
    if (!expectedType) return true
    return expectedType.test(response.headers.get('content-type') || '')
  }
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(async (cached) => {
      if (isUsable(cached)) return cached
      if (cached) {
        // Otrávený záznam (HTML namiesto JS/CSS) — zahoď ho.
        const cache = await caches.open(SHELL_CACHE).catch(() => null)
        if (cache) await cache.delete(request, { ignoreSearch: true }).catch(() => undefined)
      }
      let response = await fetch(request)
      if (!isUsable(response)) {
        // Asset z nového nasadenia sa ešte nemusí šíriť; skús raz znova
        // s obídením HTTP keše. HTML SPA fallback nikdy nekešuj ako asset.
        response = await fetch(request, { cache: 'reload' }).catch(() => response)
      }
      if (isUsable(response)) {
        const copy = response.clone()
        caches
          .open(SHELL_CACHE)
          .then((cache) => cache.put(request, copy))
          .catch(() => undefined)
        return response
      }
      return new Response('Asset sa ešte nenačítal.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }),
  )
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = {}
  }
  const title = data.title || '?BLIZKO! — Nachytal ťa?'
  const body = data.body || 'Niekto tvrdí, že sa mu podarilo nachytať ťa.'
  const options = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200, 100, 400],
    tag: CLAIM_TAG,
    requireInteraction: true,
    renotify: true,
    actions: [
      { action: 'confirm', title: '✅ Nachytal ma' },
      { action: 'deny', title: '❌ Nie' },
    ],
    data: { url: (data && data.url) || '/' },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Brožúra bod 15: tlačidlá v upozornení odpovedia rovno po otvorení appky.
  const action = event.action === 'confirm' || event.action === 'deny' ? event.action : null
  const base = (event.notification.data && event.notification.data.url) || '/'
  const url = action ? base + (base.includes('?') ? '&' : '?') + 'claimAction=' + action : base
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if (action && 'navigate' in client) return client.navigate(url).then((c) => c && c.focus())
          client.focus()
          return
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url)
      return undefined
    }),
  )
})
