/**
 * Lets the app open with no connection. Built into dist/sw.js by vite.config.ts, which fills in SAVED. Runs as it is,
 * so it must be plain enough for Safari 14.0.
 *
 * Online, the page always comes from the site, so updates (update.ts) work as if this weren't here. Offline, she gets
 * the last version that was saved whole: a page and its files are kept together, never mixed.
 */
const { version, page, files } = SAVED

/** Every site at the same address shares one store, so only ever touch our own. */
const OURS = 'paper-islands:offline:'
const NAME = OURS + version
/** Wi-Fi that's connected but going nowhere. */
const PATIENCE = 3000

const home = self.registration.scope
const saved = new Set(files.map((file) => new URL(file, home).href))

const savedPage = () => new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })

self.addEventListener('install', (event) => {
  // If any file can't be had, this version isn't installed, and the one before stays.
  event.waitUntil(
    caches
      .open(NAME)
      .then((cache) => cache.addAll([...saved]))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(OURS) && name !== NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const address = request.url.replace(/[?#].*/, '')
  if (request.method !== 'GET') return
  if (request.mode === 'navigate' && (address === home || address === home + 'index.html')) {
    const late = new Promise((resolve) => setTimeout(() => resolve(savedPage()), PATIENCE))
    const fresh = fetch(request).then(
      (answer) => (answer.ok ? answer : savedPage()),
      () => savedPage(),
    )
    event.respondWith(Promise.race([fresh, late]))
  } else if (saved.has(address)) {
    // Their names change with their contents, so a saved one is never out of date.
    event.respondWith(caches.match(address, { cacheName: NAME, ignoreVary: true }).then((found) => found || fetch(request)))
  }
  // Anything else goes to the site as usual, including the question "is there a new version?".
})
