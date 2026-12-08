import { useState } from 'react'
import Contador from '../componentes/Contador'
import Descanso from '../componentes/Descanso'
import Corpo from '../componentes/Corpo'
import EditarSerie from '../componentes/EditarSerie'
import { grupos } from '../dados/exercicios'
import { useDescanso } from '../hooks/useDescanso'
import { useTelaLigada } from '../hooks/useTelaLigada'
import { recalcularExercicio } from '../logica/progressao'
import { prepararAudio } from '../alarme'
import { formatarData, formatarTempo, kg, resumirSeries } from '../formatar'

export default function Treino({ treino, setTreino, onFinalizar, onCancelar }) {
  const descanso = useDescanso()
  const [editando, setEditando] = useState(null) // número (índice) da série sendo corrigida
  useTelaLigada(true)

  const indice = treino.atual
  const ex = treino.exercicios[indice]
  const ehUltimoExercicio = indice === treino.exercicios.length - 1
  const concluido = ex.feitas.length >= ex.series

  function irPara(novoIndice) {
    setEditando(null)
    setTreino((t) => ({ ...t, atual: novoIndice }))
  }

  // Troca as séries do exercício atual e refaz as metas
  function atualizarSeries(series) {
    setTreino((t) => ({
      ...t,
      exercicios: t.exercicios.map((e, i) => (i === indice ? { ...e, ...recalcularExercicio(e, series) } : e)),
    }))
  }

  function registrar(peso, reps) {
    prepararAudio() // libera o som do alarme (exigência do iPhone)

    const series = [...ex.feitas, { peso, reps }]
    atualizarSeries(series)

    // Descansa depois da série (menos depois da última série do último exercício)
    const terminou = series.length >= ex.series
    if (!(terminou && ehUltimoExercicio)) descanso.iniciar(ex.descanso)
  }

  function corrigirSerie(peso, reps) {
    atualizarSeries(ex.feitas.map((s, i) => (i === editando ? { peso, reps } : s)))
    setEditando(null)
  }

  function apagarSerie() {
    atualizarSeries(ex.feitas.filter((_, i) => i !== editando))
    setEditando(null)
  }

  function serieExtra() {
    setTreino((t) => ({
      ...t,
      exercicios: t.exercicios.map((e, i) => (i === indice ? { ...e, series: e.series + 1 } : e)),
    }))
  }

  const ultimaSerie = ex.feitas[ex.feitas.length - 1]

  return (
    <div className="tela tela-treino">
      <header className="topo">
        <button className="link" onClick={onCancelar}>
          Cancelar
        </button>
        <span className="topo-contagem">
          {indice + 1} de {treino.exercicios.length}
        </span>
        <button className="link link-forte" onClick={onFinalizar}>
          Finalizar
        </button>
      </header>

      <section className="exercicio-cabecalho">
        {ex.grupo && (
          <Corpo
            destaque={[ex.grupo]}
            lado={grupos.find((g) => g.id === ex.grupo)?.lado}
            className="exercicio-corpo"
          />
        )}
        <h1>{ex.nome}</h1>
        <p className="exercicio-faixa">
          {ex.series} séries · {ex.repMin}–{ex.repMax} reps · descanso {formatarTempo(ex.descanso)}
        </p>
        {ex.ultima && (
          <p className="exercicio-ultima">
            Última vez ({formatarData(ex.ultima.data)}): {resumirSeries(ex.ultima.series)}
          </p>
        )}
      </section>

      {/* Recomendação antes de começar o exercício */}
      {ex.feitas.length === 0 && <p className={`aviso aviso-${ex.metaInicial.tipo}`}>{ex.metaInicial.texto}</p>}

      {/* Séries já feitas */}
      {ex.feitas.length > 0 && (
        <div>
          <ol className="series-feitas">
            {ex.feitas.map((s, i) => (
              <li key={i}>
                <button className={`serie serie-${s.tipo}`} onClick={() => setEditando(i)}>
                  <span className="serie-numero">{i + 1}</span>
                  <span>
                    {kg(s.peso)} × {s.reps}
                  </span>
                  <span className="serie-editar" aria-hidden="true">
                    ✎
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="dica dica-series">Errou? Toque numa série para corrigir.</p>
        </div>
      )}

      {ultimaSerie && !concluido && <p className={`aviso aviso-${ultimaSerie.tipo}`}>{ultimaSerie.texto}</p>}

      {concluido ? (
        <section className="cartao">
          <p className="cartao-titulo">Exercício concluído ✅</p>
          <p className={`aviso aviso-${ex.proximo.tipo}`}>
            <strong>Próximo treino:</strong> {ex.proximo.texto}
          </p>
          <div className="botoes-coluna">
            {ehUltimoExercicio ? (
              <button className="botao botao-principal" onClick={onFinalizar}>
                Finalizar treino
              </button>
            ) : (
              <button className="botao botao-principal" onClick={() => irPara(indice + 1)}>
                Próximo exercício →
              </button>
            )}
            <button className="botao" onClick={serieExtra}>
              + Série extra
            </button>
          </div>
        </section>
      ) : (
        // A key faz o formulário "renascer" com a nova meta a cada série
        <FormularioSerie
          key={`${indice}-${ex.feitas.length}-${ex.meta.peso}-${ex.meta.reps}`}
          ex={ex}
          onRegistrar={registrar}
        />
      )}

      <nav className="navegacao">
        <button className="link" disabled={indice === 0} onClick={() => irPara(indice - 1)}>
          ← Anterior
        </button>
        <button className="link" disabled={ehUltimoExercicio} onClick={() => irPara(indice + 1)}>
          Pular →
        </button>
      </nav>

      <Descanso descanso={descanso} />

      {editando !== null && ex.feitas[editando] && (
        <EditarSerie
          numero={editando + 1}
          serie={ex.feitas[editando]}
          onSalvar={corrigirSerie}
          onApagar={apagarSerie}
          onFechar={() => setEditando(null)}
        />
      )}
    </div>
  )
}

function FormularioSerie({ ex, onRegistrar }) {
  const [peso, setPeso] = useState(ex.meta.peso ?? '')
  const [reps, setReps] = useState(ex.meta.reps)
  const numeroSerie = ex.feitas.length + 1
  const podeRegistrar = peso !== '' && reps !== '' && Number(reps) > 0

  function enviar(e) {
    e.preventDefault()
    if (podeRegistrar) onRegistrar(Number(peso), Number(reps))
  }

  return (
    <form className="cartao" onSubmit={enviar} noValidate>
      <p className="cartao-titulo">
        Série {numeroSerie} de {ex.series}
      </p>
      <p className="meta">
        Meta: <strong>{ex.meta.peso != null ? kg(ex.meta.peso) : 'peso livre'}</strong> ×{' '}
        <strong>{ex.meta.reps} reps</strong>
      </p>

      <div className="contadores">
        <Contador rotulo="Peso" valor={peso} passo={1} onChange={setPeso} sufixo="kg" decimal />
        <Contador rotulo="Reps feitas" valor={reps} passo={1} onChange={setReps} />
      </div>

      <button className="botao botao-principal" type="submit" disabled={!podeRegistrar}>
        Registrar série
      </button>
    </form>
  )
}
