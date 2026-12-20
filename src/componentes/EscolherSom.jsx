import { useState } from 'react'
import { SONS_ALARME, escolherSom, ouvirSom, somEscolhido } from '../alarme'
import Icone from './Icone'

// Cartão para escolher o som do alarme do descanso
export default function EscolherSom() {
  const [atual, setAtual] = useState(somEscolhido)

  function escolher(id) {
    escolherSom(id)
    setAtual(id)
    ouvirSom(id)
  }

  return (
    <section className="cartao">
      <p className="cartao-titulo titulo-icone">
        <Icone nome="bell" className="icone-destaque" /> Som do alarme
      </p>
      <ul className="sons">
        {SONS_ALARME.map((s) => (
          <li key={s.id}>
            <button className={`som ${s.id === atual ? 'som-ativo' : ''}`} onClick={() => escolher(s.id)}>
              <span className="desafio-check">{s.id === atual && <Icone nome="check" />}</span>
              <span className="som-nome">{s.nome}</span>
              <span className="som-ouvir">
                <Icone nome="play" /> Ouvir
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="dica">
        Com a tela bloqueada, o aviso chega como notificação e usa o som de notificação do celular.
      </p>
    </section>
  )
}
