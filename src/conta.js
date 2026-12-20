// Login com o Google e sincronização dos dados com a nuvem (servidor na pasta worker/).
//
// Como a sincronização decide o que fazer:
// - "sujo" = este celular mudou algo desde a última sincronização.
// - "ultima" = a versão da nuvem que este celular conhece.
// Só este celular mudou  -> envia pra nuvem.
// Só a nuvem mudou        -> traz da nuvem.
// Os dois mudaram         -> junta (sem apagar treinos) e envia.
import { GOOGLE_CLIENT_ID, URL_SERVIDOR } from './config'

const CHAVE_SESSAO = 'academia:sessao'
const CHAVE_SYNC = 'academia:sync'

// O que vai pra nuvem
export const CHAVES_NUVEM = [
  'academia:historico',
  'academia:meus-exercicios',
  'academia:treinos-salvos',
  'academia:ajustes',
  'academia:anilhas',
]

export const googleConfigurado = () => GOOGLE_CLIENT_ID.length > 0

const ler = (chave, padrao) => {
  try {
    return JSON.parse(localStorage.getItem(chave)) ?? padrao
  } catch {
    return padrao
  }
}
const gravar = (chave, valor) => localStorage.setItem(chave, JSON.stringify(valor))

export const lerSessao = () => ler(CHAVE_SESSAO, null)
const lerSync = () => ler(CHAVE_SYNC, { ultima: 0, sujo: false, quando: null })
const gravarSync = (mudanca) => gravar(CHAVE_SYNC, { ...lerSync(), ...mudanca })

// ---------- Avisos para a tela ----------
let estado = { situacao: 'parado', quando: lerSync().quando, mensagem: '' }
export const estadoSync = () => estado

function avisar(mudanca) {
  estado = { ...estado, ...mudanca }
  window.dispatchEvent(new CustomEvent('academia:sync-estado', { detail: estado }))
}

// ---------- Conversa com o servidor ----------
async function api(metodo, rota, corpo) {
  const sessao = lerSessao()
  const resposta = await fetch(`${URL_SERVIDOR}${rota}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(sessao ? { Authorization: `Bearer ${sessao.token}` } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) {
    const erro = new Error(dados.erro || `Erro ${resposta.status}`)
    erro.status = resposta.status
    throw erro
  }
  return dados
}

// ---------- Dados locais ----------
function coletar() {
  const dados = {}
  for (const chave of CHAVES_NUVEM) {
    const valor = ler(chave, undefined)
    if (valor !== undefined) dados[chave] = valor
  }
  return dados
}

function aplicar(dados) {
  for (const chave of CHAVES_NUVEM) {
    if (dados[chave] === undefined) localStorage.removeItem(chave)
    else gravar(chave, dados[chave])
  }
  window.dispatchEvent(new Event('academia:dados-atualizados'))
}

// Junta duas listas sem repetir (pela chave de cada item)
function unir(a = [], b = [], chave) {
  const vistos = new Set(a.map((item) => item[chave]))
  return [...a, ...b.filter((item) => !vistos.has(item[chave]))]
}

function juntar(local, nuvem) {
  return {
    'academia:historico': unir(local['academia:historico'], nuvem['academia:historico'], 'data').sort(
      (x, y) => y.data - x.data,
    ),
    'academia:meus-exercicios': unir(local['academia:meus-exercicios'], nuvem['academia:meus-exercicios'], 'id'),
    'academia:treinos-salvos': unir(local['academia:treinos-salvos'], nuvem['academia:treinos-salvos'], 'id'),
    'academia:ajustes': { ...(nuvem['academia:ajustes'] ?? {}), ...(local['academia:ajustes'] ?? {}) },
    'academia:anilhas': local['academia:anilhas'] ?? nuvem['academia:anilhas'],
  }
}

const temDadosLocais = () => Object.keys(coletar()).length > 0

// ---------- Sincronizar ----------
let rodando = null
let deNovo = false

async function enviar() {
  const { atualizadoEm } = await api('PUT', '/dados', { dados: coletar() })
  gravarSync({ ultima: atualizadoEm, sujo: false, quando: Date.now() })
}

async function sincronizarAgora() {
  const { dados: nuvem, atualizadoEm } = await api('GET', '/dados')
  const { sujo, ultima } = lerSync()

  if (!nuvem) return enviar() // nuvem vazia: primeira vez
  if (sujo && atualizadoEm > ultima) {
    aplicar(juntar(coletar(), nuvem)) // os dois mudaram: junta
    return enviar()
  }
  if (sujo) return enviar()
  if (atualizadoEm > ultima) {
    aplicar(nuvem)
    gravarSync({ ultima: atualizadoEm, quando: Date.now() })
  } else {
    gravarSync({ quando: Date.now() })
  }
}

export async function sincronizar() {
  if (!lerSessao()) return
  if (!navigator.onLine) return avisar({ situacao: 'offline', mensagem: 'Sem internet: sincroniza quando voltar.' })
  if (rodando) {
    deNovo = true // já está sincronizando: roda mais uma vez no fim
    return rodando
  }
  avisar({ situacao: 'sincronizando', mensagem: '' })
  rodando = sincronizarAgora()
    .then(() => avisar({ situacao: 'ok', quando: Date.now(), mensagem: '' }))
    .catch((erro) => {
      if (erro.status === 401) {
        localStorage.removeItem(CHAVE_SESSAO)
        avisar({ situacao: 'erro', mensagem: 'Sua sessão venceu. Entre de novo com o Google.' })
      } else {
        avisar({ situacao: 'erro', mensagem: 'Não deu para sincronizar agora. Tenta de novo daqui a pouco.' })
      }
    })
    .finally(() => {
      rodando = null
      if (deNovo) {
        deNovo = false
        sincronizar()
      }
    })
  return rodando
}

// ---------- Entrar e sair ----------
export async function entrarComGoogle(credencial) {
  const { token, usuario } = await api('POST', '/login', { credencial })
  gravar(CHAVE_SESSAO, { token, usuario })
  // Primeira vez neste celular: se já tem treinos aqui, eles serão juntados com os da nuvem
  gravarSync({ ultima: 0, sujo: temDadosLocais(), quando: null })
  await sincronizar()
}

export function sair() {
  localStorage.removeItem(CHAVE_SESSAO)
  localStorage.removeItem(CHAVE_SYNC)
  avisar({ situacao: 'parado', quando: null, mensagem: '' })
}

// ---------- Sincronização automática ----------
let espera = null

export function iniciarSincronizacao() {
  // Alguma coisa mudou nos dados: marca e sincroniza 3 segundos depois (junta várias mudanças)
  window.addEventListener('academia:mudou', (e) => {
    if (!CHAVES_NUVEM.includes(e.detail) || !lerSessao()) return
    gravarSync({ sujo: true })
    clearTimeout(espera)
    espera = setTimeout(sincronizar, 3000)
  })
  window.addEventListener('online', sincronizar)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sincronizar()
  })
  sincronizar()
}
