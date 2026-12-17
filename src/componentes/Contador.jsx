import { useState } from 'react'
import Icone from './Icone'

// "22,5" -> 22.5  |  "" -> ""
function lerNumero(texto) {
  const limpo = texto.replace(',', '.').trim()
  if (limpo === '' || limpo === '.') return ''
  const n = Number(limpo)
  return Number.isNaN(n) ? '' : n
}

// 22.5 -> "22,5"
const mostrar = (n) => (n === '' || n == null ? '' : String(n).replace('.', ','))

// Campo numérico com botões de menos e mais (mais fácil de usar com a mão suada)
// Dá pra digitar qualquer valor (ex.: 22,5); os botões andam de "passo" em "passo".
export default function Contador({ rotulo, valor, passo, onChange, sufixo, decimal = false }) {
  // Guardamos o texto digitado para não "comer" a vírgula enquanto você digita
  const [texto, setTexto] = useState(mostrar(valor))

  function digitar(e) {
    const permitido = decimal ? /^[0-9]*[.,]?[0-9]*$/ : /^[0-9]*$/
    if (!permitido.test(e.target.value)) return
    setTexto(e.target.value)
    onChange(lerNumero(e.target.value))
  }

  function mudar(delta) {
    const atual = Number(lerNumero(texto)) || 0
    const novo = Math.max(0, Math.round((atual + delta) * 100) / 100)
    setTexto(mostrar(novo))
    onChange(novo)
  }

  return (
    <label className="contador">
      <span className="contador-rotulo">{rotulo}</span>
      <div className="contador-linha">
        <button type="button" className="contador-botao" onClick={() => mudar(-passo)} aria-label={`Diminuir ${rotulo}`}>
          <Icone nome="minus" />
        </button>
        <div className="contador-campo">
          <input
            type="text"
            inputMode={decimal ? 'decimal' : 'numeric'}
            value={texto}
            placeholder="0"
            onChange={digitar}
            onFocus={(e) => e.target.select()}
          />
          {sufixo && <span className="contador-sufixo">{sufixo}</span>}
        </div>
        <button type="button" className="contador-botao" onClick={() => mudar(passo)} aria-label={`Aumentar ${rotulo}`}>
          <Icone nome="plus" />
        </button>
      </div>
    </label>
  )
}
