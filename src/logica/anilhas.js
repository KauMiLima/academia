// Calculadora de anilhas: quais anilhas colocar em CADA lado da barra.

export const BARRAS = [
  { peso: 20, nome: 'Olímpica 20 kg' },
  { peso: 15, nome: '15 kg' },
  { peso: 10, nome: 'W / curta 10 kg' },
  { peso: 0, nome: 'Sem barra' },
]

export const TODAS_ANILHAS = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1]
export const ANILHAS_PADRAO = [25, 20, 15, 10, 5, 2.5, 1.25]

// Cores das anilhas olímpicas (padrão de competição); as outras ficam cinza
export const CORES = { 25: '#e5484d', 20: '#3e7bfa', 15: '#f5c542', 10: '#3fb950', 5: '#e8e8e8', 2.5: '#e5484d' }

// Pega da maior para a menor até chegar no peso de cada lado.
// Devolve { porLado: [20, 5, 2.5], total, sobra } — sobra > 0 quando não dá exato.
export function calcularAnilhas(peso, barra, disponiveis) {
  const lado = (peso - barra) / 2
  if (!(lado > 0)) return { porLado: [], total: Math.max(barra, 0), sobra: Math.max(0, peso - barra) }

  let resto = Math.round(lado * 100) / 100
  const porLado = []
  for (const anilha of [...disponiveis].sort((a, b) => b - a)) {
    while (resto >= anilha - 0.001) {
      porLado.push(anilha)
      resto = Math.round((resto - anilha) * 100) / 100
    }
  }
  const total = barra + 2 * porLado.reduce((s, a) => s + a, 0)
  return { porLado, total: Math.round(total * 100) / 100, sobra: Math.round((peso - total) * 100) / 100 }
}

// Exercício com barra? (marcado nos dados ou com "barra" no nome)
export const usaBarra = (ex) => ex.barra || /barra/i.test(ex.nome)
