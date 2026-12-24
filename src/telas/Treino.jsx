import { useState } from 'react'
import Contador from '../componentes/Contador'
import Descanso from '../componentes/Descanso'
import Corpo from '../componentes/Corpo'
import EditarSerie from '../componentes/EditarSerie'
import EditarCardio from '../componentes/EditarCardio'
import FormularioCardio from '../componentes/FormularioCardio'
import IconeCardio from '../componentes/IconeCardio'
import TrocarExercicio from '../componentes/TrocarExercicio'
import AjustesExercicio from '../componentes/AjustesExercicio'
import Aquecimento from '../componentes/Aquecimento'
import Anilhas from '../componentes/Anilhas'
import { usaBarra } from '../logica/anilhas'
import { DESCANSO_AQUECIMENTO, seriesDeAquecimento } from '../logica/aquecimento'
import { removerAjuste, salvarAjuste } from '../armazenamento'
import { prepararExercicio, reajustarExercicio } from '../logica/prepararExercicio'
import { acharExercicioPadrao } from '../dados/exercicios'
import { grupos } from '../dados/exercicios'
import { useDescanso } from '../hooks/useDescanso'
import { useTelaLigada } from '../hooks/useTelaLigada'
import { recalcularExercicio } from '../logica/progressao'
import { prepararAudio } from '../alarme'
import { formatarData, formatarTempo, kg, resumirCardio, resumirSeries, textoSerie } from '../formatar'
import Icone from '../componentes/Icone'

