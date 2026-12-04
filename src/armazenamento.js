// Tudo fica salvo no próprio celular (localStorage)
const CHAVE_HISTORICO = 'academia:historico'
const CHAVE_TREINO = 'academia:treino-atual'

function ler(chave, padrao) {
  try {
    const valor = localStorage.getItem(chave)
    return valor ? JSON.parse(valor) : padrao
  } catch {
    return padrao
  }
}

function gravar(chave, valor) {
  try {
    if (valor === null) localStorage.removeItem(chave)
    else localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // sem espaço ou modo privado: segue sem salvar
  }
}

export const lerHistorico = () => ler(CHAVE_HISTORICO, [])

export function salvarSessao(sessao) {
  gravar(CHAVE_HISTORICO, [sessao, ...lerHistorico()])
}

// Última vez que o exercício foi feito: { data, series }
export function ultimaVez(exercicioId) {
  for (const sessao of lerHistorico()) {
    const ex = sessao.exercicios.find((e) => e.id === exercicioId && e.series.length > 0)
    if (ex) return { data: sessao.data, series: ex.series }
  }
  return null
}

// Treino em andamento (para não perder se fechar o app no meio)
export const lerTreinoAtual = () => ler(CHAVE_TREINO, null)
export const gravarTreinoAtual = (treino) => gravar(CHAVE_TREINO, treino)

// Exercícios que você mesmo digitou
const CHAVE_MEUS = 'academia:meus-exercicios'

export const lerMeusExercicios = () => ler(CHAVE_MEUS, [])

export function salvarMeuExercicio(exercicio) {
  gravar(CHAVE_MEUS, [...lerMeusExercicios(), exercicio])
}

export function removerMeuExercicio(id) {
  gravar(
    CHAVE_MEUS,
    lerMeusExercicios().filter((e) => e.id !== id),
  )
}
