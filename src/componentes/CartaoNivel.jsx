import { lerHistorico } from '../armazenamento'
import { calcularXp, desafiosDaSemana, nivelDoXp } from '../logica/gamificacao'
import BarraXp from './BarraXp'
import Icone from './Icone'

// Cartão do topo da tela inicial: nível, rank, XP e o desafio da semana
export default function CartaoNivel({ onAbrir }) {
  const historico = lerHistorico()
  const info = nivelDoXp(calcularXp(historico).total)
  const desafio = desafiosDaSemana(historico)[0]

  return (
    <button className="cartao-nivel" onClick={onAbrir}>
      <span className="cartao-nivel-topo">
        <Icone nome={info.rank.icone} className="rank-icone" style={{ color: info.rank.cor }} />
        <span className="cartao-nivel-titulo">
          <strong>Nível {info.nivel}</strong>
          <span>{info.rank.nome}</span>
        </span>
        <span className="cartao-nivel-desafio">
          <Icone nome={desafio.atual >= desafio.alvo ? 'check-circle' : 'target'} />
          {desafio.atual >= desafio.alvo ? 'Semana completa' : `${desafio.atual}/${desafio.alvo} treinos na semana`}
        </span>
      </span>
      <BarraXp info={info} />
    </button>
  )
}
