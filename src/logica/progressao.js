import { kg } from '../formatar'

// "Cérebro" do app: regras da progressão dupla.
// 1) Fica no mesmo peso e vai subindo as repetições até o topo da faixa (repMax).
// 2) Quando bate o topo em todas as séries, sobe o peso e volta para repMin.

// Evita números como 42.50000001
const arredondar = (n) => Math.round(n * 10) / 10

// Meta da primeira série de um exercício, olhando o último treino dele
export function metaInicial(ex, ultimaVez) {
  if (!ultimaVez || ultimaVez.series.length === 0) {
    return {
      peso: null,
      reps: ex.repMin,
      tipo: 'novo',
      texto: `Primeira vez: escolha um peso que você aguente ${ex.repMin} reps com boa execução.`,
    }
  }
  return proximoTreino(ex, ultimaVez.series)
}

// Depois de cada série: diz o que fazer na próxima
export function avaliarSerie(ex, meta, feito) {
  const { peso, reps } = feito

  if (reps >= ex.repMax) {
    const novoPeso = arredondar(peso + ex.incremento)
    return {
      tipo: 'carga',
      texto: `Bateu ${reps} reps, o topo da faixa! Sobe para ${kg(novoPeso)}.`,
      proxima: { peso: novoPeso, reps: ex.repMin },
    }
  }

  if (reps >= meta.reps) {
    const novasReps = Math.min(reps + 1, ex.repMax)
    return {
      tipo: 'reps',
      texto: `Meta batida! Mantém ${kg(peso)} e tenta ${novasReps} reps.`,
      proxima: { peso, reps: novasReps },
    }
  }

  return {
    tipo: 'manter',
    texto: `Faltaram ${meta.reps - reps} reps. Mantém ${kg(peso)} e tenta ${meta.reps} de novo.`,
    proxima: { peso, reps: meta.reps },
  }
}

// No fim do exercício: meta para o próximo treino
export function proximoTreino(ex, series) {
  const pesoTopo = Math.max(...series.map((s) => s.peso))
  const seriesNoTopo = series.filter((s) => s.peso === pesoTopo)
  const menorReps = Math.min(...seriesNoTopo.map((s) => s.reps))
  const fezTodasAsSeries = seriesNoTopo.length >= ex.series

  if (fezTodasAsSeries && menorReps >= ex.repMax) {
    const novoPeso = arredondar(pesoTopo + ex.incremento)
    return {
      peso: novoPeso,
      reps: ex.repMin,
      tipo: 'carga',
      texto: `Você fez ${ex.repMax} reps em todas as séries com ${kg(pesoTopo)}. Próximo treino: ${kg(novoPeso)}.`,
    }
  }

  if (menorReps < ex.repMin) {
    return {
      peso: pesoTopo,
      reps: ex.repMin,
      tipo: 'manter',
      texto: `Mantém ${kg(pesoTopo)} e tenta chegar em ${ex.repMin} reps em todas as séries.`,
    }
  }

  const reps = Math.min(menorReps + 1, ex.repMax)
  return {
    peso: pesoTopo,
    reps,
    tipo: 'reps',
    texto: `Mantém ${kg(pesoTopo)} e tenta ${reps} reps em todas as séries.`,
  }
}
