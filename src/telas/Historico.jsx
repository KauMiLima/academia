import { useState } from 'react'
import { lerHistorico } from '../armazenamento'
import { formatarDataLonga, resumirSeries } from '../formatar'
import Backup from '../componentes/Backup'
import EscolherSom from '../componentes/EscolherSom'
import ContaNuvem from '../componentes/ContaNuvem'
import EditarTreino from './EditarTreino'

// onEditando: avisa o App para esconder as abas enquanto edita um treino
export default function Historico({ onEditando = () => {} }) {
  const [sessoes, setSessoes] = useState(lerHistorico)
  const [editando, setEditando] = useState(null) // treino sendo corrigido

  if (editando) {
    return (
      <EditarTreino
        sessao={editando}
        onFechar={(salvou) => {
          if (salvou) setSessoes(lerHistorico())
          setEditando(null)
          onEditando(false)
        }}
      />
    )
  }

  return (
    <div className="tela">
      <header className="topo topo-aba">
        <h1>Histórico</h1>
      </header>

      <ContaNuvem />
      <Backup onRestaurado={() => setSessoes(lerHistorico())} />
      <EscolherSom />

      {sessoes.length === 0 && <p className="dica">Nenhum treino salvo ainda.</p>}

      {sessoes.map((sessao) => (
        <section key={sessao.data} className="cartao">
          <div className="editar-cabecalho">
            <p className="cartao-titulo">{formatarDataLonga(sessao.data)}</p>
            <button
              className="link link-forte"
              onClick={() => {
                setEditando(sessao)
                onEditando(true)
              }}
            >
              Editar
            </button>
          </div>
          <ul className="historico-lista">
            {sessao.exercicios.map((e) => (
              <li key={e.id}>
                <span className="exercicio-nome">{e.nome}</span>
                <span className="exercicio-detalhe">{resumirSeries(e.series)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
