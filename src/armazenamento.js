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
    // avisa quem quiser saber (ex.: a sincronização com a nuvem)
    window.dispatchEvent(new CustomEvent('academia:mudou', { detail: chave }))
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

// Treinos salvos (ex.: "Treino A"): nome + lista de ids dos exercícios, na ordem
const CHAVE_TREINOS_SALVOS = 'academia:treinos-salvos'

export const lerTreinosSalvos = () => ler(CHAVE_TREINOS_SALVOS, [])

// Cria um novo ou substitui o que tiver o mesmo id
export function salvarTreinoSalvo(treino) {
  const lista = lerTreinosSalvos()
  const existe = lista.some((t) => t.id === treino.id)
  gravar(CHAVE_TREINOS_SALVOS, existe ? lista.map((t) => (t.id === treino.id ? treino : t)) : [...lista, treino])
}

export function apagarTreinoSalvo(id) {
  gravar(
    CHAVE_TREINOS_SALVOS,
    lerTreinosSalvos().filter((t) => t.id !== id),
  )
}

// Corrigir um treino já finalizado (identificado pela data em que foi salvo)
export function substituirSessao(data, sessao) {
  gravar(
    CHAVE_HISTORICO,
    lerHistorico().map((s) => (s.data === data ? sessao : s)),
  )
}

export function apagarSessao(data) {
  gravar(
    CHAVE_HISTORICO,
    lerHistorico().filter((s) => s.data !== data),
  )
}

// Ajustes por exercício (faixa de reps, séries, descanso...), feitos por você no app.
// Ficam guardados por id e "por cima" do padrão de dados/exercicios.js.
const CHAVE_AJUSTES = 'academia:ajustes'

export const lerAjustes = () => ler(CHAVE_AJUSTES, {})

export function salvarAjuste(id, valores) {
  gravar(CHAVE_AJUSTES, { ...lerAjustes(), [id]: valores })
}

export function removerAjuste(id) {
  const { [id]: _removido, ...resto } = lerAjustes()
  gravar(CHAVE_AJUSTES, resto)
}

// Devolve o exercício já com os seus ajustes aplicados
export function comAjustes(ex) {
  const ajuste = lerAjustes()[ex.id]
  return ajuste ? { ...ex, ...ajuste, ajustado: true } : ex
}

// Todos os treinos de um exercício, do mais antigo para o mais novo (lista de séries de cada um)
export function sessoesDoExercicio(exercicioId) {
  return lerHistorico()
    .filter((s) => s.exercicios.some((e) => e.id === exercicioId && e.series.length > 0))
    .sort((a, b) => a.data - b.data)
    .map((s) => s.exercicios.find((e) => e.id === exercicioId).series)
}

// Configuração da calculadora de anilhas (barra e anilhas que a sua academia tem)
const CHAVE_ANILHAS = 'academia:anilhas'

export const lerConfigAnilhas = () => ler(CHAVE_ANILHAS, null)
export const salvarConfigAnilhas = (config) => gravar(CHAVE_ANILHAS, config)
