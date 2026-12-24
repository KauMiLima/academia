import { useMemo, useState } from 'react'
import { lerHistorico, lerMeusExercicios } from '../armazenamento'
import { grupos } from '../dados/exercicios'
import {
  evolucaoExercicio,
  exerciciosComHistorico,
  NIVEIS_EVOLUCAO,
  SEMANAS_EVOLUCAO,
  evolucaoDosGrupos,
  grupoDoExercicio,
  inicioDaSemana,
  recordesRecentes,
  resumoGeral,
  seriesPorGrupo,
} from '../logica/estatisticas'
import { formatarData, intensidade, kg, resumirSeries } from '../formatar'
import Corpo from '../componentes/Corpo'
import IconeCardio from '../componentes/IconeCardio'
import GraficoLinha from '../componentes/graficos/GraficoLinha'
import MiniLinha from '../componentes/graficos/MiniLinha'
import Icone from '../componentes/Icone'

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

export default function Evolucao() {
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
      <header className="topo topo-aba">
        <h1>Evolução</h1>
      </header>

      {historico.length === 0 ? (
        <p className="aviso aviso-novo">Finalize seu primeiro treino para começar a ver sua evolução aqui.</p>
      ) : (
        <>
          <Numeros historico={historico} />
          <Calendario historico={historico} meusExercicios={meusExercicios} />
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

// ---------- 2. Calendário de treinos (dia a dia) ----------
const DIAS_SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

function Calendario({ historico, meusExercicios }) {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  // 5 semanas: da segunda-feira de 4 semanas atrás até o domingo desta semana
  const primeiro = new Date(inicioDaSemana(hoje.getTime()))
  primeiro.setDate(primeiro.getDate() - 28)
  const dias = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(primeiro)
    d.setDate(d.getDate() + i)
    return d
  })

  // Treinos de cada dia
  const porDia = {}
  for (const sessao of historico) {
    const d = new Date(sessao.data)
    d.setHours(0, 0, 0, 0)
    ;(porDia[d.getTime()] ??= []).push(sessao)
  }
  const gruposDe = (sessoes = []) => {
    const ids = new Set(sessoes.flatMap((s) => s.exercicios.map((e) => grupoDoExercicio(e.id, meusExercicios))))
    return grupos.map((g) => g.id).filter((id) => ids.has(id)) // na ordem fixa dos grupos
  }

  const [escolhido, setEscolhido] = useState(hoje.getTime())
  const sessoesDoDia = porDia[escolhido] ?? []
  const gruposDoDia = gruposDe(sessoesDoDia)
  const exerciciosDoDia = sessoesDoDia.reduce((n, s) => n + s.exercicios.length, 0)
  const minutosDoDia = Math.round(sessoesDoDia.reduce((n, s) => n + (s.duracao ?? 0), 0) / 60000)
  const textoDia = new Date(escolhido).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const diaEscolhido = textoDia.charAt(0).toUpperCase() + textoDia.slice(1) // "Quarta-feira, 23 de dezembro"

  const trintaDias = hoje.getTime() - 29 * 24 * 60 * 60 * 1000
  const diasTreinados = Object.keys(porDia).filter((d) => Number(d) >= trintaDias).length

  return (
    <section className="cartao">
      <div className="editar-cabecalho">
        <p className="cartao-titulo">Seus dias de treino</p>
        <span className="calendario-total">
          <strong>{diasTreinados}</strong> {diasTreinados === 1 ? 'dia' : 'dias'} em 30 dias
        </span>
      </div>

      <div className="calendario" role="grid" aria-label="Calendário de treinos">
        {DIAS_SEMANA.map((d, i) => (
          <span key={`c${i}`} className="calendario-cabeca">
            {d}
          </span>
        ))}
        {dias.map((d) => {
          const t = d.getTime()
          const doDia = gruposDe(porDia[t])
          const futuro = t > hoje.getTime()
          return (
            <button
              key={t}
              className={[
                'calendario-dia',
                doDia.length ? 'calendario-treinou' : '',
                t === hoje.getTime() ? 'calendario-hoje' : '',
                t === escolhido ? 'calendario-escolhido' : '',
              ].join(' ')}
              disabled={futuro}
              onClick={() => setEscolhido(t)}
              aria-label={d.toLocaleDateString('pt-BR')}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>

      <div className="calendario-leitura">
        <p className="calendario-data">{diaEscolhido}</p>
        {sessoesDoDia.length > 0 ? (
          <>
            <p className="calendario-grupos">
              {gruposDoDia.map((g) => grupos.find((x) => x.id === g)?.nome ?? 'Outros').join(' · ')}
            </p>
            <p className="exercicio-detalhe">
              {plural(exerciciosDoDia, 'exercício', 'exercícios')}
              {minutosDoDia > 0 && ` · ${minutosDoDia} min`}
            </p>
          </>
        ) : (
          <p className="exercicio-detalhe">{escolhido === hoje.getTime() ? 'Ainda sem treino hoje.' : 'Dia de descanso.'}</p>
        )}
      </div>

    </section>
  )
}

// ---------- 3. Evolução por grupo muscular ----------
// Resumo de um exercício: de quanto para quanto foi, e o jeito de escrever o valor
function resumoDoExercicio(pontos) {
  const cardio = pontos[0].cardio
  const primeira = pontos[0].series[0]
  const formatar = (v) =>
    cardio ? intensidade(v, primeira.intensidadeNome, primeira.unidade) : pontos[0].porReps ? `${v} reps` : kg(v)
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

  // Cada grupo com treino aparece na sua cor (mais apagada); o escolhido, na cor forte e com contorno
  // A cor de cada músculo mostra o quanto ele EVOLUIU nas últimas semanas
  // (vermelho = caiu, cinza = parado, verdes cada vez mais fortes = evoluindo). Níveis em estatisticas.js
  const evolucao = evolucaoDosGrupos(historico, meusExercicios)
  const corDe = (g) => evolucao[g]?.nivel.cor ?? '#4a4f57' // cinza escuro: ainda sem dados suficientes
  const cores = Object.fromEntries(Object.keys(porGrupo).map((g) => [g, { cor: corDe(g), forca: 0.85 }]))
  const comDados = todos.filter((g) => porGrupo[g.id])
  const textoEvolucao = (g) => {
    const e = evolucao[g]
    if (!e) return 'poucos dados'
    return `${e.porcento > 0 ? '+' : ''}${e.porcento}%`
  }

  return (
    <section className="cartao">
      <p className="cartao-titulo">Evolução por grupo muscular</p>

      <div className="mapa-musculos">
        <Corpo
          destaque={[atual]}
          cores={cores}
          onEscolher={onTrocarGrupo}
          className="mapa-corpo"
          titulo="Toque num músculo para ver a evolução dele"
        />
        <button
          className={`mapa-cardio ${atual === 'cardio' ? 'mapa-cardio-ativo' : ''}`}
          style={atual === 'cardio' ? { borderColor: corDe('cardio') } : undefined}
          onClick={() => onTrocarGrupo('cardio')}
          aria-pressed={atual === 'cardio'}
        >
          <IconeCardio
            ativo={atual === 'cardio'}
            estiloCoracao={porGrupo.cardio ? { fill: corDe('cardio') } : undefined}
          />
          <span>Cardio</span>
        </button>
      </div>

      {/* O que cada cor quer dizer: uma régua de 7 faixas, da queda à evolução */}
      <div className="escala-evolucao" aria-label="Legenda das cores">
        <div className="escala-barra">
          {NIVEIS_EVOLUCAO.map((n) => (
            <span key={n.id} style={{ background: n.cor }} title={n.nome} />
          ))}
        </div>
        <div className="escala-marcas">
          {NIVEIS_EVOLUCAO.slice(0, -1).map((n, i) => (
            <span key={n.id} style={{ left: `${((i + 1) / NIVEIS_EVOLUCAO.length) * 100}%` }}>
              {n.ate > 0 ? `+${n.ate}` : n.ate}%
            </span>
          ))}
        </div>
        <div className="escala-pontas">
          <span>Caiu</span>
          <span>Parado</span>
          <span>Evoluindo</span>
        </div>
      </div>

      {/* Cada grupo com a cor da evolução e o número (também dá pra tocar aqui) */}
      <div className="legenda-grupos">
        {comDados.map((g) => (
          <button
            key={g.id}
            className={`legenda-grupo legenda-botao ${g.id === atual ? 'legenda-ativa' : ''}`}
            style={g.id === atual ? { borderColor: corDe(g.id) } : undefined}
            onClick={() => onTrocarGrupo(g.id)}
          >
            <span className="bolinha" style={{ background: corDe(g.id) }} />
            {g.nome}
            <span className="legenda-numero">{textoEvolucao(g.id)}</span>
          </button>
        ))}
      </div>

      <p className="mapa-titulo-grupo">
        <span className="bolinha bolinha-grande" style={{ background: corDe(atual) }} />
        <strong>{nomeAtual}</strong>
        {evolucao[atual] ? (
          <span>
            {' '}
            · {evolucao[atual].nivel.nome.toLowerCase()} ({textoEvolucao(atual)} em {SEMANAS_EVOLUCAO} semanas)
          </span>
        ) : (
          lista.length > 0 && <span> · {plural(lista.length, 'exercício', 'exercícios')}</span>
        )}
      </p>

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
                {r.nome}: {r.porReps ? `${r.valor} reps` : kg(r.valor)}
              </span>
              <span className="exercicio-detalhe">
                {formatarData(r.data)} · antes era {r.porReps ? `${r.anterior} reps` : kg(r.anterior)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
