import { intensidade } from '../formatar'

// Regras do cardio (progressão por tempo e intensidade):
// 1) Mantém a intensidade e vai aumentando o tempo até o tempoMax.
// 2) Chegou no tempoMax: sobe a intensidade e volta para o tempoMin.

const arredondar = (n) => Math.round(n * 10) / 10
const textoIntensidade = (ex, n) => intensidade(n, ex.intensidadeNome, ex.unidade)

// Diz o que fazer no próximo treino a partir do que você fez
export function avaliarCardio(ex, feito) {
  const { tempo } = feito
  const atual = feito.intensidade

  if (tempo >= ex.tempoMax) {
    const nova = arredondar(atual + ex.passoIntensidade)
    return {
      tipo: 'carga',
      texto: `Completou ${tempo} min! Sobe para ${textoIntensidade(ex, nova)} e volta para ${ex.tempoMin} min.`,
      proxima: { tempo: ex.tempoMin, intensidade: nova },
    }
  }

  if (tempo >= ex.tempoMin) {
    const novoTempo = Math.min(tempo + ex.passoTempo, ex.tempoMax)
    return {
      tipo: 'reps',
      texto: `Mantém ${textoIntensidade(ex, atual)} e tenta ${novoTempo} min.`,
      proxima: { tempo: novoTempo, intensidade: atual },
    }
  }

  return {
    tipo: 'manter',
    texto: `Mantém ${textoIntensidade(ex, atual)} e tenta chegar em ${ex.tempoMin} min.`,
    proxima: { tempo: ex.tempoMin, intensidade: atual },
  }
}

// Meta de hoje, olhando a última vez
export function metaInicialCardio(ex, ultimaVez) {
  const ultima = ultimaVez?.series?.[ultimaVez.series.length - 1]
  if (!ultima) {
    return {
      tempo: ex.tempoMin,
      intensidade: null,
      tipo: 'novo',
      texto: `Primeira vez: faça ${ex.tempoMin} min num ritmo confortável e anote a intensidade que usou.`,
    }
  }
  const avaliacao = avaliarCardio(ex, ultima)
  return { ...avaliacao.proxima, tipo: avaliacao.tipo, texto: avaliacao.texto }
}

// Mesmo papel do recalcularExercicio, para cardio
export function recalcularCardio(ex, series) {
  const feitas = series.map((s) => {
    const avaliacao = avaliarCardio(ex, s)
    return { ...s, tipo: avaliacao.tipo, texto: avaliacao.texto }
  })
  const ultima = feitas[feitas.length - 1]
  const avaliacao = ultima ? avaliarCardio(ex, ultima) : null

  return {
    feitas,
    meta: avaliacao ? avaliacao.proxima : ex.metaInicial,
    proximo:
      avaliacao && feitas.length >= ex.series
        ? { ...avaliacao.proxima, tipo: avaliacao.tipo, texto: avaliacao.texto }
        : null,
  }
}
