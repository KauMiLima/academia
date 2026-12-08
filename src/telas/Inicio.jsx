import { useState } from 'react'
import { grupos, faixaPadrao } from '../dados/exercicios'
import { lerMeusExercicios, salvarMeuExercicio, removerMeuExercicio, ultimaVez } from '../armazenamento'
import { formatarData, resumirSeries } from '../formatar'
import Corpo from '../componentes/Corpo'

export default function Inicio({ onComecar, onHistorico }) {
  const [gruposEscolhidos, setGruposEscolhidos] = useState([])
  // Guardamos os ids na ordem em que você tocou: essa vira a ordem do treino
  const [escolhidos, setEscolhidos] = useState([])
  const [meusExercicios, setMeusExercicios] = useState(lerMeusExercicios)

  // Exercícios de um grupo = os da lista + os que você digitou
  const exerciciosDoGrupo = (grupoId) => [
    ...grupos.find((g) => g.id === grupoId).exercicios.map((e) => ({ ...e, grupo: grupoId })),
    ...meusExercicios.filter((e) => e.grupo === grupoId),
  ]

  function alternarGrupo(id) {
    if (gruposEscolhidos.includes(id)) {
      // Tirou o grupo: tira também os exercícios dele
      const doGrupo = exerciciosDoGrupo(id).map((e) => e.id)
      setEscolhidos((atual) => atual.filter((e) => !doGrupo.includes(e)))
      setGruposEscolhidos((atual) => atual.filter((g) => g !== id))
    } else {
      setGruposEscolhidos((atual) => [...atual, id])
    }
  }

  function alternarExercicio(id) {
    setEscolhidos((atual) => (atual.includes(id) ? atual.filter((e) => e !== id) : [...atual, id]))
  }

  function adicionarExercicio(grupoId, nome) {
    const novo = { id: `meu-${Date.now()}`, nome, grupo: grupoId, meu: true, ...faixaPadrao }
    salvarMeuExercicio(novo)
    setMeusExercicios((atual) => [...atual, novo])
    setEscolhidos((atual) => [...atual, novo.id]) // já entra no treino
  }

  function removerExercicio(id) {
    if (!confirm('Remover este exercício da lista?')) return
    removerMeuExercicio(id)
    setMeusExercicios((atual) => atual.filter((e) => e.id !== id))
    setEscolhidos((atual) => atual.filter((e) => e !== id))
  }

  function comecar() {
    const todos = grupos.flatMap((g) => exerciciosDoGrupo(g.id))
    onComecar(escolhidos.map((id) => todos.find((e) => e.id === id)))
  }

  const gruposVisiveis = grupos.filter((g) => gruposEscolhidos.includes(g.id))

  return (
    <div className="tela">
      <header className="topo">
        <h1>Treino de hoje</h1>
        <button className="link" onClick={onHistorico}>
          Histórico
        </button>
      </header>

      <section>
        <h2 className="secao-titulo">1. O que vai treinar?</h2>
        <div className="grupos-grade">
          {grupos.map((g) => {
            const ativo = gruposEscolhidos.includes(g.id)
            return (
              <button
                key={g.id}
                className={`grupo-cartao ${ativo ? 'grupo-cartao-ativo' : ''}`}
                onClick={() => alternarGrupo(g.id)}
                aria-pressed={ativo}
              >
                <Corpo destaque={[g.id]} lado={g.lado} titulo={g.nome} />
                <span className="grupo-cartao-nome">{g.nome}</span>
                {ativo && <span className="grupo-cartao-check">✓</span>}
              </button>
            )
          })}
        </div>
      </section>

      {gruposVisiveis.length > 0 && (
        <section>
          <h2 className="secao-titulo">2. Escolha os exercícios</h2>
          <p className="dica">A ordem em que você tocar é a ordem do treino.</p>
          {gruposVisiveis.map((g) => (
            <div key={g.id} className="grupo">
              <h3 className="grupo-nome">{g.nome}</h3>
              {exerciciosDoGrupo(g.id).map((ex) => {
                const posicao = escolhidos.indexOf(ex.id)
                const ultima = ultimaVez(ex.id)
                return (
                  <div key={ex.id} className="exercicio-linha">
                    <button
                      className={`exercicio-item ${posicao >= 0 ? 'exercicio-ativo' : ''}`}
                      onClick={() => alternarExercicio(ex.id)}
                    >
                      <span className="exercicio-ordem">{posicao >= 0 ? posicao + 1 : ''}</span>
                      <span className="exercicio-info">
                        <span className="exercicio-nome">{ex.nome}</span>
                        <span className="exercicio-detalhe">
                          {ultima
                            ? `${formatarData(ultima.data)}: ${resumirSeries(ultima.series)}`
                            : `${ex.series} × ${ex.repMin}–${ex.repMax} reps`}
                        </span>
                      </span>
                    </button>
                    {ex.meu && (
                      <button className="remover" onClick={() => removerExercicio(ex.id)} aria-label={`Remover ${ex.nome}`}>
                        ×
                      </button>
                    )}
                  </div>
                )
              })}
              <NovoExercicio onAdicionar={(nome) => adicionarExercicio(g.id, nome)} />
            </div>
          ))}
        </section>
      )}

      {escolhidos.length > 0 && (
        <div className="rodape">
          <button className="botao botao-principal" onClick={comecar}>
            Começar treino ({escolhidos.length})
          </button>
        </div>
      )}
    </div>
  )
}

// Campo para digitar um exercício que não está na lista
function NovoExercicio({ onAdicionar }) {
  const [nome, setNome] = useState('')

  function enviar(e) {
    e.preventDefault()
    const limpo = nome.trim()
    if (!limpo) return
    onAdicionar(limpo)
    setNome('')
  }

  return (
    <form className="novo-exercicio" onSubmit={enviar}>
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Digite outro exercício..."
        enterKeyHint="done"
      />
      <button className="botao" type="submit" disabled={!nome.trim()}>
        Adicionar
      </button>
    </form>
  )
}
