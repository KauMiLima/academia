import { useState } from 'react'
import { grupos, faixaCardio, faixaPadrao } from '../dados/exercicios'
import {
  apagarTreinoSalvo,
  lerMeusExercicios,
  lerTreinosSalvos,
  removerMeuExercicio,
  salvarMeuExercicio,
  salvarTreinoSalvo,
  comAjustes,
  lerHistorico,
  removerAjuste,
  salvarAjuste,
  ultimaVez,
} from '../armazenamento'
import { formatarData, resumirSeries } from '../formatar'
import { ultimoBackup } from '../backup'
import Corpo from '../componentes/Corpo'
import IconeCardio from '../componentes/IconeCardio'
import CartaoNivel from '../componentes/CartaoNivel'
import NomeTreino from '../componentes/NomeTreino'
import AjustesExercicio from '../componentes/AjustesExercicio'
import Icone from '../componentes/Icone'

export default function Inicio({ onComecar, onHistorico, onEvolucao, onNivel }) {
  const [gruposEscolhidos, setGruposEscolhidos] = useState([])
  // Guardamos os ids na ordem em que você tocou: essa vira a ordem do treino
  const [escolhidos, setEscolhidos] = useState([])
  const [meusExercicios, setMeusExercicios] = useState(lerMeusExercicios)
  const [treinosSalvos, setTreinosSalvos] = useState(lerTreinosSalvos)
  const [editandoTreino, setEditandoTreino] = useState(null) // treino salvo sendo editado
  const [pedindoNome, setPedindoNome] = useState(false)
  const [ajustando, setAjustando] = useState(null) // exercício com o painel de ajustes aberto
  const [, setVersaoAjustes] = useState(0) // força redesenhar depois de salvar um ajuste

  // Exercícios de um grupo = os da lista + os que você digitou
  const exerciciosDoGrupo = (grupoId) =>
    [
      ...grupos.find((g) => g.id === grupoId).exercicios.map((e) => ({ ...e, grupo: grupoId })),
      ...meusExercicios.filter((e) => e.grupo === grupoId),
    ].map(comAjustes)

  function salvarFaixa(valores) {
    salvarAjuste(ajustando.id, valores)
    setAjustando(null)
    setVersaoAjustes((v) => v + 1)
  }

  function voltarAoPadrao() {
    removerAjuste(ajustando.id)
    setAjustando(null)
    setVersaoAjustes((v) => v + 1)
  }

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
    const faixa = grupoId === 'cardio' ? faixaCardio : faixaPadrao
    const novo = { id: `meu-${Date.now()}`, nome, grupo: grupoId, meu: true, ...faixa }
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

  // Acha um exercício pelo id (da lista ou digitado por você)
  function acharExercicio(id) {
    return grupos.flatMap((g) => exerciciosDoGrupo(g.id)).find((e) => e.id === id)
  }

  function comecar() {
    onComecar(escolhidos.map(acharExercicio).filter(Boolean))
  }

  // ---------- Treinos salvos ----------

  function comecarTreinoSalvo(treino) {
    const exercicios = treino.exercicios.map(acharExercicio).filter(Boolean)
    if (exercicios.length === 0) return alert('Esse treino não tem mais exercícios.')
    onComecar(exercicios)
  }

  // Carrega o treino salvo na seleção para você mudar
  function editarTreinoSalvo(treino) {
    const exercicios = treino.exercicios.map(acharExercicio).filter(Boolean)
    setGruposEscolhidos([...new Set(exercicios.map((e) => e.grupo))])
    setEscolhidos(exercicios.map((e) => e.id))
    setEditandoTreino(treino)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelarEdicao() {
    setEditandoTreino(null)
    setGruposEscolhidos([])
    setEscolhidos([])
  }

  function apagar(treino) {
    if (!confirm(`Apagar o treino "${treino.nome}"?`)) return
    apagarTreinoSalvo(treino.id)
    setTreinosSalvos(lerTreinosSalvos())
  }

  function salvarComNome(nome) {
    const treino = { id: editandoTreino?.id ?? `treino-${Date.now()}`, nome, exercicios: escolhidos }
    salvarTreinoSalvo(treino)
    setTreinosSalvos(lerTreinosSalvos())
    setPedindoNome(false)
    cancelarEdicao()
  }

  // Sugestão de nome: "Peito + Tríceps"
  const nomeSugerido =
    editandoTreino?.nome ??
    grupos
      .filter((g) => escolhidos.some((id) => acharExercicio(id)?.grupo === g.id))
      .map((g) => g.nome)
      .join(' + ')

  // Lembrete de backup: tem treino no histórico e faz mais de 7 dias sem backup
  const SETE_DIAS = 7 * 24 * 60 * 60 * 1000
  const ultimo = ultimoBackup()
  const lembrarBackup = lerHistorico().length > 0 && (!ultimo || Date.now() - ultimo > SETE_DIAS)

  const gruposVisiveis = grupos.filter((g) => gruposEscolhidos.includes(g.id))

  return (
    <div className="tela">
      <header className="topo">
        <h1>Treino de hoje</h1>
        <div className="topo-links">
          <button className="link" onClick={onEvolucao}>
            Evolução
          </button>
          <button className="link" onClick={onHistorico}>
            Histórico
          </button>
        </div>
      </header>

      {!editandoTreino && <CartaoNivel onAbrir={onNivel} />}

      {lembrarBackup && !editandoTreino && (
        <button className="aviso aviso-manter lembrete" onClick={onHistorico}>
          {ultimo ? 'Faz mais de uma semana sem backup.' : 'Você ainda não fez backup dos seus treinos.'}{' '}
          <strong>
            Fazer agora <Icone nome="arrow-right" />
          </strong>
        </button>
      )}

      {/* Treinos salvos: começa com um toque */}
      {!editandoTreino && treinosSalvos.length > 0 && (
        <section>
          <h2 className="secao-titulo">Meus treinos</h2>
          <div className="treinos-salvos">
            {treinosSalvos.map((t) => {
              const exercicios = t.exercicios.map(acharExercicio).filter(Boolean)
              const gruposDoTreino = [...new Set(exercicios.map((e) => e.grupo))]
              return (
                <div key={t.id} className="treino-salvo">
                  <button className="treino-salvo-principal" onClick={() => comecarTreinoSalvo(t)}>
                    <Corpo destaque={gruposDoTreino} className="treino-salvo-corpo" />
                    <span className="exercicio-info">
                      <span className="exercicio-nome">{t.nome}</span>
                      <span className="exercicio-detalhe">
                        {exercicios.length} {exercicios.length === 1 ? 'exercício' : 'exercícios'}
                      </span>
                    </span>
                    <span className="treino-salvo-play" aria-hidden="true">
                      <Icone nome="play" />
                    </span>
                  </button>
                  <div className="treino-salvo-acoes">
                    <button className="link" onClick={() => editarTreinoSalvo(t)}>
                      Editar
                    </button>
                    <button className="link link-perigo" onClick={() => apagar(t)}>
                      Apagar
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {editandoTreino && (
        <p className="aviso aviso-reps">
          Editando <strong>{editandoTreino.nome}</strong>. Mude os exercícios e toque em "Salvar alterações".
        </p>
      )}

      <section>
        <h2 className="secao-titulo">{treinosSalvos.length > 0 && !editandoTreino ? 'Ou monte um treino' : '1. O que vai treinar?'}</h2>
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
                {g.id === 'cardio' ? (
                  <IconeCardio />
                ) : (
                  <Corpo destaque={[g.id]} lado={g.lado} titulo={g.nome} />
                )}
                <span className="grupo-cartao-nome">{g.nome}</span>
                {ativo && (
                  <span className="grupo-cartao-check">
                    <Icone nome="check" />
                  </span>
                )}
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
                            : ex.tipo === 'tempo'
                              ? `${ex.tempoMin}–${ex.tempoMax} min`
                              : `${ex.series} × ${ex.repMin}–${ex.repMax} reps`}
                        </span>
                      </span>
                    </button>
                    <button
                      className={`remover ${ex.ajustado ? 'ajustado' : ''}`}
                      onClick={() => setAjustando(ex)}
                      aria-label={`Ajustar ${ex.nome}`}
                    >
                      <Icone nome="sliders" />
                    </button>
                    {ex.meu && (
                      <button className="remover" onClick={() => removerExercicio(ex.id)} aria-label={`Remover ${ex.nome}`}>
                        <Icone nome="x" />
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

      {editandoTreino ? (
        <div className="rodape">
          <div className="rodape-botoes">
            <button className="botao" onClick={cancelarEdicao}>
              Cancelar
            </button>
            <button className="botao botao-principal" disabled={escolhidos.length === 0} onClick={() => setPedindoNome(true)}>
              Salvar alterações
            </button>
          </div>
        </div>
      ) : (
        escolhidos.length > 0 && (
          <div className="rodape">
            <div className="rodape-botoes">
              <button className="botao" onClick={() => setPedindoNome(true)}>
                Salvar treino
              </button>
              <button className="botao botao-principal" onClick={comecar}>
                Começar ({escolhidos.length})
              </button>
            </div>
          </div>
        )
      )}

      {ajustando && (
        <AjustesExercicio
          ex={ajustando}
          padrao={ajustando.ajustado}
          onSalvar={salvarFaixa}
          onPadrao={voltarAoPadrao}
          onFechar={() => setAjustando(null)}
        />
      )}

      {pedindoNome && (
        <NomeTreino
          inicial={nomeSugerido}
          titulo={editandoTreino ? 'Nome do treino' : 'Salvar como treino'}
          onSalvar={salvarComNome}
          onFechar={() => setPedindoNome(false)}
        />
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
