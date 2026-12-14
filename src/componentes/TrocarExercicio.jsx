import { useState } from 'react'
import { grupos } from '../dados/exercicios'
import { lerMeusExercicios } from '../armazenamento'

// Painel para escolher outro exercício no meio do treino
// (ex.: o aparelho está ocupado). O grupo do exercício atual aparece primeiro.
// aviso: texto opcional embaixo do título. Só mostra exercícios do mesmo tipo (musculação ou cardio).
export default function TrocarExercicio({ atual, idsNoTreino, aviso, onEscolher, onFechar }) {
  const cardio = atual.tipo === 'tempo'
  const [busca, setBusca] = useState('')
  const meus = lerMeusExercicios()

  // Lista de grupos com os exercícios (da lista + digitados por você)
  const ordenados = [...grupos].sort((a, b) => (a.id === atual.grupo ? -1 : b.id === atual.grupo ? 1 : 0))
  const termo = busca.trim().toLowerCase()
  const lista = ordenados
    .map((g) => ({
      ...g,
      exercicios: [...g.exercicios.map((e) => ({ ...e, grupo: g.id })), ...meus.filter((e) => e.grupo === g.id)].filter(
        (e) =>
          e.id !== atual.id &&
          !idsNoTreino.includes(e.id) &&
          (e.tipo === 'tempo') === cardio &&
          e.nome.toLowerCase().includes(termo),
      ),
    }))
    .filter((g) => g.exercicios.length > 0)

  return (
    <div className="folha-fundo" onClick={onFechar}>
      <div className="folha folha-alta" onClick={(e) => e.stopPropagation()}>
        <p className="cartao-titulo">Trocar "{atual.nome}"</p>
        {aviso && <p className="dica">{aviso}</p>}
        <input
          className="campo-texto"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar exercício..."
          enterKeyHint="search"
        />

        <div className="folha-lista">
          {lista.length === 0 && <p className="dica">Nenhum exercício encontrado.</p>}
          {lista.map((g) => (
            <div key={g.id} className="grupo">
              <h3 className="grupo-nome">
                {g.nome}
                {g.id === atual.grupo && <span className="dica"> · mesmo grupo</span>}
              </h3>
              {g.exercicios.map((e) => (
                <button key={e.id} className="exercicio-item" onClick={() => onEscolher(e)}>
                  <span className="exercicio-info">
                    <span className="exercicio-nome">{e.nome}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>

        <button className="botao" onClick={onFechar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
