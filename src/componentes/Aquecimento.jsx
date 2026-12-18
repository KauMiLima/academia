import Icone from './Icone'
import { kg } from '../formatar'

// Cartão com as séries de aquecimento: toque para marcar como feita
export default function Aquecimento({ series, feitas, onMarcar, onPular }) {
  const todas = feitas.length >= series.length

  if (todas) {
    return (
      <p className="aviso aviso-reps aquecimento-ok">
        <Icone nome="check-circle" /> Aquecimento feito. Agora as séries que valem!
      </p>
    )
  }

  return (
    <section className="cartao aquecimento">
      <div className="editar-cabecalho">
        <p className="cartao-titulo titulo-icone">
          <Icone nome="flame" className="icone-destaque" /> Aquecimento
        </p>
        <button className="link" onClick={onPular}>
          Pular
        </button>
      </div>
      <p className="dica">Leve, sem cansar. Não conta para a progressão.</p>
      <ul className="aquecimento-lista">
        {series.map((s, i) => {
          const feita = feitas.includes(i)
          return (
            <li key={i}>
              <button className={`aquecimento-item ${feita ? 'aquecimento-feito' : ''}`} onClick={() => onMarcar(i)}>
                <span className="desafio-check">{feita && <Icone nome="check" />}</span>
                <span>
                  {kg(s.peso)} × {s.reps}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
