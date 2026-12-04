import { formatarDataLonga, resumirSeries } from '../formatar'

export default function Resumo({ sessao, onVoltar }) {
  const minutos = Math.round(sessao.duracao / 60000)
  const totalSeries = sessao.exercicios.reduce((soma, e) => soma + e.series.length, 0)

  return (
    <div className="tela">
      <header className="topo">
        <h1>Treino concluído 🎉</h1>
      </header>
      <p className="dica">{formatarDataLonga(sessao.data)}</p>

      <div className="estatisticas">
        <div>
          <strong>{minutos}</strong>
          <span>minutos</span>
        </div>
        <div>
          <strong>{sessao.exercicios.length}</strong>
          <span>exercícios</span>
        </div>
        <div>
          <strong>{totalSeries}</strong>
          <span>séries</span>
        </div>
      </div>

      {sessao.exercicios.length === 0 && <p className="dica">Nenhuma série registrada, nada foi salvo.</p>}

      {sessao.exercicios.map((e) => (
        <section key={e.id} className="cartao">
          <p className="cartao-titulo">{e.nome}</p>
          <p className="exercicio-detalhe">{resumirSeries(e.series)}</p>
          {e.proximo && (
            <p className={`aviso aviso-${e.proximo.tipo}`}>
              <strong>Próximo treino:</strong> {e.proximo.texto}
            </p>
          )}
        </section>
      ))}

      <div className="rodape">
        <button className="botao botao-principal" onClick={onVoltar}>
          Voltar ao início
        </button>
      </div>
    </div>
  )
}
