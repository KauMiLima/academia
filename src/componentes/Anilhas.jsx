import { useState } from 'react'
import Contador from './Contador'
import { lerConfigAnilhas, salvarConfigAnilhas } from '../armazenamento'
import { ANILHAS_PADRAO, BARRAS, CORES, TODAS_ANILHAS, calcularAnilhas } from '../logica/anilhas'
import { kg } from '../formatar'

const numero = (n) => n.toLocaleString('pt-BR')

// Desenho da barra com as anilhas dos dois lados
function DesenhoBarra({ porLado }) {
  const L = 340
  const A = 120
  const meio = L / 2
  const largura = (a) => (a >= 10 ? 14 : a >= 5 ? 10 : 7)
  const altura = (a) => Math.min(100, 34 + a * 2.6)
  const pontaInterna = 58 // onde começam as anilhas, a partir do meio

  const anilhas = []
  let deslocamento = pontaInterna
  porLado.forEach((a, i) => {
    const w = largura(a)
    const h = altura(a)
    for (const lado of [-1, 1]) {
      const x = lado === 1 ? meio + deslocamento : meio - deslocamento - w
      anilhas.push(
        <rect
          key={`${i}${lado}`}
          x={x}
          y={(A - h) / 2}
          width={w}
          height={h}
          rx="2.5"
          fill={CORES[a] ?? '#8b929b'}
          stroke="var(--superficie)"
          strokeWidth="1.5"
        />,
      )
    }
    deslocamento += w + 1
  })

  return (
    <svg viewBox={`0 0 ${L} ${A}`} className="desenho-barra" role="img" aria-label="Barra com as anilhas">
      <rect x="6" y={A / 2 - 3} width={L - 12} height="6" rx="3" fill="#6b7178" />
      <rect x={meio - pontaInterna + 6} y={A / 2 - 5} width={(pontaInterna - 6) * 2} height="10" rx="2" fill="#8b929b" />
      {anilhas}
    </svg>
  )
}

// Painel da calculadora: mostra o que colocar em cada lado para o peso escolhido
export default function Anilhas({ pesoInicial, onUsar, onFechar }) {
  const salvo = lerConfigAnilhas()
  const [peso, setPeso] = useState(pesoInicial || 40)
  const [barra, setBarra] = useState(salvo?.barra ?? 20)
  const [disponiveis, setDisponiveis] = useState(salvo?.anilhas ?? ANILHAS_PADRAO)
  const [configurando, setConfigurando] = useState(false)

  function mudarConfig(novaBarra, novasAnilhas) {
    setBarra(novaBarra)
    setDisponiveis(novasAnilhas)
    salvarConfigAnilhas({ barra: novaBarra, anilhas: novasAnilhas }) // lembra para a próxima vez
  }

  function alternarAnilha(a) {
    const lista = disponiveis.includes(a) ? disponiveis.filter((x) => x !== a) : [...disponiveis, a]
    if (lista.length > 0) mudarConfig(barra, lista)
  }

  const r = calcularAnilhas(Number(peso) || 0, barra, disponiveis)
  const agrupado = []
  for (const a of r.porLado) {
    const ultimo = agrupado[agrupado.length - 1]
    if (ultimo && ultimo.peso === a) ultimo.qtd++
    else agrupado.push({ peso: a, qtd: 1 })
  }

  return (
    <div className="folha-fundo" onClick={onFechar}>
      <div className="folha folha-alta" onClick={(e) => e.stopPropagation()}>
        <p className="cartao-titulo">Calculadora de anilhas</p>

        <div className="folha-lista anilhas-conteudo">
          <Contador rotulo="Peso total (com a barra)" valor={peso} passo={2.5} onChange={setPeso} sufixo="kg" decimal />

          <DesenhoBarra porLado={r.porLado} />

          {Number(peso) <= barra ? (
            <p className="aviso aviso-manter">
              {barra > 0 ? `Só a barra já pesa ${kg(barra)}.` : 'Escolha um peso maior que zero.'}
            </p>
          ) : (
            <div className="anilhas-resultado">
              <p className="anilhas-titulo">Em cada lado:</p>
              <ul className="anilhas-lista">
                {agrupado.map((g) => (
                  <li key={g.peso}>
                    <span className="anilha-cor" style={{ background: CORES[g.peso] ?? '#8b929b' }} />
                    {g.qtd > 1 ? `${g.qtd} × ` : ''}
                    {numero(g.peso)} kg
                  </li>
                ))}
              </ul>
              {r.sobra > 0 ? (
                <p className="aviso aviso-manter">
                  Não dá {kg(Number(peso))} exato com essas anilhas. O mais perto é <strong>{kg(r.total)}</strong>.
                </p>
              ) : (
                <p className="dica">
                  {barra > 0 ? `Barra de ${kg(barra)} + ` : ''}
                  {kg(r.total - barra)} de anilhas = {kg(r.total)}
                </p>
              )}
            </div>
          )}

          <button className="link link-forte" onClick={() => setConfigurando(!configurando)}>
            {configurando ? 'Fechar configurações' : `Barra: ${BARRAS.find((b) => b.peso === barra)?.nome ?? kg(barra)} · trocar`}
          </button>

          {configurando && (
            <div className="anilhas-config">
              <p className="dica">Barra</p>
              <div className="chips">
                {BARRAS.map((b) => (
                  <button
                    key={b.peso}
                    className={`chip ${b.peso === barra ? 'chip-ativo' : ''}`}
                    onClick={() => mudarConfig(b.peso, disponiveis)}
                  >
                    {b.nome}
                  </button>
                ))}
              </div>
              <p className="dica">Anilhas que a sua academia tem</p>
              <div className="chips">
                {TODAS_ANILHAS.map((a) => (
                  <button
                    key={a}
                    className={`chip ${disponiveis.includes(a) ? 'chip-ativo' : ''}`}
                    onClick={() => alternarAnilha(a)}
                  >
                    {numero(a)} kg
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {onUsar && r.total !== Number(peso) && r.total > barra && (
          <button className="botao" onClick={() => onUsar(r.total)}>
            Usar {kg(r.total)} na série
          </button>
        )}
        <button className="botao botao-principal" onClick={onFechar}>
          Fechar
        </button>
      </div>
    </div>
  )
}
