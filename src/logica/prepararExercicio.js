import { comAjustes, sessoesDoExercicio, ultimaVez } from '../armazenamento'
import { metaInicial, recalcularExercicio } from './progressao'
import { sugerirReducao } from './reducao'

// Meta de hoje: a normal ou, se você travou no peso, a de redução.
// A normal fica guardada em "semReducao" para você poder recusar a redução.
function metaDeHoje(ex, ultima) {
  const normal = metaInicial(ex, ultima)
  if (ex.tipo === 'tempo' || ex.semPeso) return normal // sem peso não tem o que reduzir
  const reducao = sugerirReducao(ex, sessoesDoExercicio(ex.id))
  return reducao ? { ...reducao, semReducao: normal } : normal
}

// Deixa um exercício pronto para entrar no treino:
// aplica seus ajustes, busca a última vez que foi feito e calcula a meta de hoje.
export function prepararExercicio(exercicio) {
  const ex = comAjustes(exercicio)
  const ultima = ultimaVez(ex.id)
  const meta = metaDeHoje(ex, ultima)
  return { ...ex, ultima, metaInicial: meta, meta, feitas: [], proximo: null }
}

// Aplica uma faixa nova no meio do treino e refaz as metas das séries já feitas
export function reajustarExercicio(ex, valores) {
  const novo = { ...ex, ...valores }
  novo.metaInicial = metaDeHoje(novo, ex.ultima)
  return { ...novo, ...recalcularExercicio(novo, ex.feitas) }
}
