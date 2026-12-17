// Gamificação: XP, níveis, ranks, conquistas e desafios da semana.
// Tudo é CALCULADO a partir do histórico. Não existe "XP salvo":
// por isso funciona com treinos antigos e com o backup sem fazer nada a mais.
import { grupos } from '../dados/exercicios'
import { grupoDoExercicio, inicioDaSemana } from './estatisticas'

// ---------- Quanto vale cada coisa ----------
export const XP = {
  treino: 50, // finalizar um treino
  serie: 5, // cada série de musculação
  cardioPorMinuto: 2, // cada minuto de cardio
  recorde: 30, // peso maior do que todos os anteriores no exercício
  semanaCompleta: 100, // bônus ao fazer o 3º treino da semana
}
export const TREINOS_POR_SEMANA = 3

// ---------- Níveis e ranks ----------
// Ir do nível n para o n+1 custa 100 + 75 × (n - 1) XP: cada nível é um pouco mais difícil.
const custoDoNivel = (n) => 100 + 75 * (n - 1)

export const ranks = [
  // icone = nome do ícone em componentes/Icone.jsx; cor = cor do rank
  { nome: 'Bronze', icone: 'medal', cor: '#cd8b52', aPartirDo: 1 },
  { nome: 'Prata', icone: 'medal', cor: '#c3cad2', aPartirDo: 5 },
  { nome: 'Ouro', icone: 'medal', cor: '#f0c84b', aPartirDo: 10 },
  { nome: 'Platina', icone: 'shield', cor: '#7fd8cf', aPartirDo: 15 },
  { nome: 'Diamante', icone: 'gem', cor: '#8cc2ff', aPartirDo: 20 },
  { nome: 'Lenda', icone: 'crown', cor: '#c6f432', aPartirDo: 30 },
]

export function nivelDoXp(xpTotal) {
  let nivel = 1
  let resto = xpTotal
  while (resto >= custoDoNivel(nivel)) {
    resto -= custoDoNivel(nivel)
    nivel++
  }
  const rank = [...ranks].reverse().find((r) => nivel >= r.aPartirDo)
  const proximoRank = ranks.find((r) => r.aPartirDo > nivel) ?? null
  return { nivel, xpNoNivel: resto, xpParaSubir: custoDoNivel(nivel), rank, proximoRank }
}

// ---------- XP de cada treino ----------
// Devolve os treinos em ordem, cada um com o XP ganho e o porquê
export function calcularXp(historico) {
  const ordenado = [...historico].sort((a, b) => a.data - b.data)
  const melhorPeso = {} // maior peso já usado em cada exercício
  const treinosNaSemana = {}
  let total = 0

  const sessoes = ordenado.map((sessao) => {
    const motivos = []
    const somar = (texto, xp) => xp > 0 && motivos.push({ texto, xp })

    somar('Treino finalizado', XP.treino)

    let series = 0
    let minutosCardio = 0
    let recordes = 0
    for (const e of sessao.exercicios) {
      for (const s of e.series) {
        if (s.tempo != null) minutosCardio += s.tempo
        else series++
      }
      const pesos = e.series.filter((s) => s.tempo == null).map((s) => s.peso)
      if (pesos.length) {
        const maior = Math.max(...pesos)
        if (melhorPeso[e.id] != null && maior > melhorPeso[e.id]) recordes++
        melhorPeso[e.id] = Math.max(melhorPeso[e.id] ?? 0, maior)
      }
    }
    somar(`${series} ${series === 1 ? 'série' : 'séries'}`, series * XP.serie)
    somar(`${minutosCardio} min de cardio`, minutosCardio * XP.cardioPorMinuto)
    somar(recordes === 1 ? 'Recorde pessoal!' : `${recordes} recordes pessoais!`, recordes * XP.recorde)

    const semana = inicioDaSemana(sessao.data)
    treinosNaSemana[semana] = (treinosNaSemana[semana] ?? 0) + 1
    if (treinosNaSemana[semana] === TREINOS_POR_SEMANA) somar('Semana completa!', XP.semanaCompleta)

    const xp = motivos.reduce((s, m) => s + m.xp, 0)
    total += xp
    return { data: sessao.data, xp, motivos, recordes, series, minutosCardio }
  })

  return { total, sessoes }
}

// XP ganho num intervalo de tempo (para "esta semana x semana passada")
export function xpEntre(sessoesXp, de, ate) {
  return sessoesXp.filter((s) => s.data >= de && s.data < ate).reduce((soma, s) => soma + s.xp, 0)
}

// ---------- Desafios da semana ----------
export function desafiosDaSemana(historico, agora = Date.now()) {
  const inicio = inicioDaSemana(agora)
  const { sessoes } = calcularXp(historico)
  const daSemana = sessoes.filter((s) => s.data >= inicio)
  return [
    { id: 'treinos', texto: `Fazer ${TREINOS_POR_SEMANA} treinos`, atual: daSemana.length, alvo: TREINOS_POR_SEMANA, xp: XP.semanaCompleta },
    { id: 'series', texto: 'Completar 40 séries', atual: daSemana.reduce((s, x) => s + x.series, 0), alvo: 40 },
    { id: 'recorde', texto: 'Bater 1 recorde', atual: daSemana.reduce((s, x) => s + x.recordes, 0), alvo: 1, xp: XP.recorde },
  ]
}

