// Backup: junta todos os dados do app num arquivo .json
// que você guarda onde quiser (Drive, WhatsApp, Arquivos...).
import { lerAjustes, lerHistorico, lerMeusExercicios, lerTreinosSalvos } from './armazenamento'

const CHAVES = {
  historico: 'academia:historico',
  meusExercicios: 'academia:meus-exercicios',
  treinosSalvos: 'academia:treinos-salvos',
  ajustes: 'academia:ajustes',
  ultimoBackup: 'academia:ultimo-backup',
}

function gravar(chave, valor) {
  localStorage.setItem(chave, JSON.stringify(valor))
  window.dispatchEvent(new CustomEvent('academia:mudou', { detail: chave }))
}

export function ultimoBackup() {
  try {
    return Number(localStorage.getItem(CHAVES.ultimoBackup)) || null
  } catch {
    return null
  }
}

// Gera o arquivo e abre o "Compartilhar" do celular (ou baixa, no computador)
export async function salvarBackup() {
  const dados = {
    app: 'academia',
    versao: 1,
    exportadoEm: Date.now(),
    historico: lerHistorico(),
    meusExercicios: lerMeusExercicios(),
    treinosSalvos: lerTreinosSalvos(),
    ajustes: lerAjustes(),
  }
  const dia = new Date().toISOString().slice(0, 10)
  const nome = `academia-backup-${dia}.json`
  const arquivo = new File([JSON.stringify(dados, null, 2)], nome, { type: 'application/json' })

  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: 'Backup Academia' })
    } catch (erro) {
      if (erro.name === 'AbortError') return false // você fechou o compartilhar
      throw erro
    }
  } else {
    // Sem "compartilhar": baixa o arquivo
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = nome
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  gravar(CHAVES.ultimoBackup, Date.now())
  return true
}

// Junta uma lista nova com a atual sem repetir (pela "chave" de cada item)
function juntar(atual, novos, chave) {
  const existentes = new Set(atual.map((item) => item[chave]))
  return [...atual, ...novos.filter((item) => !existentes.has(item[chave]))]
}

// Lê o arquivo e SOMA aos dados do app (não apaga nada)
export async function restaurarBackup(arquivo) {
  let dados
  try {
    dados = JSON.parse(await arquivo.text())
  } catch {
    throw new Error('Esse arquivo não é um backup válido.')
  }
  if (dados?.app !== 'academia' || !Array.isArray(dados.historico)) {
    throw new Error('Esse arquivo não é um backup deste app.')
  }

  const historicoAntes = lerHistorico()
  const historico = juntar(historicoAntes, dados.historico, 'data').sort((a, b) => b.data - a.data)
  gravar(CHAVES.historico, historico)
  gravar(CHAVES.meusExercicios, juntar(lerMeusExercicios(), dados.meusExercicios ?? [], 'id'))
  gravar(CHAVES.treinosSalvos, juntar(lerTreinosSalvos(), dados.treinosSalvos ?? [], 'id'))
  // ajustes: os do app continuam valendo; do backup entram só os que faltam
  gravar(CHAVES.ajustes, { ...(dados.ajustes ?? {}), ...lerAjustes() })

  return { treinosNovos: historico.length - historicoAntes.length }
}
