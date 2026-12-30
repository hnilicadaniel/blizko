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
// v6 (26. 12. 2026, audit): rovnaká ochrana typu aj pre .b64.txt
// (HTML SPA fallback sa nesmie uložiť ani vrátiť ako base64 text),
// ikony/manifest sa obnovujú na pozadí namiesto večného cache-first
// a push URL sa validuje na vlastný origin.
// v10 (30. 12. 2026): vyčisti škrupinu z obdobia migračnej údržby —
// stará kešovaná vstupná stránka mohla držať bundle s natvrdo
// zapnutou údržbou a ukazovať ju aj po jej vypnutí.
const SHELL_CACHE = 'blizko-shell-v10'
const SHELL_URLS = [
  '/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/favicon-32.png',
]

// Typ odpovede musí sedieť s tým, čo súbor tvrdí, že je. Inak ide
// takmer isto o HTML SPA fallback za chýbajúci súbor (alebo o chybu
// servera) a taká odpoveď sa nesmie kešovať ani odovzdať appke ako
// JS/CSS/base64 — otrávila by keš až do ďalšej verzie workera.
function expectedTypeFor(pathname) {
  if (pathname.endsWith('.b64.txt')) return /^(?:text\/plain|application\/octet-stream)\b/
  if (pathname.endsWith('.js')) return /(?:java|ecma)script/
  if (pathname.endsWith('.css')) return /text\/css/
  if (pathname.endsWith('.webmanifest')) return /(?:manifest\+json|application\/json)/
  if (/\.(?:png|jpg|jpeg|svg)$/.test(pathname)) return /^image\//
  return null
}
function isUsableResponse(pathname, response) {
  if (!response || !response.ok) return false
  const expected = expectedTypeFor(pathname)
  if (!expected) return true
  return expected.test(response.headers.get('content-type') || '')
}

// Push payload nie je dôveryhodný vstup: URL z neho smie viesť len
// na vlastný origin (inak by upozornenie vedelo otvoriť cudziu
// phishing stránku). Cudzia/neplatná URL padá na domovskú stránku.
function safeSameOriginUrl(value) {
  try {
    const url = new URL(typeof value === 'string' && value ? value : '/', self.location.origin)
    if (url.origin !== self.location.origin) return new URL('/', self.location.origin)
    return url
  } catch {
    return new URL('/', self.location.origin)
  }
}
function safeText(value, fallback, maxLength) {
  const text = typeof value === 'string' ? value.trim() : ''
  return (text || fallback).slice(0, maxLength)
}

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
      // Jednotlivo, nie addAll: jeden chýbajúci súbor (napr. ikona po
      // rýchlom nasadení) nesmie zhodiť uloženie celej škrupiny.
      .then((cache) => Promise.allSettled(SHELL_URLS.map((u) => cache.add(u))))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        // Maž len vlastné staré keše, nie cudzie keše na tom istom origine.
        Promise.all(
          keys
            .filter((k) => k.startsWith('blizko-') && k !== SHELL_CACHE)
            .map((k) => caches.delete(k)),
        ),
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
  // Bez ignoreSearch: ?v=2 v adrese je zámerné obídenie starej verzie
  // a musí dostať vlastný záznam, nie starý súbor z keše.
  if (url.pathname.endsWith('.b64.txt')) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        let cached = await cache.match(request)
        if (cached && !isUsableResponse(url.pathname, cached)) {
          // Otrávený záznam (HTML namiesto base64 textu) — zahoď ho.
          await cache.delete(request).catch(() => undefined)
          cached = undefined
        }
        const network = fetch(request)
          .then((response) => {
            if (isUsableResponse(url.pathname, response)) {
              cache.put(request, response.clone()).catch(() => undefined)
              return response
            }
            // HTML fallback/chyba sa appke ako base64 neodovzdáva —
            // radšej poctivá 503, ktorú appka ošetrí ako chybu načítania.
            return (
              cached ||
              new Response('Súbor sa ešte nenačítal.', {
                status: 503,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
              })
            )
          })
          .catch(
            () =>
              cached ||
              new Response('Bez spojenia.', {
                status: 503,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
              }),
          )
        // Obnova na pozadí musí prežiť vrátenie keše — inak ju
        // prehliadač po odpovedi môže ukončiť pred dokončením.
        if (cached) event.waitUntil(network.catch(() => undefined))
        return cached || network
      }),
    )
    return
  }

  // Statické súbory appky. Len /assets/ majú hash v názve, takže len
  // tie smú byť cache-first navždy; ikony a manifest (bez hashu) idú
  // stale-while-revalidate, inak by sa ich nová verzia nikdy neprejavila.
  const isHashedAsset = url.pathname.startsWith('/assets/')
  const isShellAsset =
    isHashedAsset ||
    SHELL_URLS.includes(url.pathname) ||
    /\.(?:js|css|png|jpg|jpeg|svg|webmanifest|woff2?)$/.test(url.pathname)
  // Vlastný script workera sa nekešuje — aktualizácie rieši prehliadač.
  if (!isShellAsset || url.pathname === '/sw.js') return
  const isUsable = (response) => isUsableResponse(url.pathname, response)
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      let cached = await cache.match(request)
      if (cached && !isUsable(cached)) {
        // Otrávený záznam (HTML namiesto JS/CSS/obrázka) — zahoď ho.
        await cache.delete(request).catch(() => undefined)
        cached = undefined
      }
      if (cached && isHashedAsset) return cached
      const network = (async () => {
        let response = await fetch(request).catch(() => null)
        if (!isUsable(response)) {
          // Asset z nového nasadenia sa ešte nemusí šíriť; skús raz znova
          // s obídením HTTP keše. HTML SPA fallback nikdy nekešuj ako asset.
          response = await fetch(request, { cache: 'reload' }).catch(() => response)
        }
        if (isUsable(response)) {
          cache.put(request, response.clone()).catch(() => undefined)
          return response
        }
        return (
          cached ||
          new Response('Asset sa ešte nenačítal.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        )
      })()
      // Nehashované súbory: z keše hneď, obnova beží na pozadí
      // (waitUntil, inak ju prehliadač môže po odpovedi ukončiť).
      if (cached) event.waitUntil(network.catch(() => undefined))
      return cached || network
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
  if (!data || typeof data !== 'object') data = {}
  const isOznam = data.kind === 'oznam'
  const title = safeText(data.title, isOznam ? '?BLIZKO!' : '?BLIZKO! — Nachytal ťa?', 120)
  const body = safeText(data.body, isOznam ? '' : 'Niekto tvrdí, že sa mu podarilo nachytať ťa.', 300)
  const options = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200, 100, 400],
    tag: isOznam ? 'blizko-oznam' : CLAIM_TAG,
    requireInteraction: !isOznam,
    renotify: true,
    // Oznam od Daniela nemá tlačidlá nároku — len otvorí appku.
    actions: isOznam ? [] : [
      { action: 'confirm', title: '✅ Nachytal ma' },
      { action: 'deny', title: '❌ Nie' },
    ],
    data: { url: safeSameOriginUrl(data.url).href },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Brožúra bod 15: tlačidlá v upozornení odpovedia rovno po otvorení appky.
  const action = event.action === 'confirm' || event.action === 'deny' ? event.action : null
  // URL znova validuj (staré upozornenie mohlo vzniknúť pred validáciou)
  // a parameter pridaj cez URL API, nie lepením reťazca za prípadný #hash.
  const target = safeSameOriginUrl(event.notification.data && event.notification.data.url)
  if (action) target.searchParams.set('claimAction', action)
  const url = target.href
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
