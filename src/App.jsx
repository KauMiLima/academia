import './App.css'
import './design.css'
import { useEffect, useState } from 'react'
import Inicio from './telas/Inicio'
import Treino from './telas/Treino'
import Resumo from './telas/Resumo'
import Historico from './telas/Historico'
import Evolucao from './telas/Evolucao'
import Nivel from './telas/Nivel'
import BarraAbas, { ABAS } from './componentes/BarraAbas'
import { gravarTreinoAtual, lerTreinoAtual, salvarSessao } from './armazenamento'
import { proximoTreino } from './logica/progressao'
import { prepararExercicio } from './logica/prepararExercicio'

export default function App() {
  // Se o app fechou no meio do treino, continua de onde parou
  const [treino, setTreino] = useState(lerTreinoAtual)
  const [tela, setTela] = useState(() => (lerTreinoAtual() ? 'treino' : 'inicio'))
  const [sessaoFinalizada, setSessaoFinalizada] = useState(null)
  const [abasEscondidas, setAbasEscondidas] = useState(false) // ex.: editando um treino do histórico
  const [versaoDados, setVersaoDados] = useState(0) // muda quando chegam dados da nuvem

  useEffect(() => {
    const recarregar = () => setVersaoDados((v) => v + 1)
    window.addEventListener('academia:dados-atualizados', recarregar)
    return () => window.removeEventListener('academia:dados-atualizados', recarregar)
  }, [])

  // Salva o treino em andamento a cada mudança
  useEffect(() => {
    gravarTreinoAtual(treino)
  }, [treino])

  function comecar(exercicios) {
    setTreino({
      inicio: Date.now(),
      atual: 0,
      exercicios: exercicios.map(prepararExercicio),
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

  // Telas com a barra de abas embaixo
  let pagina
  if (tela === 'nivel') pagina = <Nivel />
  else if (tela === 'evolucao') pagina = <Evolucao />
  else if (tela === 'historico') pagina = <Historico onEditando={setAbasEscondidas} />
  else
    pagina = (
      <Inicio
        onComecar={comecar}
        onHistorico={() => setTela('historico')}
        onNivel={() => setTela('nivel')}
      />
    )

  return (
    <div className={abasEscondidas ? '' : 'com-abas'}>
      {/* a key faz a animação de entrada rodar a cada troca de aba */}
      <div key={`${tela}-${versaoDados}`}>{pagina}</div>
      {!abasEscondidas && (
        <BarraAbas
          atual={ABAS.some((a) => a.id === tela) ? tela : 'inicio'}
          onTrocar={(aba) => {
            setTela(aba)
            window.scrollTo(0, 0)
          }}
        />
      )}
    </div>
  )
}
