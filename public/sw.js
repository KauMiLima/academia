// Service worker: guarda o app no celular para abrir mesmo sem internet.
const CACHE = 'academia-v2'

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

// ---------- Alarme com a tela bloqueada ----------
// O servidor (pasta worker/) manda um push quando o descanso acaba; aqui mostramos a notificação.
self.addEventListener('push', (evento) => {
  let dados = {}
  try {
    dados = evento.data ? evento.data.json() : {}
  } catch {
    // mensagem sem formato: usa o texto padrão
  }
  evento.waitUntil(
    self.registration.showNotification(dados.titulo || 'Descanso acabou!', {
      body: dados.corpo || 'Bora pra próxima série',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'descanso', // uma notificação substitui a anterior
      renotify: true, // mas toca de novo
      requireInteraction: true,
      vibrate: [400, 200, 400, 200, 400],
    }),
  )
})

// Tocar na notificação abre (ou traz para frente) o app
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      if (janelas.length > 0) return janelas[0].focus()
      return self.clients.openWindow('/')
    }),
  )
})
