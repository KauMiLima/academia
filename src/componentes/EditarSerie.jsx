import { useState } from 'react'
import Contador from './Contador'

// Painel que sobe de baixo para corrigir ou apagar uma série.
// Sem onApagar (série nova), o botão de apagar não aparece.
export default function EditarSerie({ numero, serie, titulo, onSalvar, onApagar, onFechar }) {
  const [peso, setPeso] = useState(serie.peso)
  const [reps, setReps] = useState(serie.reps)
  const semPeso = serie.peso === 0
  const podeSalvar = (semPeso || peso !== '') && reps !== '' && Number(reps) > 0

  function salvar(e) {
    e.preventDefault()
    if (podeSalvar) onSalvar(Number(peso), Number(reps))
  }

  function apagar() {
    if (confirm(`Apagar a série ${numero}?`)) onApagar()
  }

  return (
    <div className="folha-fundo" onClick={onFechar}>
      {/* stopPropagation: tocar dentro do painel não fecha ele */}
      <form className="folha" onClick={(e) => e.stopPropagation()} onSubmit={salvar} noValidate>
        <p className="cartao-titulo">{titulo ?? `Corrigir série ${numero}`}</p>

        <div className="contadores">
          {!semPeso && <Contador rotulo="Peso" valor={peso} passo={1} onChange={setPeso} sufixo="kg" decimal />}
          <Contador rotulo="Reps feitas" valor={reps} passo={1} onChange={setReps} />
        </div>

        <button className="botao botao-principal" type="submit" disabled={!podeSalvar}>
          Salvar
        </button>
        <div className={onApagar ? 'folha-botoes' : 'botoes-coluna'}>
          {onApagar && (
            <button className="botao botao-perigo" type="button" onClick={apagar}>
              Apagar série
            </button>
          )}
          <button className="botao" type="button" onClick={onFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
