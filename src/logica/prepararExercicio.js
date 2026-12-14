import { ultimaVez } from '../armazenamento'
import { metaInicial } from './progressao'

// Deixa um exercício pronto para entrar no treino:
// busca a última vez que foi feito e calcula a meta de hoje.
export function prepararExercicio(ex) {
  const ultima = ultimaVez(ex.id)
  const meta = metaInicial(ex, ultima)
  return { ...ex, ultima, metaInicial: meta, meta, feitas: [], proximo: null }
}
