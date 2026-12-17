import { useState } from 'react'
import { lerHistorico } from '../armazenamento'
import { formatarDataLonga, resumirSeries } from '../formatar'
import Backup from '../componentes/Backup'
import EditarTreino from './EditarTreino'
import Icone from '../componentes/Icone'

export default function Historico({ onVoltar }) {
  const [sessoes, setSessoes] = useState(lerHistorico)
  const [editando, setEditando] = useState(null) // treino sendo corrigido

  if (editando) {
    return (
      <EditarTreino
        sessao={editando}
        onFechar={(salvou) => {
          if (salvou) setSessoes(lerHistorico())
          setEditando(null)
        }}
      />
    )
  }

  return (
    <div className="tela">
      <header className="topo">
        <button className="link" onClick={onVoltar}>
          <Icone nome="arrow-left" /> Voltar
        </button>
        <h1 className="topo-titulo">Histórico</h1>
        <span />
      </header>

      <Backup onRestaurado={() => setSessoes(lerHistorico())} />

      {sessoes.length === 0 && <p className="dica">Nenhum treino salvo ainda.</p>}

      {sessoes.map((sessao) => (
        <section key={sessao.data} className="cartao">
          <div className="editar-cabecalho">
            <p className="cartao-titulo">{formatarDataLonga(sessao.data)}</p>
            <button className="link link-forte" onClick={() => setEditando(sessao)}>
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
