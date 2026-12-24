import { useState } from 'react'
import Contador from './Contador'
import { formatarTempo } from '../formatar'

// Painel para mudar a faixa de um exercício: séries, reps, quanto subir e descanso.
// No cardio: tempo mínimo e máximo, quanto subir o tempo e a intensidade.
export default function AjustesExercicio({ ex, padrao, onSalvar, onPadrao, onFechar }) {
  const cardio = ex.tipo === 'tempo'
  const campos = cardio
    ? [
        { chave: 'tempoMin', rotulo: 'Tempo mínimo', sufixo: 'min', passo: 5 },
        { chave: 'tempoMax', rotulo: 'Tempo máximo', sufixo: 'min', passo: 5 },
        { chave: 'passoTempo', rotulo: 'Subir o tempo de', sufixo: 'min', passo: 1 },
        {
          chave: 'passoIntensidade',
          rotulo: `Subir ${ex.intensidadeNome.toLowerCase()} de`,
          sufixo: ex.unidade,
          passo: 0.5,
          decimal: true,
        },
      ]
    : [
        { chave: 'series', rotulo: 'Séries', passo: 1 },
        { chave: 'repMin', rotulo: 'Reps mínimas', passo: 1 },
        { chave: 'repMax', rotulo: 'Reps máximas', passo: 1 },
        { chave: 'incremento', rotulo: 'Subir a carga de', sufixo: 'kg', passo: 0.5, decimal: true },
        { chave: 'descanso', rotulo: 'Descanso', sufixo: 'seg', passo: 15 },
        { chave: 'aquecimento', rotulo: 'Séries de aquecimento (0 a 3)', passo: 1 },
      ]

  const [valores, setValores] = useState(() =>
    Object.fromEntries(campos.map((c) => [c.chave, ex[c.chave] ?? (c.chave === 'aquecimento' ? 1 : '')])),
  )
  const [semPeso, setSemPeso] = useState(!!ex.semPeso)
  const mudar = (chave) => (v) => setValores((atual) => ({ ...atual, [chave]: v }))

  // Confere se faz sentido antes de salvar
  const n = (chave) => Number(valores[chave])
  let erro = null
  if (campos.some((c) => valores[c.chave] === '')) erro = 'Preencha todos os campos.'
  else if (cardio && n('tempoMin') < 1) erro = 'O tempo mínimo precisa ser pelo menos 1 min.'
  else if (cardio && n('tempoMax') < n('tempoMin')) erro = 'O tempo máximo não pode ser menor que o mínimo.'
  else if (cardio && (n('passoTempo') <= 0 || n('passoIntensidade') <= 0)) erro = 'Os valores de subir precisam ser maiores que zero.'
  else if (!cardio && n('series') < 1) erro = 'Precisa de pelo menos 1 série.'
  else if (!cardio && n('repMin') < 1) erro = 'As reps mínimas precisam ser pelo menos 1.'
  else if (!cardio && n('repMax') < n('repMin')) erro = 'As reps máximas não podem ser menores que as mínimas.'
  else if (!cardio && !semPeso && n('incremento') <= 0) erro = 'O peso para subir precisa ser maior que zero.'
  else if (!cardio && n('aquecimento') > 3) erro = 'No máximo 3 séries de aquecimento.'

  function salvar(e) {
    e.preventDefault()
    if (erro) return
    const novos = Object.fromEntries(campos.map((c) => [c.chave, Number(valores[c.chave])]))
    onSalvar(cardio ? novos : { ...novos, semPeso })
  }

  return (
    <div className="folha-fundo" onClick={onFechar}>
      <form className="folha folha-alta" onClick={(e) => e.stopPropagation()} onSubmit={salvar} noValidate>
        <p className="cartao-titulo">Ajustar "{ex.nome}"</p>
        <p className="dica">
          {cardio
            ? 'O app sobe o tempo até o máximo e, quando chega lá, sobe a intensidade e volta pro mínimo.'
            : semPeso
              ? 'O app sobe as reps até o máximo. Quando você bater o máximo, suba a faixa de reps.'
              : 'O app sobe as reps até o máximo e, quando você bate o máximo em todas as séries, sobe a carga.'}
        </p>

        {!cardio && (
          <label className="interruptor">
            <input type="checkbox" checked={semPeso} onChange={(e) => setSemPeso(e.target.checked)} />
            <span>
              <strong>Sem peso (peso do corpo)</strong>
              <small>Para barra fixa, flexão, abdominal... registra só as reps.</small>
            </span>
          </label>
        )}

        <div className="folha-lista contadores">
          {campos.filter((c) => !(semPeso && c.chave === 'incremento')).map((c) => (
            <Contador
              key={c.chave}
              rotulo={
                c.chave === 'descanso' && valores.descanso !== ''
                  ? `Descanso (${formatarTempo(Number(valores.descanso))})`
                  : c.rotulo
              }
              valor={valores[c.chave]}
              passo={c.passo}
              onChange={mudar(c.chave)}
              sufixo={c.sufixo}
              decimal={c.decimal}
            />
          ))}
        </div>

        {erro && <p className="aviso aviso-manter">{erro}</p>}

        <button className="botao botao-principal" type="submit" disabled={!!erro}>
          Salvar
        </button>
        <div className={padrao ? 'folha-botoes' : 'botoes-coluna'}>
          {padrao && (
            <button className="botao" type="button" onClick={onPadrao}>
              Voltar ao padrão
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
