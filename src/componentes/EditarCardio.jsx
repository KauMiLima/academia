import { useState } from 'react'
import Contador from './Contador'

// Igual ao EditarSerie, mas com os campos do cardio
export default function EditarCardio({ ex, serie, onSalvar, onApagar, onFechar }) {
  const [tempo, setTempo] = useState(serie.tempo)
  const [intensidade, setIntensidade] = useState(serie.intensidade)
  const [distancia, setDistancia] = useState(serie.distancia ?? '')
  const podeSalvar = Number(tempo) > 0 && intensidade !== ''

  function salvar(e) {
    e.preventDefault()
    if (!podeSalvar) return
    onSalvar({
      ...serie,
      tempo: Number(tempo),
      intensidade: Number(intensidade),
      distancia: distancia === '' ? null : Number(distancia),
    })
  }

  function apagar() {
    if (confirm('Apagar esse registro de cardio?')) onApagar()
  }

  return (
    <div className="folha-fundo" onClick={onFechar}>
      <form className="folha" onClick={(e) => e.stopPropagation()} onSubmit={salvar} noValidate>
        <p className="cartao-titulo">Corrigir cardio</p>

        <div className="contadores">
          <Contador rotulo="Tempo" valor={tempo} passo={1} onChange={setTempo} sufixo="min" />
          <Contador
            rotulo={ex.intensidadeNome}
            valor={intensidade}
            passo={ex.passoIntensidade}
            onChange={setIntensidade}
            sufixo={ex.unidade}
            decimal
          />
          <Contador rotulo="Distância (opcional)" valor={distancia} passo={0.5} onChange={setDistancia} sufixo="km" decimal />
        </div>

        <button className="botao botao-principal" type="submit" disabled={!podeSalvar}>
          Salvar correção
        </button>
        <div className="folha-botoes">
          <button className="botao botao-perigo" type="button" onClick={apagar}>
            Apagar
          </button>
          <button className="botao" type="button" onClick={onFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
