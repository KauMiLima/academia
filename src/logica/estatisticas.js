// Contas do painel de evolução. Tudo sai do histórico salvo no celular.
import { grupos } from '../dados/exercicios'

const DIA = 24 * 60 * 60 * 1000

const ehCardio = (serie) => serie.tempo != null

// Segunda-feira 00:00 da semana de uma data
export function inicioDaSemana(timestamp) {
  const d = new Date(timestamp)
  d.setHours(0, 0, 0, 0)
  const diasDesdeSegunda = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - diasDesdeSegunda)
  return d.getTime()
}

// Qual grupo muscular é o exercício (da lista ou digitado por você)
export function grupoDoExercicio(id, meusExercicios = []) {
  for (const g of grupos) if (g.exercicios.some((e) => e.id === id)) return g.id
  return meusExercicios.find((e) => e.id === id)?.grupo ?? null
}

// Treinos por semana, das mais antigas para a atual
export function treinosPorSemana(historico, semanas = 8, agora = Date.now()) {
  const atual = inicioDaSemana(agora)
  const lista = []
  for (let i = semanas - 1; i >= 0; i--) {
    const inicio = new Date(atual)
    inicio.setDate(inicio.getDate() - i * 7)
    lista.push({ inicio: inicio.getTime(), total: 0 })
  }
  for (const sessao of historico) {
    const semana = lista.find((s) => s.inicio === inicioDaSemana(sessao.data))
    if (semana) semana.total++
  }
  return lista
}

// Melhor marca de cada sessão de um exercício, da mais antiga para a mais nova.
// Musculação: maior peso usado. Cardio: maior intensidade.
export function evolucaoExercicio(historico, exercicioId) {
  const pontos = []
  for (const sessao of historico) {
    const ex = sessao.exercicios.find((e) => e.id === exercicioId)
    if (!ex || ex.series.length === 0) continue
    const cardio = ehCardio(ex.series[0])
    const melhor = cardio
      ? ex.series.reduce((a, b) => (b.intensidade > a.intensidade ? b : a))
      : ex.series.reduce((a, b) => (b.peso > a.peso || (b.peso === a.peso && b.reps > a.reps) ? b : a))
    pontos.push({
      data: sessao.data,
      // sem peso (peso do corpo): a evolução é medida pelas reps
      valor: cardio ? melhor.intensidade : melhor.peso === 0 ? melhor.reps : melhor.peso,
      cardio,
      porReps: !cardio && melhor.peso === 0,
      series: ex.series,
    })
  }
  return pontos.sort((a, b) => a.data - b.data)
}

// Exercícios que já têm histórico, o mais recente primeiro
export function exerciciosComHistorico(historico) {
  const vistos = new Map()
  for (const sessao of [...historico].sort((a, b) => b.data - a.data)) {
    for (const e of sessao.exercicios) {
      if (e.series.length === 0) continue
      if (!vistos.has(e.id)) vistos.set(e.id, { id: e.id, nome: e.nome, sessoes: 0 })
      vistos.get(e.id).sessoes++
    }
  }
  return [...vistos.values()]
}

// Quantas séries cada grupo muscular recebeu nos últimos "dias"
export function seriesPorGrupo(historico, meusExercicios, dias = 30, agora = Date.now()) {
  const contagem = {}
  for (const sessao of historico) {
    if (agora - sessao.data > dias * DIA) continue
    for (const e of sessao.exercicios) {
      const grupo = grupoDoExercicio(e.id, meusExercicios)
      if (grupo) contagem[grupo] = (contagem[grupo] ?? 0) + e.series.length
    }
  }
  return contagem
}

// Recordes: sessões em que você usou um peso maior do que todas as anteriores
export function recordesRecentes(historico, dias = 30, agora = Date.now()) {
  const recordes = []
  for (const { id, nome } of exerciciosComHistorico(historico)) {
    const pontos = evolucaoExercicio(historico, id)
    if (pontos[0]?.cardio) continue
    let melhor = -Infinity
    pontos.forEach((p, i) => {
      if (i > 0 && p.valor > melhor && agora - p.data <= dias * DIA) {
        recordes.push({ id, nome, data: p.data, valor: p.valor, anterior: melhor, porReps: p.porReps })
      }
      melhor = Math.max(melhor, p.valor)
    })
  }
  return recordes.sort((a, b) => b.data - a.data)
}

// Números do topo do painel (todos contam a semana atual, de segunda até hoje)
export function resumoGeral(historico, agora = Date.now()) {
  const semana = historico.filter((s) => s.data >= inicioDaSemana(agora))
  const seriesDe = (sessao) =>
    sessao.exercicios.reduce((n, e) => n + e.series.filter((serie) => serie.tempo == null).length, 0)
  return {
    treinosSemana: semana.length,
    seriesSemana: semana.reduce((n, s) => n + seriesDe(s), 0),
    minutosSemana: Math.round(semana.reduce((n, s) => n + (s.duracao ?? 0), 0) / 60000),
    recordesSemana: recordesRecentes(historico, 7, agora).filter((r) => r.data >= inicioDaSemana(agora)).length,
  }
}

// ---------- Evolução de cada grupo muscular ----------
// Para cada exercício do grupo: quanto a melhor marca mudou nas últimas semanas (em %).
// O grupo fica com a média dos exercícios dele.
export const SEMANAS_EVOLUCAO = 8

// 7 níveis: dois de queda (vermelho), um neutro (cinza) e quatro de evolução (verde ficando mais forte).
// "ate" = limite de cima do nível, em % de mudança da carga.
export const NIVEIS_EVOLUCAO = [
  { id: 'caiu-muito', nome: 'Caiu muito', cor: '#f2524a', ate: -10 },
  { id: 'caiu', nome: 'Caiu', cor: '#a8504b', ate: -2 },
  { id: 'parado', nome: 'Parado', cor: '#9aa0a8', ate: 2 },
  { id: 'comecando', nome: 'Começando', cor: '#4f8f4c', ate: 5 },
  { id: 'evoluindo', nome: 'Evoluindo', cor: '#3fc463', ate: 10 },
  { id: 'muito', nome: 'Evoluindo muito', cor: '#9be04a', ate: 20 },
  { id: 'voando', nome: 'Voando', cor: '#c6f432', ate: Infinity },
]

export const nivelDaEvolucao = (porcento) =>
  NIVEIS_EVOLUCAO.find((n) => porcento < n.ate) ?? NIVEIS_EVOLUCAO[NIVEIS_EVOLUCAO.length - 1]

export function evolucaoDosGrupos(historico, meusExercicios = [], agora = Date.now()) {
  const desde = agora - SEMANAS_EVOLUCAO * 7 * DIA
  const porGrupo = {}
  for (const { id } of exerciciosComHistorico(historico)) {
    const pontos = evolucaoExercicio(historico, id).filter((p) => p.data >= desde)
    if (pontos.length < 2 || !(pontos[0].valor > 0)) continue
    const porcento = ((pontos[pontos.length - 1].valor - pontos[0].valor) / pontos[0].valor) * 100
    const grupo = grupoDoExercicio(id, meusExercicios) ?? 'outros'
    ;(porGrupo[grupo] ??= []).push(porcento)
  }
  return Object.fromEntries(
    Object.entries(porGrupo).map(([grupo, lista]) => {
      const media = Math.round(lista.reduce((s, v) => s + v, 0) / lista.length)
      return [grupo, { porcento: media, nivel: nivelDaEvolucao(media) }]
    }),
  )
}
