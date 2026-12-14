import './App.css'
import { useEffect, useState } from 'react'
import Inicio from './telas/Inicio'
import Treino from './telas/Treino'
import Resumo from './telas/Resumo'
import Historico from './telas/Historico'
import Evolucao from './telas/Evolucao'
import Nivel from './telas/Nivel'
import { gravarTreinoAtual, lerTreinoAtual, salvarSessao, ultimaVez } from './armazenamento'
import { metaInicial, proximoTreino } from './logica/progressao'

export default function App() {
  // Se o app fechou no meio do treino, continua de onde parou
  const [treino, setTreino] = useState(lerTreinoAtual)
  const [tela, setTela] = useState(() => (lerTreinoAtual() ? 'treino' : 'inicio'))
  const [sessaoFinalizada, setSessaoFinalizada] = useState(null)

  // Salva o treino em andamento a cada mudança
  useEffect(() => {
    gravarTreinoAtual(treino)
  }, [treino])

  function comecar(exercicios) {
    setTreino({
      inicio: Date.now(),
      atual: 0,
      exercicios: exercicios.map((ex) => {
        const ultima = ultimaVez(ex.id)
        const meta = metaInicial(ex, ultima)
        return { ...ex, ultima, metaInicial: meta, meta, feitas: [], proximo: null }
      }),
    })
    setTela('treino')
  }

  function finalizar() {
    const feitos = treino.exercicios.filter((e) => e.feitas.length > 0)
    if (feitos.length < treino.exercicios.length && !confirm('Alguns exercícios não foram feitos. Finalizar mesmo assim?')) {
      return
    }
    const sessao = {
      data: Date.now(),
      duracao: Date.now() - treino.inicio,
      exercicios: feitos.map((e) => ({
        id: e.id,
        nome: e.nome,
        series: e.feitas,
        proximo: e.proximo ?? proximoTreino(e, e.feitas),
      })),
    }
    if (sessao.exercicios.length > 0) salvarSessao(sessao)
    setSessaoFinalizada(sessao)
    setTreino(null)
    setTela('resumo')
  }

  function cancelar() {
    if (!confirm('Cancelar o treino? As séries de hoje não serão salvas.')) return
    setTreino(null)
    setTela('inicio')
  }

  if (tela === 'treino' && treino) {
    return <Treino treino={treino} setTreino={setTreino} onFinalizar={finalizar} onCancelar={cancelar} />
  }
  if (tela === 'resumo' && sessaoFinalizada) {
    return <Resumo sessao={sessaoFinalizada} onVoltar={() => setTela('inicio')} />
  }
  if (tela === 'nivel') {
    return <Nivel onVoltar={() => setTela('inicio')} />
  }
  if (tela === 'evolucao') {
    return <Evolucao onVoltar={() => setTela('inicio')} />
  }
  if (tela === 'historico') {
    return <Historico onVoltar={() => setTela('inicio')} />
  }
  return <Inicio
      onComecar={comecar}
      onHistorico={() => setTela('historico')}
      onEvolucao={() => setTela('evolucao')}
      onNivel={() => setTela('nivel')}
    />
}
