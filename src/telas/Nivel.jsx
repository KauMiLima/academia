import { useMemo } from 'react'
import { lerHistorico, lerMeusExercicios } from '../armazenamento'
import { inicioDaSemana } from '../logica/estatisticas'
import { XP, calcularXp, conquistas, desafiosDaSemana, nivelDoXp, ranks, xpEntre } from '../logica/gamificacao'
import BarraXp from '../componentes/BarraXp'
import Icone from '../componentes/Icone'

const SEMANA = 7 * 24 * 60 * 60 * 1000

export default function Nivel({ onVoltar }) {
  const historico = useMemo(lerHistorico, [])
  const meusExercicios = useMemo(lerMeusExercicios, [])
  const { total, sessoes } = useMemo(() => calcularXp(historico), [historico])
  const info = nivelDoXp(total)
  const desafios = desafiosDaSemana(historico)
  const lista = conquistas(historico, meusExercicios)
  const desbloqueadas = lista.filter((c) => c.desbloqueada).length

  // Você x você: XP desta semana contra a semana passada
  const estaSemana = inicioDaSemana(Date.now())
  const xpAgora = xpEntre(sessoes, estaSemana, Infinity)
  const xpAntes = xpEntre(sessoes, estaSemana - SEMANA, estaSemana)
  const maior = Math.max(1, xpAgora, xpAntes)

  return (
    <div className="tela">
      <header className="topo">
        <button className="link" onClick={onVoltar}>
          <Icone nome="arrow-left" /> Voltar
        </button>
        <h1 className="topo-titulo">Meu nível</h1>
        <span />
      </header>

      <section className="cartao nivel-destaque">
        <Icone nome={info.rank.icone} className="rank-icone rank-icone-grande" style={{ color: info.rank.cor }} />
        <p className="nivel-numero">Nível {info.nivel}</p>
        <p className="nivel-rank">
          {info.rank.nome} · {total.toLocaleString('pt-BR')} XP no total
        </p>
        <BarraXp info={info} />
        {info.proximoRank && (
          <p className="dica">
            Próximo rank: <Icone nome={info.proximoRank.icone} style={{ color: info.proximoRank.cor }} />{' '}
            {info.proximoRank.nome} no nível {info.proximoRank.aPartirDo}
          </p>
        )}
      </section>

      <section className="cartao">
        <p className="cartao-titulo">Você x semana passada</p>
        <ul className="medidores">
          <li>
            <span className="medidor-nome">Esta semana</span>
            <span className="medidor-trilho">
              <span style={{ transform: `scaleX(${xpAgora / maior})` }} />
            </span>
            <span className="medidor-valor">{xpAgora} XP</span>
          </li>
          <li>
            <span className="medidor-nome">Passada</span>
            <span className="medidor-trilho medidor-trilho-apagado">
              <span style={{ transform: `scaleX(${xpAntes / maior})` }} />
            </span>
            <span className="medidor-valor">{xpAntes} XP</span>
          </li>
        </ul>
        <p className="exercicio-detalhe">
          {xpAgora > xpAntes
            ? `Você já passou a semana passada em ${xpAgora - xpAntes} XP!`
            : `Faltam ${xpAntes - xpAgora + 1} XP para superar a semana passada.`}
        </p>
      </section>

      <section className="cartao">
        <p className="cartao-titulo">Desafios da semana</p>
        <ul className="desafios">
          {desafios.map((d) => (
            <li key={d.id} className={d.atual >= d.alvo ? 'desafio-feito' : ''}>
              <span className="desafio-check" aria-hidden="true">
                {d.atual >= d.alvo && <Icone nome="check" />}
              </span>
              <span className="desafio-texto">
                {d.texto}
                {d.xp && <small> · +{d.xp} XP</small>}
              </span>
              <span className="medidor-valor">
                {Math.min(d.atual, d.alvo)}/{d.alvo}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="cartao">
        <p className="cartao-titulo">
          Conquistas ({desbloqueadas}/{lista.length})
        </p>
        <div className="conquistas">
          {lista.map((c) => (
            <div key={c.id} className={`conquista ${c.desbloqueada ? 'conquista-ok' : ''}`}>
              <Icone nome={c.desbloqueada ? c.icone : 'lock'} className="conquista-icone" />
              <strong>{c.nome}</strong>
              <span>{c.descricao}</span>
              {!c.desbloqueada && (
                <span className="conquista-progresso">
                  <span className="medidor-trilho">
                    <span style={{ transform: `scaleX(${c.atual / c.alvo})` }} />
                  </span>
                  <small>
                    {c.atual.toLocaleString('pt-BR')}/{c.alvo.toLocaleString('pt-BR')}
                  </small>
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="cartao">
        <p className="cartao-titulo">Como ganhar XP</p>
        <ul className="historico-lista">
          <li>Finalizar um treino: +{XP.treino} XP</li>
          <li>Cada série: +{XP.serie} XP</li>
          <li>Cada minuto de cardio: +{XP.cardioPorMinuto} XP</li>
          <li>Recorde pessoal: +{XP.recorde} XP</li>
          <li>3º treino da semana: +{XP.semanaCompleta} XP</li>
        </ul>
        <p className="dica">
          Ranks: {ranks.map((r) => `${r.nome} (nv. ${r.aPartirDo})`).join(' · ')}
        </p>
      </section>
    </div>
  )
}
