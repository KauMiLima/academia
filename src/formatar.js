// 42.5 -> "42,5 kg" | 0 -> "peso do corpo" (exercícios sem peso)
export const kg = (n) => (Number(n) === 0 ? 'peso do corpo' : `${Number(n).toLocaleString('pt-BR')} kg`)

// 8.5 -> "8,5"
const numero = (n) => Number(n).toLocaleString('pt-BR')

// Intensidade do cardio: "8,5 km/h" ou "nível 6"
export function intensidade(n, nome, unidade) {
  if (n === '' || n == null) return ''
  return unidade ? `${numero(n)} ${unidade}` : `${nome.toLowerCase()} ${numero(n)}`
}

// "25 min · 8 km/h · 3,2 km"
export function resumirCardio(s) {
  return [
    `${numero(s.tempo)} min`,
    intensidade(s.intensidade, s.intensidadeNome, s.unidade),
    s.distancia ? `${numero(s.distancia)} km` : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function formatarTempo(segundos) {
  const m = Math.floor(segundos / 60)
  const s = segundos % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatarData(timestamp) {
  return new Date(timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

export function formatarDataLonga(timestamp) {
  const texto = new Date(timestamp).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  })
  return texto.charAt(0).toUpperCase() + texto.slice(1) // "Sexta-feira, 04 de dezembro"
}

// "40 kg × 10, 10, 9" (ou "40 kg × 10 · 42 kg × 8" quando o peso muda)
export function resumirSeries(series) {
  if (series[0]?.tempo != null) return series.map(resumirCardio).join(' | ')

  const blocos = []
  for (const s of series) {
    const ultimo = blocos[blocos.length - 1]
    if (ultimo && ultimo.peso === s.peso) ultimo.reps.push(s.reps)
    else blocos.push({ peso: s.peso, reps: [s.reps] })
  }
  return blocos.map((b) => (b.peso === 0 ? `${b.reps.join(', ')} reps` : `${kg(b.peso)} × ${b.reps.join(', ')}`)).join(' · ')
}

// Uma série: "54 kg × 9" ou, sem peso, "9 reps"
export const textoSerie = (s) => (s.peso === 0 ? `${s.reps} reps` : `${kg(s.peso)} × ${s.reps}`)