export default function Treino({ treino, setTreino, onFinalizar, onCancelar }) {
  const descanso = useDescanso()
  const [editando, setEditando] = useState(null) // número (índice) da série sendo corrigida
  const [trocando, setTrocando] = useState(false)
  const [ajustando, setAjustando] = useState(false)
  useTelaLigada(true)

  const indice = treino.atual
  const ex = treino.exercicios[indice]
  const ehUltimoExercicio = indice === treino.exercicios.length - 1
  const concluido = ex.feitas.length >= ex.series
  const ehCardio = ex.tipo === 'tempo'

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

  // serie = { peso, reps } na musculação ou { tempo, intensidade, ... } no cardio
  function registrar(serie) {
    prepararAudio() // libera o som do alarme (exigência do iPhone)

    const series = [...ex.feitas, serie]
    atualizarSeries(series)

    // Descansa depois da série (menos depois da última série do último exercício e no cardio)
    const terminou = series.length >= ex.series
    if (ex.descanso > 0 && !(terminou && ehUltimoExercicio)) descanso.iniciar(ex.descanso)
  }

  function corrigirSerie(serie) {
    atualizarSeries(ex.feitas.map((s, i) => (i === editando ? serie : s)))
    setEditando(null)
  }

  function apagarSerie() {
    atualizarSeries(ex.feitas.filter((_, i) => i !== editando))
    setEditando(null)
  }

  // Troca o exercício atual por outro.
  // Sem séries feitas: o novo entra no lugar. Com séries: o atual fica e o novo entra logo depois.
  function trocarExercicio(escolhido) {
    const novo = prepararExercicio(escolhido)
    setTreino((t) => {
      const lista = [...t.exercicios]
      if (lista[indice].feitas.length === 0) {
        lista[indice] = novo
        return { ...t, exercicios: lista }
      }
      lista.splice(indice + 1, 0, novo)
      return { ...t, exercicios: lista, atual: indice + 1 }
    })
    setTrocando(false)
    setEditando(null)
  }

  // Ajustes da faixa: valem para hoje e para os próximos treinos
  function aplicarFaixa(valores) {
    setTreino((t) => ({
      ...t,
      exercicios: t.exercicios.map((e, i) => (i === indice ? reajustarExercicio(e, valores) : e)),
    }))
    setAjustando(false)
  }

  function salvarFaixa(valores) {
    salvarAjuste(ex.id, valores)
    aplicarFaixa({ ...valores, ajustado: true })
  }

  function voltarAoPadrao() {
    removerAjuste(ex.id)
    const padrao = acharExercicioPadrao(ex.id, ex)
    const campos = ['series', 'repMin', 'repMax', 'incremento', 'descanso', 'aquecimento', 'semPeso', 'tempoMin', 'tempoMax', 'passoTempo', 'passoIntensidade']
    aplicarFaixa({ ...Object.fromEntries(campos.filter((c) => c in padrao).map((c) => [c, padrao[c]])), ajustado: false })
  }

  // Você decide: ignora a redução e segue com a meta normal
  function recusarReducao() {
    const normal = ex.metaInicial.semReducao
    setTreino((t) => ({
      ...t,
      exercicios: t.exercicios.map((e, i) => (i === indice ? { ...e, metaInicial: normal, meta: normal } : e)),
    }))
  }

  // ---------- Aquecimento ----------
  const aquecimento = seriesDeAquecimento(ex)
  const aquecimentoFeito = ex.aquecimentoFeito ?? []
  const mostrarAquecimento = aquecimento.length > 0 && ex.feitas.length === 0 && !ex.aquecimentoPulado

  function mudarAquecimento(mudanca) {
    setTreino((t) => ({
      ...t,
      exercicios: t.exercicios.map((e, i) => (i === indice ? { ...e, ...mudanca } : e)),
    }))
  }

  function marcarAquecimento(i) {
    prepararAudio()
    const jaFeita = aquecimentoFeito.includes(i)
    const lista = jaFeita ? aquecimentoFeito.filter((x) => x !== i) : [...aquecimentoFeito, i]
    mudarAquecimento({ aquecimentoFeito: lista })
    if (!jaFeita) descanso.iniciar(DESCANSO_AQUECIMENTO) // descanso curto entre aquecimentos
  }

  function serieExtra() {
    setTreino((t) => ({
      ...t,
      exercicios: t.exercicios.map((e, i) => (i === indice ? { ...e, series: e.series + 1 } : e)),
    }))
  }

  const ultimaSerie = ex.feitas[ex.feitas.length - 1]

  return (
    <div className={`tela tela-treino ${descanso.ativo || descanso.tocando ? 'com-descanso' : ''}`}>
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
        {ex.grupo === 'cardio' && <IconeCardio className="exercicio-corpo" />}
        {ex.grupo && ex.grupo !== 'cardio' && (
          <Corpo
            destaque={[ex.grupo]}
            lado={grupos.find((g) => g.id === ex.grupo)?.lado}
            className="exercicio-corpo"
          />
        )}
        <h1>{ex.nome}</h1>
        <div className="exercicio-acoes">
          <button className="link trocar" onClick={() => setTrocando(true)}>
            <Icone nome="swap" /> Trocar exercício
          </button>
          <button className="link trocar" onClick={() => setAjustando(true)}>
            <Icone nome="sliders" /> Ajustar
          </button>
        </div>
        <p className="exercicio-faixa">
          {ehCardio
            ? `${ex.tempoMin}–${ex.tempoMax} min · depois sobe ${ex.intensidadeNome.toLowerCase()}`
            : `${ex.series} séries · ${ex.repMin}–${ex.repMax} reps${ex.semPeso ? ' · peso do corpo' : ''} · descanso ${formatarTempo(ex.descanso)}`}
        </p>
        {ex.ultima && (
          <p className="exercicio-ultima">
            Última vez ({formatarData(ex.ultima.data)}): {resumirSeries(ex.ultima.series)}
          </p>
        )}
      </section>

      {/* Recomendação antes de começar o exercício */}
      {ex.feitas.length === 0 && (
        <div className={`aviso aviso-${ex.metaInicial.tipo}`}>
          {ex.metaInicial.tipo === 'reducao' && (
            <p className="aviso-titulo">
              <Icone nome="trending-down" /> Redução de carga
            </p>
          )}
          <p>{ex.metaInicial.texto}</p>
          {ex.metaInicial.semReducao && (
            <button className="link link-forte" onClick={recusarReducao}>
              Prefiro manter {kg(ex.metaInicial.semReducao.peso)} hoje
            </button>
          )}
        </div>
      )}

      {mostrarAquecimento && (
        <Aquecimento
          series={aquecimento}
          feitas={aquecimentoFeito}
          onMarcar={marcarAquecimento}
          onPular={() => mudarAquecimento({ aquecimentoPulado: true })}
        />
      )}

      {/* Séries já feitas */}
      {ex.feitas.length > 0 && (
        <div>
          <ol className="series-feitas">
            {ex.feitas.map((s, i) => (
              <li key={i}>
                <button className={`serie serie-${s.tipo}`} onClick={() => setEditando(i)}>
                  <span className="serie-numero">{i + 1}</span>
                  <span>{ehCardio ? resumirCardio(s) : textoSerie(s)}</span>
                  <Icone nome="pencil" className="serie-editar" />
                </button>
              </li>
            ))}
          </ol>
          <p className="dica dica-series">Errou? Toque {ehCardio ? 'no registro' : 'numa série'} para corrigir.</p>
        </div>
      )}

      {ultimaSerie && !concluido && <p className={`aviso aviso-${ultimaSerie.tipo}`}>{ultimaSerie.texto}</p>}

      {concluido ? (
        <section className="cartao">
          <p className="cartao-titulo titulo-icone">
            <Icone nome="check-circle" className="icone-destaque" /> Exercício concluído
          </p>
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
                Próximo exercício <Icone nome="arrow-right" />
              </button>
            )}
            {!ehCardio && (
              <button className="botao" onClick={serieExtra}>
                + Série extra
              </button>
            )}
          </div>
        </section>
      ) : ehCardio ? (
        <FormularioCardio key={`${indice}-${ex.feitas.length}`} ex={ex} onRegistrar={registrar} />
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
          <Icone nome="arrow-left" /> Exercício anterior
        </button>
        <button className="link" disabled={ehUltimoExercicio} onClick={() => irPara(indice + 1)}>
          Próximo exercício <Icone nome="arrow-right" />
        </button>
      </nav>

      <Descanso descanso={descanso} />

      {ajustando && (
        <AjustesExercicio
          ex={ex}
          padrao={ex.ajustado}
          onSalvar={salvarFaixa}
          onPadrao={voltarAoPadrao}
          onFechar={() => setAjustando(false)}
        />
      )}

      {trocando && (
        <TrocarExercicio
          atual={ex}
          idsNoTreino={treino.exercicios.map((e) => e.id)}
          aviso={
            ex.feitas.length > 0
              ? 'As séries que você já fez nele ficam salvas. O novo exercício entra logo depois.'
              : null
          }
          onEscolher={trocarExercicio}
          onFechar={() => setTrocando(false)}
        />
      )}

      {editando !== null && ex.feitas[editando] && ehCardio && (
        <EditarCardio
          ex={ex}
          serie={ex.feitas[editando]}
          onSalvar={corrigirSerie}
          onApagar={apagarSerie}
          onFechar={() => setEditando(null)}
        />
      )}

      {editando !== null && ex.feitas[editando] && !ehCardio && (
        <EditarSerie
          numero={editando + 1}
          serie={ex.feitas[editando]}
          onSalvar={(peso, reps) => corrigirSerie({ peso, reps })}
          onApagar={apagarSerie}
          onFechar={() => setEditando(null)}
        />
      )}
    </div>
  )
}

