// Offline support. On install it stores everything the app needs (~1 MB):
// the page, its script and styles, icons and all avatars.
// The page is fetched fresh when online so updates arrive; offline, the stored copy is used.
const CACHE = 'facemask'

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // Page: try the network first so a new version is picked up.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put('./', copy))
          return response
        })
        .catch(() => caches.match('./')),
    )
    return
  }

  // Everything else: stored copy first, refreshed in the background.
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request)
      const fresh = fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request, response.clone())
          return response
        })
        .catch(() => cached)
      return cached || fresh
    }),
  )
})

async function precache() {
  const cache = await caches.open(CACHE)
  const page = await fetch('./', { cache: 'no-cache' })
  const html = await page.clone().text()
  await cache.put('./', page)

  // Built script and style files have changing names, so read them from the page.
  const assets = [...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)].map((m) => './' + m[1])

  const avatarList = await fetch('./avatars/avatars.json', { cache: 'no-cache' })
  const characters = await avatarList.clone().json()
  await cache.put('./avatars/avatars.json', avatarList)
  const avatars = characters.flatMap((c) => c.expressions.map((e) => './' + e.src))

  const files = [
    ...assets,
    ...avatars,
    './manifest.webmanifest',
    './icons/icon.svg',
    './icons/icon-180.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
  ]
  await cache.addAll(files)

  // Drop script/style files left over from older versions.
  const keep = new Set(files.map((f) => new URL(f, self.location.href).href))
  for (const request of await cache.keys()) {
    if (request.url.includes('/assets/') && !keep.has(request.url)) await cache.delete(request)
  }
}
