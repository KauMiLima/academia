import { useMemo, useState } from 'react'
import { lerHistorico, lerMeusExercicios } from '../armazenamento'
import { grupos } from '../dados/exercicios'
import {
  evolucaoExercicio,
  exerciciosComHistorico,
  recordesRecentes,
  resumoGeral,
  seriesPorGrupo,
  treinosPorSemana,
} from '../logica/estatisticas'
import { formatarData, intensidade, kg, resumirSeries } from '../formatar'
import Corpo from '../componentes/Corpo'
import GraficoLinha from '../componentes/graficos/GraficoLinha'
import GraficoBarras from '../componentes/graficos/GraficoBarras'
import Icone from '../componentes/Icone'

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

export default function Evolucao({ onVoltar }) {
  const historico = useMemo(lerHistorico, [])
  const meusExercicios = useMemo(lerMeusExercicios, [])
  const exercicios = useMemo(() => exerciciosComHistorico(historico), [historico])
  const [exercicioId, setExercicioId] = useState(exercicios[0]?.id)

  return (
    <div className="tela">
      <header className="topo">
        <button className="link" onClick={onVoltar}>
          <Icone nome="arrow-left" /> Voltar
        </button>
        <h1 className="topo-titulo">Evolução</h1>
        <span />
      </header>

      {historico.length === 0 ? (
        <p className="aviso aviso-novo">Finalize seu primeiro treino para começar a ver sua evolução aqui.</p>
      ) : (
        <>
          <Numeros historico={historico} />
          <Frequencia historico={historico} />
          <PorExercicio
            historico={historico}
            exercicios={exercicios}
            exercicioId={exercicioId}
            onTrocar={setExercicioId}
          />
          <Musculos historico={historico} meusExercicios={meusExercicios} />
          <Recordes historico={historico} />
        </>
      )}
    </div>
  )
}

// ---------- 1. Números principais ----------
function Numeros({ historico }) {
  const r = resumoGeral(historico)
  const horas = Math.floor(r.minutosSemana / 60)
  const tempo = horas > 0 ? `${horas}h${String(r.minutosSemana % 60).padStart(2, '0')}` : `${r.minutosSemana} min`
  const blocos = [
    { valor: r.treinosSemana, rotulo: r.treinosSemana === 1 ? 'treino' : 'treinos' },
    { valor: r.seriesSemana, rotulo: r.seriesSemana === 1 ? 'série' : 'séries' },
    { valor: tempo, rotulo: 'treinando' },
    { valor: r.recordesSemana, rotulo: r.recordesSemana === 1 ? 'recorde' : 'recordes' },
  ]
  return (
    <section>
      <h2 className="secao-titulo">Esta semana</h2>
      <div className="numeros">
      {blocos.map((b) => (
        <div key={b.rotulo} className="numero">
          <strong>{b.valor}</strong>
          <span>{b.rotulo}</span>
        </div>
      ))}
      </div>
    </section>
  )
}

// ---------- 2. Frequência por semana ----------
function Frequencia({ historico }) {
  const semanas = treinosPorSemana(historico, 8)
  const barras = semanas.map((s, i) => ({
    rotulo: formatarData(s.inicio),
    valor: s.total,
    leitura: i === semanas.length - 1 ? 'esta semana' : `semana de ${formatarData(s.inicio)}`,
  }))
  return (
    <section className="cartao">
      <p className="cartao-titulo">Treinos por semana</p>
      <GraficoBarras barras={barras} formatarValor={(v) => plural(v, 'treino', 'treinos')} />
      <p className="dica">Últimas 8 semanas. Toque nas barras para ver cada uma.</p>
    </section>
  )
}

