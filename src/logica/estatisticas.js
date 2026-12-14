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

// Soma de peso × reps (a "tonelagem" do treino)
export function volume(series) {
  return series.filter((s) => !ehCardio(s)).reduce((soma, s) => soma + s.peso * s.reps, 0)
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
      valor: cardio ? melhor.intensidade : melhor.peso,
      cardio,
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
        recordes.push({ id, nome, data: p.data, valor: p.valor, anterior: melhor })
      }
      melhor = Math.max(melhor, p.valor)
    })
  }
  return recordes.sort((a, b) => b.data - a.data)
}

// Números do topo do painel
export function resumoGeral(historico, agora = Date.now()) {
  const ultimos = (dias) => historico.filter((s) => agora - s.data <= dias * DIA)
  const semanaAtual = inicioDaSemana(agora)
  return {
    treinos30: ultimos(30).length,
    treinosSemana: historico.filter((s) => s.data >= semanaAtual).length,
    volume7: ultimos(7).reduce((soma, s) => soma + s.exercicios.reduce((v, e) => v + volume(e.series), 0), 0),
    recordes30: recordesRecentes(historico, 30, agora).length,
  }
}
