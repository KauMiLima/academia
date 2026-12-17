import { useState } from 'react'
import { apagarSessao, lerMeusExercicios, substituirSessao } from '../armazenamento'
import { grupos } from '../dados/exercicios'
import { grupoDoExercicio } from '../logica/estatisticas'
import { formatarDataLonga, kg, resumirCardio } from '../formatar'
import EditarSerie from '../componentes/EditarSerie'
import EditarCardio from '../componentes/EditarCardio'
import TrocarExercicio from '../componentes/TrocarExercicio'
import Icone from '../componentes/Icone'

// Acha a definição do exercício (para saber grupo, tipo, passos...)
function definicao(id, meus) {
  for (const g of grupos) {
    const ex = g.exercicios.find((e) => e.id === id)
    if (ex) return { ...ex, grupo: g.id }
  }
  return meus.find((e) => e.id === id) ?? null
}

// Corrige um treino que já foi finalizado: troca exercício, corrige, adiciona ou apaga séries.
// As mudanças só valem ao tocar em "Salvar".
export default function EditarTreino({ sessao, onFechar }) {
  const meus = lerMeusExercicios()
  const [exercicios, setExercicios] = useState(sessao.exercicios)
  const [trocando, setTrocando] = useState(null) // índice do exercício
  const [editando, setEditando] = useState(null) // { ex: índice, serie: índice ou 'nova' }

  const mudou = JSON.stringify(exercicios) !== JSON.stringify(sessao.exercicios)

  function mudarExercicio(i, mudanca) {
    setExercicios((lista) => lista.map((e, j) => (j === i ? { ...e, ...mudanca(e) } : e)))
  }

  function trocar(escolhido) {
    mudarExercicio(trocando, () => ({ id: escolhido.id, nome: escolhido.nome, proximo: null }))
    setTrocando(null)
  }

  function apagarExercicio(i) {
    if (!confirm(`Tirar "${exercicios[i].nome}" deste treino?`)) return
    setExercicios((lista) => lista.filter((_, j) => j !== i))
  }

  function salvarSerie(nova) {
    const { ex, serie } = editando
    mudarExercicio(ex, (e) => ({
      series: serie === 'nova' ? [...e.series, nova] : e.series.map((s, j) => (j === serie ? nova : s)),
    }))
    setEditando(null)
  }

  function apagarSerie() {
    const { ex, serie } = editando
    mudarExercicio(ex, (e) => ({ series: e.series.filter((_, j) => j !== serie) }))
    setEditando(null)
  }

  function salvar() {
    const restantes = exercicios.filter((e) => e.series.length > 0)
    if (restantes.length === 0) {
      if (!confirm('Não sobrou nenhuma série. Apagar o treino inteiro?')) return
      apagarSessao(sessao.data)
    } else {
      substituirSessao(sessao.data, { ...sessao, exercicios: restantes })
    }
    onFechar(true)
  }

  function apagarTreino() {
    if (!confirm('Apagar este treino do histórico? Não dá para desfazer.')) return
    apagarSessao(sessao.data)
    onFechar(true)
  }

  function cancelar() {
    if (mudou && !confirm('Descartar as mudanças?')) return
    onFechar(false)
  }

  // Dados para os painéis
  const exTrocando = trocando !== null ? exercicios[trocando] : null
  const exEditando = editando ? exercicios[editando.ex] : null
  const serieEditando =
    editando && (editando.serie === 'nova' ? exEditando.series[exEditando.series.length - 1] : exEditando.series[editando.serie])
  const ehCardio = (e) => e.series[0]?.tempo != null

  return (
    <div className="tela">
      <header className="topo">
        <button className="link" onClick={cancelar}>
          Cancelar
        </button>
        <h1 className="topo-titulo">Editar treino</h1>
        <button className="link link-forte" onClick={salvar} disabled={!mudou}>
          Salvar
        </button>
      </header>
      <p className="dica">{formatarDataLonga(sessao.data)}</p>

      {exercicios.map((e, i) => (
        <section key={`${e.id}-${i}`} className="cartao">
          <div className="editar-cabecalho">
            <p className="cartao-titulo">{e.nome}</p>
            <div className="editar-acoes">
              <button className="link trocar" onClick={() => setTrocando(i)}>
                <Icone nome="swap" /> Trocar
              </button>
              <button className="link link-perigo" onClick={() => apagarExercicio(i)}>
                Tirar
              </button>
            </div>
          </div>

          {e.series.length === 0 ? (
            <p className="exercicio-detalhe">Sem séries. Esse exercício sai do treino ao salvar.</p>
          ) : (
            <ol className="series-feitas">
              {e.series.map((s, j) => (
                <li key={j}>
                  <button className="serie" onClick={() => setEditando({ ex: i, serie: j })}>
                    <span className="serie-numero">{j + 1}</span>
                    <span>{ehCardio(e) ? resumirCardio(s) : `${kg(s.peso)} × ${s.reps}`}</span>
                    <Icone nome="pencil" className="serie-editar" />
                  </button>
                </li>
              ))}
            </ol>
          )}

          {!ehCardio(e) && e.series.length > 0 && (
            <button className="botao" onClick={() => setEditando({ ex: i, serie: 'nova' })}>
              + Adicionar série
            </button>
          )}
        </section>
      ))}

      <button className="botao botao-perigo" onClick={apagarTreino}>
        Apagar treino inteiro
      </button>

      {exTrocando && (
        <TrocarExercicio
          atual={{
            ...exTrocando,
            grupo: grupoDoExercicio(exTrocando.id, meus),
            tipo: ehCardio(exTrocando) ? 'tempo' : 'carga',
          }}
          idsNoTreino={exercicios.map((e) => e.id)}
          aviso="As séries continuam as mesmas, só muda o nome do exercício."
          onEscolher={trocar}
          onFechar={() => setTrocando(null)}
        />
      )}

      {editando && !ehCardio(exEditando) && (
        <EditarSerie
          numero={editando.serie === 'nova' ? exEditando.series.length + 1 : editando.serie + 1}
          titulo={editando.serie === 'nova' ? 'Nova série' : undefined}
          serie={serieEditando}
          onSalvar={(peso, reps) => salvarSerie({ peso, reps })}
          onApagar={editando.serie === 'nova' ? undefined : apagarSerie}
          onFechar={() => setEditando(null)}
        />
      )}

      {editando && ehCardio(exEditando) && (
        <EditarCardio
          ex={{
            intensidadeNome: serieEditando.intensidadeNome,
            unidade: serieEditando.unidade,
            passoIntensidade: definicao(exEditando.id, meus)?.passoIntensidade ?? 1,
          }}
          serie={serieEditando}
          onSalvar={salvarSerie}
          onApagar={apagarSerie}
          onFechar={() => setEditando(null)}
        />
      )}
    </div>
  )
}
