import { kg } from '../formatar'

// Redução automática (deload).
// Quando você trava num peso, o app sugere baixar um pouco a carga
// e subir de novo com boa execução. Isso costuma destravar a evolução.

export const TREINOS_SEM_EVOLUIR = 3 // quantos treinos seguidos no mesmo peso sem melhorar
export const PORCENTAGEM_REDUCAO = 0.1 // quanto baixar (10%)

// Resume cada treino do exercício: maior peso, reps nesse peso e menor rep nesse peso
function resumo(series) {
  const peso = Math.max(...series.map((s) => s.peso))
  const noPeso = series.filter((s) => s.peso === peso)
  return {
    peso,
    totalReps: noPeso.reduce((soma, s) => soma + s.reps, 0),
    menorReps: Math.min(...noPeso.map((s) => s.reps)),
  }
}

// Baixa ~10% e arredonda para um peso que dá pra montar (múltiplo do incremento)
function pesoReduzido(peso, incremento) {
  const alvo = peso * (1 - PORCENTAGEM_REDUCAO)
  let arredondado = Math.round(alvo / incremento) * incremento // peso mais perto dos 10% a menos
  if (arredondado >= peso) arredondado = peso - incremento
  return Math.max(incremento, Math.round(arredondado * 10) / 10)
}

// sessoes: lista de treinos do exercício, do mais antigo para o mais novo (cada um = lista de séries).
// Devolve a meta com redução ou null se não precisar.
export function sugerirReducao(ex, sessoes) {
  const treinos = sessoes.filter((s) => s.length > 0 && s[0].tempo == null).map(resumo)
  if (treinos.length < 2) return null

  const ultimos = (n) => treinos.slice(-n)
  const mesmoPeso = (lista) => lista.every((t) => t.peso === lista[0].peso)

  // 1) Ficou abaixo da faixa nos 2 últimos treinos, com o mesmo peso
  const doisAbaixo = ultimos(2)
  const falhouDuasVezes = mesmoPeso(doisAbaixo) && doisAbaixo.every((t) => t.menorReps < ex.repMin)

  // 2) Vários treinos no mesmo peso sem fazer mais reps do que no primeiro deles
  const travados = ultimos(TREINOS_SEM_EVOLUIR)
  const semEvoluir =
    travados.length === TREINOS_SEM_EVOLUIR &&
    mesmoPeso(travados) &&
    travados[travados.length - 1].totalReps <= travados[0].totalReps

  if (!falhouDuasVezes && !semEvoluir) return null

  const atual = treinos[treinos.length - 1].peso
  const novo = pesoReduzido(atual, ex.incremento)
  if (novo >= atual) return null

  const motivo = falhouDuasVezes
    ? `Ficou abaixo de ${ex.repMin} reps nos 2 últimos treinos com ${kg(atual)}.`
    : `${TREINOS_SEM_EVOLUIR} treinos seguidos com ${kg(atual)} sem evoluir.`

  return {
    peso: novo,
    reps: ex.repMin,
    tipo: 'reducao',
    texto: `${motivo} Hoje: redução para ${kg(novo)}, caprichando na execução. Daqui a pouco você passa de ${kg(atual)}.`,
  }
}
