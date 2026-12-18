// Séries de aquecimento: leves, antes das séries que valem.
// Não contam para a progressão nem para o XP, servem só para preparar o músculo.

// Porcentagem do peso de hoje e reps, conforme quantas séries de aquecimento
const ESQUEMAS = {
  1: [{ pct: 0.6, reps: 8 }],
  2: [
    { pct: 0.5, reps: 10 },
    { pct: 0.75, reps: 5 },
  ],
  3: [
    { pct: 0.4, reps: 10 },
    { pct: 0.6, reps: 6 },
    { pct: 0.8, reps: 3 },
  ],
}

export const PESO_MINIMO = 10 // abaixo disso (kg) não precisa aquecer
export const DESCANSO_AQUECIMENTO = 45 // segundos

// Lista de séries de aquecimento para o peso da meta de hoje
export function seriesDeAquecimento(ex) {
  const quantidade = ex.aquecimento ?? 1
  const peso = ex.metaInicial?.peso
  if (ex.tipo === 'tempo' || !quantidade || peso == null || peso < PESO_MINIMO) return []

  const passo = ex.incremento || 2.5
  const lista = []
  for (const { pct, reps } of ESQUEMAS[Math.min(quantidade, 3)]) {
    // arredonda para um peso que dá pra montar (múltiplo do incremento)
    const p = Math.max(passo, Math.round((peso * pct) / passo) * passo)
    const arredondado = Math.round(p * 10) / 10
    if (arredondado < peso && !lista.some((s) => s.peso === arredondado)) lista.push({ peso: arredondado, reps })
  }
  return lista
}
