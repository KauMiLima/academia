import { useMemo, useState } from 'react'
import { lerHistorico, lerMeusExercicios } from '../armazenamento'
import { grupos } from '../dados/exercicios'
import {
  evolucaoExercicio,
  exerciciosComHistorico,
  grupoDoExercicio,
  recordesRecentes,
  resumoGeral,
  seriesPorGrupo,
  treinosPorSemana,
} from '../logica/estatisticas'
import { formatarData, intensidade, kg, resumirSeries } from '../formatar'
import Corpo from '../componentes/Corpo'
import IconeCardio from '../componentes/IconeCardio'
import GraficoLinha from '../componentes/graficos/GraficoLinha'
import GraficoBarras from '../componentes/graficos/GraficoBarras'
import MiniLinha from '../componentes/graficos/MiniLinha'
import Icone from '../componentes/Icone'

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

export default function Evolucao({ onVoltar }) {
  const historico = useMemo(lerHistorico, [])
  const meusExercicios = useMemo(lerMeusExercicios, [])
  const exercicios = useMemo(() => exerciciosComHistorico(historico), [historico])
  // Começa no grupo do exercício feito por último, com ele aberto
  const [grupoId, setGrupoId] = useState(() =>
    exercicios[0] ? grupoDoExercicio(exercicios[0].id, lerMeusExercicios()) ?? 'outros' : null,
  )
  const [exercicioId, setExercicioId] = useState(exercicios[0]?.id ?? null)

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
          <PorGrupo
            historico={historico}
            exercicios={exercicios}
            meusExercicios={meusExercicios}
            grupoId={grupoId}
            onTrocarGrupo={(g) => {
              setGrupoId(g)
              setExercicioId(undefined) // undefined = abre o primeiro exercício do grupo
            }}
            exercicioId={exercicioId}
            onTrocarExercicio={setExercicioId}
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

// ---------- 3. Evolução por grupo muscular ----------
// Resumo de um exercício: de quanto para quanto foi, e o jeito de escrever o valor
function resumoDoExercicio(pontos) {
  const cardio = pontos[0].cardio
  const primeira = pontos[0].series[0]
  const formatar = (v) => (cardio ? intensidade(v, primeira.intensidadeNome, primeira.unidade) : kg(v))
  const inicio = pontos[0].valor
  const atual = pontos[pontos.length - 1].valor
  const diferenca = Math.round((atual - inicio) * 10) / 10
  const porcento = inicio > 0 ? Math.round((diferenca / inicio) * 100) : 0
  return { cardio, formatar, inicio, atual, diferenca, porcento }
}

function PorGrupo({ historico, exercicios, meusExercicios, grupoId, onTrocarGrupo, exercicioId, onTrocarExercicio }) {
  // Separa os exercícios com histórico pelo grupo muscular
  const porGrupo = {}
  for (const e of exercicios) {
    const g = grupoDoExercicio(e.id, meusExercicios) ?? 'outros'
    ;(porGrupo[g] ??= []).push(e)
  }
  const todos = [...grupos, { id: 'outros', nome: 'Outros' }]
  const atual = grupoId ?? todos.find((g) => porGrupo[g.id])?.id
  const lista = porGrupo[atual] ?? []
  const nomeAtual = todos.find((g) => g.id === atual)?.nome
  const aberto = exercicioId === undefined ? lista[0]?.id : exercicioId

  // Músculos com treino ficam num verde mais apagado; o escolhido, verde forte
  const verdeApagado = 'color-mix(in srgb, var(--destaque) 40%, #3a3f46)'
  const niveis = Object.fromEntries(
    Object.keys(porGrupo)
      .filter((g) => g !== atual)
      .map((g) => [g, 0.2]),
  )

  return (
    <section className="cartao">
      <p className="cartao-titulo">Evolução por grupo muscular</p>

      <div className="mapa-musculos">
        <Corpo
          destaque={[atual]}
          niveis={niveis}
          onEscolher={onTrocarGrupo}
          className="mapa-corpo"
          titulo="Toque num músculo para ver a evolução dele"
        />
        <button
          className={`mapa-cardio ${atual === 'cardio' ? 'mapa-cardio-ativo' : ''}`}
          onClick={() => onTrocarGrupo('cardio')}
          aria-pressed={atual === 'cardio'}
        >
          <IconeCardio
            ativo={atual === 'cardio'}
            estiloCoracao={atual !== 'cardio' && porGrupo.cardio ? { fill: verdeApagado } : undefined}
          />
          <span>Cardio</span>
        </button>
      </div>

      <div className="mapa-legenda">
        <p>
          <strong>{nomeAtual}</strong>
          {lista.length > 0 && <span> · {plural(lista.length, 'exercício', 'exercícios')}</span>}
        </p>
        {porGrupo.outros && (
          <button className={`chip ${atual === 'outros' ? 'chip-ativo' : ''}`} onClick={() => onTrocarGrupo('outros')}>
            Outros
          </button>
        )}
      </div>
      <p className="dica">Toque num músculo do desenho para trocar. Verde apagado = já tem treino.</p>

      {lista.length === 0 && <p className="exercicio-detalhe">Você ainda não tem treinos de {nomeAtual?.toLowerCase()}.</p>}

      <ul className="evolucao-lista">
        {lista.map((e) => {
          const pontos = evolucaoExercicio(historico, e.id)
          if (pontos.length === 0) return null
          const r = resumoDoExercicio(pontos)
          const estaAberto = e.id === aberto
          return (
            <li key={e.id} className={estaAberto ? 'evolucao-aberta' : ''}>
              <button
                className="evolucao-item"
                onClick={() => onTrocarExercicio(estaAberto ? null : e.id)}
                aria-expanded={estaAberto}
              >
                <span className="exercicio-info">
                  <span className="exercicio-nome">{e.nome}</span>
                  <span className="exercicio-detalhe">
                    {pontos.length > 1 ? `${r.formatar(r.inicio)} → ${r.formatar(r.atual)}` : r.formatar(r.atual)} ·{' '}
                    {plural(e.sessoes, 'treino', 'treinos')}
                  </span>
                </span>
                <MiniLinha valores={pontos.map((p) => p.valor)} />
                <span className={`variacao ${r.diferenca > 0 ? 'subiu' : r.diferenca < 0 ? 'desceu' : ''}`}>
                  {pontos.length < 2 ? '—' : `${r.diferenca > 0 ? '+' : ''}${r.porcento}%`}
                </span>
              </button>

              {estaAberto && (
                <div className="evolucao-detalhe">
                  {pontos.length < 2 && (
                    <p className="exercicio-detalhe">Faça mais um treino desse exercício para ver a linha de evolução.</p>
                  )}
                  <GraficoLinha
                    key={e.id}
                    pontos={pontos}
                    formatarValor={r.formatar}
                    descrever={(p) => resumirSeries(p.series)}
                  />
                  <p className="dica">
                    {r.cardio ? 'Maior intensidade de cada treino.' : 'Maior peso usado em cada treino.'} Toque no gráfico
                    para ver cada dia.
                  </p>
                </div>
              )}
            </li>
          )
        })}
      </ul>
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
