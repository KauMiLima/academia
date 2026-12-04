// Campo numérico com botões − e + (mais fácil de usar com a mão suada 😅)
export default function Contador({ rotulo, valor, passo, onChange, sufixo, decimal = false }) {
  function mudar(delta) {
    const atual = Number(valor) || 0
    const novo = Math.max(0, Math.round((atual + delta) * 10) / 10)
    onChange(novo)
  }

  return (
    <label className="contador">
      <span className="contador-rotulo">{rotulo}</span>
      <div className="contador-linha">
        <button type="button" className="contador-botao" onClick={() => mudar(-passo)} aria-label={`Diminuir ${rotulo}`}>
          −
        </button>
        <div className="contador-campo">
          <input
            type="number"
            inputMode={decimal ? 'decimal' : 'numeric'}
            step={passo}
            min="0"
            value={valor}
            placeholder="0"
            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          />
          {sufixo && <span className="contador-sufixo">{sufixo}</span>}
        </div>
        <button type="button" className="contador-botao" onClick={() => mudar(passo)} aria-label={`Aumentar ${rotulo}`}>
          +
        </button>
      </div>
    </label>
  )
}
