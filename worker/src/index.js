// Servidor do alarme da academia (Cloudflare Worker).
// O app avisa "o descanso acaba às X"; na hora X o servidor manda uma notificação push
// pro celular, que toca mesmo com a tela bloqueada.
//
// Rotas:
//   POST /agendar   { id, quando, inscricao, titulo, corpo }
//   POST /cancelar  { id }
// Cada celular (id) tem seu próprio "Durable Object", que guarda um alarme agendado.

import { enviarPush } from './webpush.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const responder = (dados, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

export default {
  async fetch(requisicao, env) {
    if (requisicao.method === 'OPTIONS') return new Response(null, { headers: CORS })
    const { pathname } = new URL(requisicao.url)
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
