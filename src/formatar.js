// 42.5 -> "42,5 kg"
export const kg = (n) => `${Number(n).toLocaleString('pt-BR')} kg`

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
  const blocos = []
  for (const s of series) {
    const ultimo = blocos[blocos.length - 1]
    if (ultimo && ultimo.peso === s.peso) ultimo.reps.push(s.reps)
    else blocos.push({ peso: s.peso, reps: [s.reps] })
  }
  return blocos.map((b) => `${kg(b.peso)} × ${b.reps.join(', ')}`).join(' · ')
}
