// Cada exercício usa uma "faixa" da progressão dupla:
// quantas séries, mínimo e máximo de repetições, quanto peso subir (kg)
// e quanto tempo descansar entre as séries (segundos).
// aquecimento = quantas séries leves antes das que valem (0 a 3)
const composto = { series: 3, repMin: 6, repMax: 10, incremento: 2.5, descanso: 120, aquecimento: 2 }
const isolado = { series: 3, repMin: 10, repMax: 15, incremento: 2, descanso: 75, aquecimento: 1 }

// Cardio não usa peso × reps: progride pelo TEMPO e depois pela INTENSIDADE.
// Fica no mesmo nível subindo o tempo (tempoMin -> tempoMax, de passoTempo em passoTempo);
// quando chega no tempoMax, sobe a intensidade e volta pro tempoMin.
export const faixaCardio = {
  tipo: 'tempo',
  series: 1,
  tempoMin: 20,
  tempoMax: 30,
  passoTempo: 5,
  intensidadeNome: 'Nível',
  unidade: '',
  passoIntensidade: 1,
  descanso: 0,
}

// Faixa usada nos exercícios que você digita (dá pra mudar aqui)
export const faixaPadrao = { series: 3, repMin: 8, repMax: 12, incremento: 2.5, descanso: 90, aquecimento: 1 }

export const grupos = [
  {
    id: 'peito',
    nome: 'Peito',
    lado: 'frente', // lado do bonequinho que aparece no cartão
    exercicios: [
      { id: 'supino-reto', nome: 'Supino reto (barra)', ...composto, barra: true },
      { id: 'flexao', nome: 'Flexão', ...isolado, repMin: 8, repMax: 25, semPeso: true, aquecimento: 0 },
      { id: 'supino-inclinado', nome: 'Supino inclinado (halteres)', ...composto, incremento: 2 },
      { id: 'crucifixo-maquina', nome: 'Crucifixo (máquina)', ...isolado, incremento: 5 },
      { id: 'crossover', nome: 'Crossover (polia)', ...isolado, incremento: 2.5 },
    ],
  },
  {
    id: 'costas',
    nome: 'Costas',
    lado: 'costas',
    exercicios: [
      { id: 'puxada-frontal', nome: 'Puxada frontal', ...composto, incremento: 5 },
      { id: 'barra-fixa', nome: 'Barra fixa', ...composto, repMin: 4, repMax: 12, semPeso: true }, // semPeso: só reps
      { id: 'remada-curvada', nome: 'Remada curvada (barra)', ...composto, barra: true },
      { id: 'remada-baixa', nome: 'Remada baixa (máquina)', ...composto, incremento: 5 },
      { id: 'pulldown-corda', nome: 'Pulldown com corda', ...isolado, incremento: 2.5 },
    ],
  },
  {
    id: 'ombros',
    nome: 'Ombros',
    lado: 'tronco',
    exercicios: [
      { id: 'desenvolvimento', nome: 'Desenvolvimento (halteres)', ...composto, incremento: 2 },
      { id: 'elevacao-lateral', nome: 'Elevação lateral', ...isolado, repMin: 12, repMax: 20, incremento: 1 },
      { id: 'crucifixo-inverso', nome: 'Crucifixo inverso', ...isolado, repMin: 12, repMax: 20, incremento: 1 },
    ],
  },
  {
    id: 'biceps',
    nome: 'Bíceps',
    lado: 'frente',
    exercicios: [
      { id: 'rosca-direta', nome: 'Rosca direta (barra)', ...isolado, repMin: 8, repMax: 12, barra: true },
      { id: 'rosca-alternada', nome: 'Rosca alternada', ...isolado, repMin: 8, repMax: 12 },
      { id: 'rosca-martelo', nome: 'Rosca martelo', ...isolado, repMin: 8, repMax: 12 },
    ],
  },
  {
    id: 'triceps',
    nome: 'Tríceps',
    lado: 'costas',
    exercicios: [
      { id: 'triceps-corda', nome: 'Tríceps corda (polia)', ...isolado, incremento: 2.5 },
      { id: 'triceps-testa', nome: 'Tríceps testa', ...isolado, repMin: 8, repMax: 12 },
      { id: 'triceps-frances', nome: 'Tríceps francês', ...isolado, repMin: 8, repMax: 12 },
    ],
  },
  {
    id: 'pernas',
    nome: 'Pernas',
    lado: 'pernas',
    exercicios: [
      { id: 'agachamento', nome: 'Agachamento livre', ...composto, descanso: 150, barra: true },
      { id: 'leg-press', nome: 'Leg press', ...composto, repMin: 8, repMax: 12, incremento: 10 },
      { id: 'extensora', nome: 'Cadeira extensora', ...isolado, incremento: 5 },
      { id: 'flexora', nome: 'Mesa flexora', ...isolado, incremento: 5 },
      { id: 'stiff', nome: 'Stiff', ...composto, repMin: 8, repMax: 12, barra: true },
      { id: 'elevacao-pelvica', nome: 'Elevação pélvica', ...composto, repMin: 8, repMax: 12, incremento: 5 },
      { id: 'panturrilha', nome: 'Panturrilha em pé', ...isolado, repMin: 12, repMax: 20, incremento: 5, descanso: 60 },
    ],
  },
  {
    id: 'cardio',
    nome: 'Cardio',
    lado: 'inteiro',
    exercicios: [
      { id: 'esteira', nome: 'Esteira', ...faixaCardio, intensidadeNome: 'Velocidade', unidade: 'km/h', passoIntensidade: 0.5 },
      { id: 'bicicleta', nome: 'Bicicleta ergométrica', ...faixaCardio },
      { id: 'eliptico', nome: 'Elíptico (transport)', ...faixaCardio },
      { id: 'escada', nome: 'Escada', ...faixaCardio, tempoMin: 10, tempoMax: 20 },
      { id: 'remo', nome: 'Remo ergômetro', ...faixaCardio, tempoMin: 10, tempoMax: 20 },
    ],
  },
  {
    id: 'abdomen',
    nome: 'Abdômen',
    lado: 'frente',
    exercicios: [
      { id: 'abdominal-polia', nome: 'Abdominal na polia', ...isolado, incremento: 2.5, descanso: 60 },
      { id: 'abdominal-infra', nome: 'Elevação de pernas', ...isolado, repMin: 10, repMax: 20, descanso: 60, semPeso: true },
      { id: 'abdominal-chao', nome: 'Abdominal no chão', ...isolado, repMin: 15, repMax: 30, descanso: 45, semPeso: true },
    ],
  },
]

// Acha um exercício pelo id em qualquer grupo
export function acharExercicio(id) {
  for (const grupo of grupos) {
    const ex = grupo.exercicios.find((e) => e.id === id)
    if (ex) return ex
  }
  return null
}

// Valores padrão de um exercício (da lista ou, se for digitado por você, da faixa padrão)
export function acharExercicioPadrao(id, ex) {
  const daLista = acharExercicio(id)
  if (daLista) return daLista
  return ex?.tipo === 'tempo' ? faixaCardio : faixaPadrao
}
