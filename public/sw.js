// ?BLIZKO! — service worker: push upozornenia na nárok („ako hovor").
//
// Keď lovec nahlási splnenie, cieľ dostane push upozornenie, aj keď má
// zamknutú obrazovku alebo je práve v inej aplikácii: obrazovka sa rozsvieti,
// telefón zavibruje a ukáže dve tlačidlá („Nachytal ma" / „Nie").
//
// Service worker NEMÁ prístup k session hráča (token je v localStorage,
// kam worker nevidí), preto zo seba nikdy nič nezapisuje do databázy —
// len zobrazí upozornenie a otvorí (alebo preberie) appku. Odpoveď na nárok
// hráč potvrdí až v appke na karte „Nachytal ťa?".

const CLAIM_TAG = 'blizko-claim'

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
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus()
          return
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url)
      return undefined
    }),
  )
})