// ---------- Conquistas ----------
// Semanas seguidas (até a atual ou a passada) com pelo menos 3 treinos
function sequenciaDeSemanas(historico, agora) {
  const porSemana = {}
  for (const s of historico) porSemana[inicioDaSemana(s.data)] = (porSemana[inicioDaSemana(s.data)] ?? 0) + 1
  let melhor = 0
  let atual = 0
  const semanas = Object.keys(porSemana).map(Number).sort((a, b) => a - b)
  if (semanas.length === 0) return 0
  // percorre semana a semana, do primeiro treino até hoje
  for (let s = semanas[0]; s <= inicioDaSemana(agora); s = inicioDaSemana(s + 8 * 24 * 60 * 60 * 1000)) {
    if ((porSemana[s] ?? 0) >= TREINOS_POR_SEMANA) {
      atual++
      melhor = Math.max(melhor, atual)
    } else if (s !== inicioDaSemana(agora)) {
      atual = 0 // a semana atual ainda não acabou, não quebra a sequência
    }
  }
  return melhor
}

export function conquistas(historico, meusExercicios = [], agora = Date.now()) {
  const { sessoes } = calcularXp(historico)
  const treinos = historico.length
  const series = sessoes.reduce((s, x) => s + x.series, 0)
  const recordes = sessoes.reduce((s, x) => s + x.recordes, 0)
  const minutosCardio = sessoes.reduce((s, x) => s + x.minutosCardio, 0)
  const maisSeriesNumTreino = Math.max(0, ...sessoes.map((s) => s.series))
  const semanasSeguidas = sequenciaDeSemanas(historico, agora)

  const gruposRecentes = new Set()
  for (const s of historico) {
    if (agora - s.data > 30 * 24 * 60 * 60 * 1000) continue
    for (const e of s.exercicios) gruposRecentes.add(grupoDoExercicio(e.id, meusExercicios))
  }
  const totalGrupos = grupos.length

  const lista = [
    { id: 'treino-1', icone: 'target', nome: 'Primeiro passo', descricao: 'Finalize seu primeiro treino', atual: treinos, alvo: 1 },
    { id: 'treino-10', icone: 'flame', nome: 'Pegando o ritmo', descricao: 'Finalize 10 treinos', atual: treinos, alvo: 10 },
    { id: 'treino-50', icone: 'dumbbell', nome: 'Rato de academia', descricao: 'Finalize 50 treinos', atual: treinos, alvo: 50 },
    { id: 'treino-100', icone: 'landmark', nome: 'Centurião', descricao: 'Finalize 100 treinos', atual: treinos, alvo: 100 },
    { id: 'semana-1', icone: 'calendar-check', nome: 'Semana completa', descricao: `${TREINOS_POR_SEMANA} treinos na mesma semana`, atual: Math.min(semanasSeguidas, 1), alvo: 1 },
    { id: 'semana-4', icone: 'calendar', nome: 'Mês de ferro', descricao: '4 semanas completas seguidas', atual: semanasSeguidas, alvo: 4 },
    { id: 'semana-12', icone: 'link', nome: 'Inquebrável', descricao: '12 semanas completas seguidas', atual: semanasSeguidas, alvo: 12 },
    { id: 'recorde-1', icone: 'trophy', nome: 'Superação', descricao: 'Bata seu primeiro recorde', atual: recordes, alvo: 1 },
    { id: 'recorde-25', icone: 'trending-up', nome: 'Sempre mais', descricao: 'Bata 25 recordes', atual: recordes, alvo: 25 },
    { id: 'series-500', icone: 'repeat', nome: 'Repetição é tudo', descricao: 'Complete 500 séries', atual: series, alvo: 500 },
    { id: 'treino-pesado', icone: 'zap', nome: 'Treino pesado', descricao: '25 séries num único treino', atual: maisSeriesNumTreino, alvo: 25 },
    { id: 'series-1000', icone: 'layers', nome: 'Mil séries', descricao: 'Complete 1.000 séries', atual: series, alvo: 1000 },
    { id: 'cardio-300', icone: 'heart', nome: 'Coração de atleta', descricao: '300 min de cardio no total', atual: minutosCardio, alvo: 300 },
    { id: 'corpo-todo', icone: 'person', nome: 'Corpo completo', descricao: 'Treine todos os grupos em 30 dias', atual: [...gruposRecentes].filter(Boolean).length, alvo: totalGrupos },
  ]
  return lista.map((c) => ({ ...c, atual: Math.min(c.atual, c.alvo), desbloqueada: c.atual >= c.alvo }))
}
