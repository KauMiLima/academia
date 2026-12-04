import { formatarTempo } from '../formatar'

// Painel do descanso que aparece embaixo da tela
export default function Descanso({ descanso }) {
  if (descanso.tocando) {
    return (
      <div className="descanso descanso-fim" role="alert">
        <p className="descanso-titulo">Descanso acabou!</p>
        <p className="descanso-sub">Bora pra próxima série 💪</p>
        <button className="botao botao-principal" onClick={descanso.parar}>
          Parar alarme
        </button>
      </div>
    )
  }

  if (!descanso.ativo) return null

  const progresso = descanso.total ? 1 - descanso.restante / descanso.total : 0

  return (
    <div className="descanso">
      <p className="descanso-sub">Descansando</p>
      <p className="descanso-tempo">{formatarTempo(descanso.restante)}</p>
      <div className="descanso-barra">
        <div style={{ transform: `scaleX(${progresso})` }} />
      </div>
      <div className="descanso-botoes">
        <button className="botao" onClick={() => descanso.somar(15)}>
          +15s
        </button>
        <button className="botao" onClick={descanso.parar}>
          Pular
        </button>
      </div>
    </div>
  )
}
