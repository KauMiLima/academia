// Servidor da academia (Cloudflare Worker): alarme do descanso e login com sincronização.
// O app avisa "o descanso acaba às X"; na hora X o servidor manda uma notificação push
// pro celular, que toca mesmo com a tela bloqueada.
//
// Rotas:
//   POST /agendar   { id, quando, inscricao, titulo, corpo }
//   POST /cancelar  { id }
//   POST /login     { credencial }             -> { token, usuario }   (login com o Google)
//   GET  /dados     (Authorization: Bearer)    -> { dados, atualizadoEm }
//   PUT  /dados     { dados }                  -> { atualizadoEm }
// Cada celular (id) tem seu próprio "Durable Object" de alarme; cada pessoa, um de "Conta".

import { enviarPush } from './webpush.js'
import { Conta, conferirTokenGoogle, criarSessao, lerSessao } from './conta.js'

export { Conta }

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

const responder = (dados, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

export default {
  async fetch(requisicao, env) {
    if (requisicao.method === 'OPTIONS') return new Response(null, { headers: CORS })
    const { pathname } = new URL(requisicao.url)
    if (pathname === '/login' && requisicao.method === 'POST') return rotaLogin(requisicao, env)
    if (pathname === '/dados' && ['GET', 'PUT'].includes(requisicao.method)) return rotaDados(requisicao, env)
    if (requisicao.method !== 'POST' || !['/agendar', '/cancelar'].includes(pathname)) {
      return responder({ erro: 'rota não encontrada' }, 404)
    }

    let dados
    try {
      dados = await requisicao.json()
    } catch {
      return responder({ erro: 'JSON inválido' }, 400)
    }
    if (typeof dados.id !== 'string' || dados.id.length < 8 || dados.id.length > 64) {
      return responder({ erro: 'id inválido' }, 400)
    }

    const alarme = env.ALARMES.get(env.ALARMES.idFromName(dados.id))
    return alarme.fetch(new Request(`https://alarme${pathname}`, { method: 'POST', body: JSON.stringify(dados) }))
  },
}

// ---------- Login ----------
async function rotaLogin(requisicao, env) {
  try {
    const { credencial } = await requisicao.json()
    const usuario = await conferirTokenGoogle(credencial, env.GOOGLE_CLIENT_ID)
    const conta = env.CONTAS.get(env.CONTAS.idFromName(usuario.id))
    await conta.fetch(new Request('https://conta/perfil', { method: 'POST', body: JSON.stringify(usuario) }))
    return responder({ token: await criarSessao(usuario, env.SESSAO_SEGREDO), usuario })
  } catch (erro) {
    return responder({ erro: `Login recusado: ${erro.message}` }, 401)
  }
}

// ---------- Dados na nuvem (só com login) ----------
async function rotaDados(requisicao, env) {
  const usuario = await lerSessao(requisicao.headers.get('Authorization'), env.SESSAO_SEGREDO)
  if (!usuario) return responder({ erro: 'faça login de novo' }, 401)
  const conta = env.CONTAS.get(env.CONTAS.idFromName(usuario))
  const resposta = await conta.fetch(
    new Request('https://conta/dados', {
      method: requisicao.method,
      body: requisicao.method === 'PUT' ? await requisicao.text() : undefined,
    }),
  )
  return new Response(resposta.body, { status: resposta.status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}

export class Alarme {
  constructor(ctx, env) {
    this.ctx = ctx
    this.env = env
  }

  async fetch(requisicao) {
    const { pathname } = new URL(requisicao.url)
    const dados = await requisicao.json()

    if (pathname === '/cancelar') {
      await this.ctx.storage.deleteAlarm()
      await this.ctx.storage.delete('aviso')
      return responder({ ok: true })
    }

    // /agendar: confere os dados e marca o alarme
    const { quando, inscricao } = dados
    const agora = Date.now()
    if (typeof quando !== 'number' || quando < agora - 5000 || quando > agora + 60 * 60 * 1000) {
      return responder({ erro: 'horário inválido (até 1 hora pra frente)' }, 400)
    }
    if (!inscricao?.endpoint?.startsWith('https://') || !inscricao.keys?.p256dh || !inscricao.keys?.auth) {
      return responder({ erro: 'inscrição de push inválida' }, 400)
    }

    await this.ctx.storage.put('aviso', {
      inscricao,
      titulo: String(dados.titulo ?? 'Descanso acabou!').slice(0, 80),
      corpo: String(dados.corpo ?? 'Bora pra próxima série').slice(0, 160),
    })
    await this.ctx.storage.setAlarm(Math.max(quando, agora))
    return responder({ ok: true })
  }

  // O Cloudflare chama isto na hora marcada
  async alarm() {
    const aviso = await this.ctx.storage.get('aviso')
    if (!aviso) return
    await this.ctx.storage.delete('aviso')
    const status = await enviarPush(aviso.inscricao, JSON.stringify({ titulo: aviso.titulo, corpo: aviso.corpo }), this.env)
    if (status >= 400) console.log('push recusado', status)
  }
}