function FormularioSerie({ ex, onRegistrar }) {
  const [peso, setPeso] = useState(ex.meta.peso ?? '')
  const [versaoPeso, setVersaoPeso] = useState(0) // atualiza o campo quando a calculadora muda o peso
  const [reps, setReps] = useState(ex.meta.reps)
  const [vendoAnilhas, setVendoAnilhas] = useState(false)
  const numeroSerie = ex.feitas.length + 1
  const podeRegistrar = (ex.semPeso || peso !== '') && reps !== '' && Number(reps) > 0

  function enviar(e) {
    e.preventDefault()
    if (podeRegistrar) onRegistrar({ peso: ex.semPeso ? 0 : Number(peso), reps: Number(reps) })
  }

  return (
    <form className="cartao" onSubmit={enviar} noValidate>
      <p className="cartao-titulo">
        Série {numeroSerie} de {ex.series}
      </p>
      <p className="meta">
        Meta: <strong>{ex.semPeso ? 'peso do corpo' : ex.meta.peso != null ? kg(ex.meta.peso) : 'peso livre'}</strong> ×{' '}
        <strong>{ex.meta.reps} reps</strong>
      </p>

      <div className="contadores">
        {!ex.semPeso && (
          <Contador key={versaoPeso} rotulo="Peso" valor={peso} passo={1} onChange={setPeso} sufixo="kg" decimal />
        )}
        <Contador rotulo="Reps feitas" valor={reps} passo={1} onChange={setReps} />
      </div>

      {usaBarra(ex) && !ex.semPeso && (
        <button type="button" className="link link-forte" onClick={() => setVendoAnilhas(true)}>
          <Icone nome="dumbbell" /> Quais anilhas colocar?
        </button>
      )}

      {vendoAnilhas && (
        <Anilhas
          pesoInicial={Number(peso) || ex.meta.peso}
          onUsar={(novo) => {
            setPeso(novo)
            setVersaoPeso((v) => v + 1)
            setVendoAnilhas(false)
          }}
          onFechar={() => setVendoAnilhas(false)}
        />
      )}

      <button className="botao botao-principal" type="submit" disabled={!podeRegistrar}>
        Registrar série
      </button>
    </form>
  )
}
