import { comAjustes, ultimaVez } from '../armazenamento'
import { metaInicial, recalcularExercicio } from './progressao'

// Deixa um exercício pronto para entrar no treino:
// aplica seus ajustes, busca a última vez que foi feito e calcula a meta de hoje.
export function prepararExercicio(exercicio) {
  const ex = comAjustes(exercicio)
  const ultima = ultimaVez(ex.id)
  const meta = metaInicial(ex, ultima)
  return { ...ex, ultima, metaInicial: meta, meta, feitas: [], proximo: null }
}

// Aplica uma faixa nova no meio do treino e refaz as metas das séries já feitas
export function reajustarExercicio(ex, valores) {
  const novo = { ...ex, ...valores }
  novo.metaInicial = metaInicial(novo, ex.ultima)
  return { ...novo, ...recalcularExercicio(novo, ex.feitas) }
}
