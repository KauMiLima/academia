// Login com a conta do Google e os dados de cada pessoa na nuvem.
//
// 1) O app manda o "crachá" que o Google deu (ID token, um JWT assinado pelo Google).
// 2) Aqui conferimos a assinatura com as chaves públicas do Google e se o crachá é para o nosso app.
// 3) Devolvemos um token NOSSO (assinado com SESSAO_SEGREDO), usado nas próximas chamadas.
// 4) Os dados de cada pessoa ficam num Durable Object "Conta" só dela.

import { deBase64Url, paraBase64Url } from './webpush.js'

const enc = new TextEncoder()
const dec = new TextDecoder()
const DIAS_SESSAO = 90
export const LIMITE_DADOS = 1_800_000 // ~1,8 MB por pessoa

const lerJson = (parte) => JSON.parse(dec.decode(deBase64Url(parte)))

// ---------- Conferir o ID token do Google ----------
let chavesGoogle = null // { expira, chaves: { kid: CryptoKey } }

async function chavePublicaGoogle(kid) {
  if (!chavesGoogle || chavesGoogle.expira < Date.now() || !chavesGoogle.chaves[kid]) {
    const resposta = await fetch('https://www.googleapis.com/oauth2/v3/certs')
    const { keys } = await resposta.json()
    const chaves = {}
    for (const jwk of keys) {
      chaves[jwk.kid] = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify'],
      )
    }
    chavesGoogle = { expira: Date.now() + 60 * 60 * 1000, chaves }
  }
  return chavesGoogle.chaves[kid]
}

export async function conferirTokenGoogle(credencial, clientId) {
  const partes = String(credencial).split('.')
  if (partes.length !== 3) throw new Error('token malformado')
  const [cabecalho, corpo, assinatura] = partes
  const { kid, alg } = lerJson(cabecalho)
  if (alg !== 'RS256') throw new Error('algoritmo inesperado')

  const chave = await chavePublicaGoogle(kid)
  if (!chave) throw new Error('chave do Google desconhecida')
  const valido = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    chave,
    deBase64Url(assinatura),
    enc.encode(`${cabecalho}.${corpo}`),
  )
  if (!valido) throw new Error('assinatura inválida')

  const dados = lerJson(corpo)
  const agora = Math.floor(Date.now() / 1000)
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(dados.iss)) throw new Error('emissor inválido')
  if (dados.aud !== clientId) throw new Error('token de outro app')
  if (!(dados.exp > agora)) throw new Error('token vencido')
  if (!dados.sub) throw new Error('token sem usuário')
  return { id: dados.sub, email: dados.email ?? '', nome: dados.name ?? '', foto: dados.picture ?? '' }
}

// ---------- Nosso token de sessão (JWT HS256) ----------
async function chaveSessao(segredo) {
  return crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
}

export async function criarSessao(usuario, segredo) {
  const cabecalho = paraBase64Url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })))
  const exp = Math.floor(Date.now() / 1000) + DIAS_SESSAO * 24 * 3600
  const corpo = paraBase64Url(enc.encode(JSON.stringify({ sub: usuario.id, exp })))
  const assinatura = await crypto.subtle.sign('HMAC', await chaveSessao(segredo), enc.encode(`${cabecalho}.${corpo}`))
  return `${cabecalho}.${corpo}.${paraBase64Url(assinatura)}`
}

// Devolve o id do usuário ou null se o token não vale
export async function lerSessao(cabecalhoAuth, segredo) {
  const token = String(cabecalhoAuth ?? '').replace(/^Bearer\s+/i, '')
  const partes = token.split('.')
  if (partes.length !== 3) return null
  const [cabecalho, corpo, assinatura] = partes
  try {
    const valido = await crypto.subtle.verify(
      'HMAC',
      await chaveSessao(segredo),
      deBase64Url(assinatura),
      enc.encode(`${cabecalho}.${corpo}`),
    )
    if (!valido) return null
    const { sub, exp } = lerJson(corpo)
    return exp > Math.floor(Date.now() / 1000) ? sub : null
  } catch {
    return null
  }
}

// ---------- Os dados de uma pessoa (Durable Object) ----------
export class Conta {
  constructor(ctx) {
    this.ctx = ctx
  }

  async fetch(requisicao) {
    const { pathname } = new URL(requisicao.url)
    const json = (dados, status = 200) =>
      new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json' } })

    if (pathname === '/perfil') {
      await this.ctx.storage.put('perfil', await requisicao.json())
      return json({ ok: true })
    }

    if (requisicao.method === 'GET') {
      const salvo = (await this.ctx.storage.get('dados')) ?? null
      return json({ dados: salvo ? JSON.parse(salvo.json) : null, atualizadoEm: salvo?.atualizadoEm ?? 0 })
    }

    // PUT: guarda tudo de uma vez e marca a hora
    const texto = await requisicao.text()
    if (texto.length > LIMITE_DADOS) return json({ erro: 'dados grandes demais' }, 413)
    const { dados } = JSON.parse(texto)
    if (!dados || typeof dados !== 'object') return json({ erro: 'dados inválidos' }, 400)
    const atualizadoEm = Date.now()
    await this.ctx.storage.put('dados', { json: JSON.stringify(dados), atualizadoEm })
    return json({ ok: true, atualizadoEm })
  }
}