// ---------- 3. Evolução de um exercício ----------
function PorExercicio({ historico, exercicios, exercicioId, onTrocar }) {
  const pontos = evolucaoExercicio(historico, exercicioId)
  if (pontos.length === 0) return null

  const cardio = pontos[0].cardio
  const primeira = pontos[0].series[0]
  const formatar = (v) => (cardio ? intensidade(v, primeira.intensidadeNome, primeira.unidade) : kg(v))
  const inicio = pontos[0].valor
  const atual = pontos[pontos.length - 1].valor
  const diferenca = Math.round((atual - inicio) * 10) / 10
  const porcento = inicio > 0 ? Math.round((diferenca / inicio) * 100) : 0

  return (
    <section className="cartao">
      <p className="cartao-titulo">Evolução por exercício</p>
      <select className="campo-texto seletor" value={exercicioId} onChange={(e) => onTrocar(e.target.value)}>
        {exercicios.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nome} ({plural(e.sessoes, 'treino', 'treinos')})
          </option>
        ))}
      </select>

      {pontos.length > 1 ? (
        <p className="exercicio-detalhe">
          {cardio ? 'Intensidade' : 'Maior carga'}: de <strong>{formatar(inicio)}</strong> para{' '}
          <strong>{formatar(atual)}</strong>
          {diferenca !== 0 && (
            <span className={diferenca > 0 ? 'subiu' : 'desceu'}>
              {' '}
              ({diferenca > 0 ? '+' : ''}
              {porcento}%)
            </span>
          )}
        </p>
      ) : (
        <p className="exercicio-detalhe">Faça mais um treino desse exercício para ver a linha de evolução.</p>
      )}

      <GraficoLinha
        key={exercicioId}
        pontos={pontos}
        formatarValor={formatar}
        descrever={(p) => resumirSeries(p.series)}
      />
      <p className="dica">{cardio ? 'Maior intensidade de cada treino.' : 'Maior peso usado em cada treino.'}</p>
    </section>
  )
}

// ---------- 4. Músculos mais treinados ----------
function Musculos({ historico, meusExercicios }) {
  const contagem = seriesPorGrupo(historico, meusExercicios, 30)
  const linhas = grupos
    .map((g) => ({ id: g.id, nome: g.nome, total: contagem[g.id] ?? 0 }))
    .sort((a, b) => b.total - a.total)
  const maior = Math.max(1, ...linhas.filter((l) => l.id !== 'cardio').map((l) => l.total))
  const niveis = Object.fromEntries(linhas.map((l) => [l.id, l.total / maior]))
  const maiorGeral = Math.max(1, ...linhas.map((l) => l.total))

  return (
    <section className="cartao">
      <p className="cartao-titulo">Músculos treinados (30 dias)</p>
      <Corpo niveis={niveis} className="corpo-calor" titulo="Mapa dos músculos mais treinados" />
      <p className="dica">Quanto mais forte o verde, mais séries o músculo recebeu.</p>
      <ul className="medidores">
        {linhas.map((l) => (
          <li key={l.id} className={l.total === 0 ? 'medidor-zerado' : ''}>
            <span className="medidor-nome">{l.nome}</span>
            <span className="medidor-trilho">
              <span style={{ transform: `scaleX(${l.total / maiorGeral})` }} />
            </span>
            <span className="medidor-valor">
              {l.id === 'cardio' ? plural(l.total, 'sessão', 'sessões') : plural(l.total, 'série', 'séries')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

// ---------- 5. Recordes ----------
function Recordes({ historico }) {
  const recordes = recordesRecentes(historico, 30).slice(0, 5)
  return (
    <section className="cartao">
      <p className="cartao-titulo titulo-icone">
        <Icone nome="trophy" className="icone-destaque" /> Recordes recentes
      </p>
      {recordes.length === 0 ? (
        <p className="exercicio-detalhe">Nenhum recorde nos últimos 30 dias. O próximo vem aí!</p>
      ) : (
        <ul className="historico-lista">
          {recordes.map((r) => (
            <li key={`${r.id}-${r.data}`}>
              <span className="exercicio-nome">
                {r.nome}: {kg(r.valor)}
              </span>
              <span className="exercicio-detalhe">
                {formatarData(r.data)} · antes era {kg(r.anterior)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
