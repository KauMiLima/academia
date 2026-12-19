import Icone from './Icone'

export const ABAS = [
  { id: 'inicio', nome: 'Treino', icone: 'dumbbell' },
  { id: 'evolucao', nome: 'Evolução', icone: 'trending-up' },
  { id: 'nivel', nome: 'Nível', icone: 'trophy' },
  { id: 'historico', nome: 'Histórico', icone: 'calendar' },
]

// Barra de abas fixa embaixo da tela
export default function BarraAbas({ atual, onTrocar }) {
  return (
    <nav className="abas" aria-label="Navegação">
      {ABAS.map((aba) => (
        <button
          key={aba.id}
          className={`aba ${aba.id === atual ? 'aba-ativa' : ''}`}
          onClick={() => onTrocar(aba.id)}
          aria-current={aba.id === atual ? 'page' : undefined}
        >
          <Icone nome={aba.icone} />
          <span>{aba.nome}</span>
        </button>
      ))}
    </nav>
  )
}
