// Alarme com a tela bloqueada, usando notificação push.
// Com a tela bloqueada o celular congela o app; então avisamos o servidor (pasta worker/)
// a hora em que o descanso acaba, e ele manda a notificação nessa hora.
import { URL_ALARME, VAPID_PUBLICA } from './config'

const CHAVE_INSCRICAO = 'academia:push'
const CHAVE_APARELHO = 'academia:aparelho'
const ATRASO = 1500 // ms: se o app estiver aberto, ele cancela o push antes e toca sozinho

// Este celular tem suporte? (no iPhone: só com o app adicionado à tela inicial)
export function suportaPush() {
  return import.meta.env.PROD && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

function lerInscricao() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_INSCRICAO))
  } catch {
    return null
  }
}

export function pushAtivo() {
  return suportaPush() && Notification.permission === 'granted' && !!lerInscricao()
}

// Um id aleatório por celular (para o servidor saber de quem é o alarme)
function idDoAparelho() {
  let id = localStorage.getItem(CHAVE_APARELHO)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(CHAVE_APARELHO, id)
  }
  return id
}

function chaveEmBytes(base64url) {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((base64url.length + 3) % 4)
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

// Pede permissão e inscreve o celular. Precisa ser chamado num toque do usuário.
export async function ativarPush() {
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') throw new Error('Permissão de notificação negada.')
  const registro = await navigator.serviceWorker.ready
  const inscricao =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(VAPID_PUBLICA) }))
  localStorage.setItem(CHAVE_INSCRICAO, JSON.stringify(inscricao))
}

function enviar(rota, dados) {
  return fetch(`${URL_ALARME}${rota}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: idDoAparelho(), ...dados }),
    keepalive: true, // continua mesmo se a tela bloquear logo em seguida
  }).catch(() => {}) // sem internet: o alarme normal (com o app aberto) continua funcionando
}

export function agendarAlarme(fimEm) {
  if (!pushAtivo()) return
  enviar('/agendar', {
    quando: fimEm + ATRASO,
    inscricao: lerInscricao(),
    titulo: 'Descanso acabou!',
    corpo: 'Bora pra próxima série',
  })
}

export function cancelarAlarme() {
  if (!pushAtivo()) return
  enviar('/cancelar', {})
}
