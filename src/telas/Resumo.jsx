import { formatarDataLonga, resumirSeries } from '../formatar'
import { lerHistorico, lerMeusExercicios } from '../armazenamento'
import { calcularXp, conquistas, nivelDoXp } from '../logica/gamificacao'
import BarraXp from '../componentes/BarraXp'
import Confete from '../componentes/Confete'
import { useContagem } from '../hooks/useContagem'

function NumeroSubindo({ valor }) {
  return useContagem(valor)
}
import Icone from '../componentes/Icone'

// Compara o antes e o depois deste treino
function ganhos(sessao) {
  const historico = lerHistorico()
  const deste = calcularXp(historico).sessoes.find((s) => s.data === sessao.data)
  if (!deste) return null
  const semEste = historico.filter((s) => s.data !== sessao.data)
  const total = calcularXp(historico).total
  const antes = nivelDoXp(total - deste.xp)
  const depois = nivelDoXp(total)
  const meus = lerMeusExercicios()
  const jaTinha = new Set(conquistas(semEste, meus, sessao.data).filter((c) => c.desbloqueada).map((c) => c.id))
  const novas = conquistas(historico, meus, sessao.data).filter((c) => c.desbloqueada && !jaTinha.has(c.id))
  return { deste, antes, depois, novas }
}

export default function Resumo({ sessao, onVoltar }) {
  const minutos = Math.round(sessao.duracao / 60000)
  const totalSeries = sessao.exercicios.reduce((soma, e) => soma + e.series.length, 0)
  const g = sessao.exercicios.length > 0 ? ganhos(sessao) : null

  return (
    <div className="tela">
      <header className="topo">
        <h1 className="titulo-icone">
          <Icone nome="check-circle" className="icone-destaque" /> Treino concluído
        </h1>
      </header>
      <p className="dica">{formatarDataLonga(sessao.data)}</p>

      <div className="estatisticas">
        <div>
          <strong>{minutos}</strong>
          <span>minutos</span>
        </div>
        <div>
          <strong>{sessao.exercicios.length}</strong>
          <span>exercícios</span>
        </div>
        <div>
          <strong>{totalSeries}</strong>
          <span>séries</span>
        </div>
      </div>

      {g && (
        <section className={`cartao cartao-xp ${g.depois.nivel > g.antes.nivel ? 'subiu-nivel' : ''}`}>
          {g.depois.nivel > g.antes.nivel && (
            <>
              <Confete />
              <p className="subiu-nivel-texto">
                <Icone nome={g.depois.rank.icone} style={{ color: g.depois.rank.cor }} /> Subiu para o nível{' '}
                {g.depois.nivel}!
                {g.depois.rank.nome !== g.antes.rank.nome && ` Agora você é ${g.depois.rank.nome}!`}
              </p>
            </>
          )}
          <p className="xp-ganho">
            +<NumeroSubindo valor={g.deste.xp} /> XP
          </p>
          <ul className="xp-motivos">
            {g.deste.motivos.map((m) => (
              <li key={m.texto}>
                <span>{m.texto}</span>
                <span>+{m.xp}</span>
              </li>
            ))}
          </ul>
          <BarraXp info={g.depois} />
          {g.novas.map((c) => (
            <p key={c.id} className="aviso aviso-carga">
              <Icone nome={c.icone} /> <strong>Nova conquista: {c.nome}</strong> · {c.descricao}
            </p>
          ))}
        </section>
      )}

      {sessao.exercicios.length === 0 && <p className="dica">Nenhuma série registrada, nada foi salvo.</p>}

      {sessao.exercicios.map((e) => (
        <section key={e.id} className="cartao">
          <p className="cartao-titulo">{e.nome}</p>
          <p className="exercicio-detalhe">{resumirSeries(e.series)}</p>
          {e.proximo && (
            <p className={`aviso aviso-${e.proximo.tipo}`}>
              <strong>Próximo treino:</strong> {e.proximo.texto}
            </p>
          )}
        </section>
      ))}

      <div className="rodape">
        <button className="botao botao-principal" onClick={onVoltar}>
          Voltar ao início
        </button>
      </div>
    </div>
  )
}
