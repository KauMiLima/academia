// Service worker: guarda o app no celular para abrir mesmo sem internet.
const CACHE = 'academia-v1'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

// Tenta a internet primeiro; se falhar, usa a cópia guardada
self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') return
  evento.respondWith(
    fetch(evento.request)
      .then((resposta) => {
        const copia = resposta.clone()
        caches.open(CACHE).then((cache) => cache.put(evento.request, copia))
        return resposta
      })
      .catch(() => caches.match(evento.request).then((r) => r || caches.match('/'))),
  )
})
