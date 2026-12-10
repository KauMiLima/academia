import { useRef, useState } from 'react'
import { eixoY, xNoSvg } from './escala'

const L = 340
const A = 150
const M = { esq: 24, dir: 6, topo: 10, base: 22 }

// Barra com os cantos de cima arredondados (4px), apoiada na base
function barra(x, y, largura, altura) {
  const r = Math.min(4, largura / 2, altura)
  return `M${x},${y + altura} V${y + r} Q${x},${y} ${x + r},${y} H${x + largura - r} Q${x + largura},${y} ${x + largura},${y + r} V${y + altura} Z`
}

// Colunas de uma série só. barras: [{ rotulo, valor, leitura }]
export default function GraficoBarras({ barras, formatarValor }) {
  const svg = useRef(null)
  const [ativo, setAtivo] = useState(barras.length - 1)

  const { max, marcas } = eixoY(
    barras.map((b) => b.valor),
    { comecaNoZero: true, divisoes: 2 },
  )
  const faixa = (L - M.esq - M.dir) / barras.length
  const largura = faixa * 0.6
  const y = (v) => M.topo + (1 - v / max) * (A - M.topo - M.base)

  function mover(e) {
    const px = xNoSvg(e, svg.current, L)
    const j = Math.floor((px - M.esq) / faixa)
    setAtivo(Math.max(0, Math.min(barras.length - 1, j)))
  }

  const b = barras[ativo]

  return (
    <div className="grafico">
      <p className="grafico-leitura">
        <strong>{formatarValor(b.valor)}</strong>
        <span>{b.leitura}</span>
      </p>
      <svg ref={svg} viewBox={`0 0 ${L} ${A}`} className="grafico-svg" role="img" aria-label="Gráfico de barras">
        {marcas.map((m) => (
          <g key={m}>
            <line className="grafico-grade" x1={M.esq} x2={L - M.dir} y1={y(m)} y2={y(m)} />
            <text className="grafico-rotulo" x={M.esq - 6} y={y(m) + 3.5} textAnchor="end">
              {m}
            </text>
          </g>
        ))}
        {barras.map((item, j) => {
          const bx = M.esq + j * faixa + (faixa - largura) / 2
          const altura = y(0) - y(item.valor)
          return (
            <g key={j}>
              {item.valor > 0 && (
                <path
                  className={j === ativo ? 'grafico-barra grafico-barra-ativa' : 'grafico-barra'}
                  d={barra(bx, y(item.valor), largura, altura)}
                />
              )}
              <text
                className={j === ativo ? 'grafico-rotulo grafico-rotulo-ativo' : 'grafico-rotulo'}
                x={bx + largura / 2}
                y={A - 6}
                textAnchor="middle"
              >
                {item.rotulo}
              </text>
            </g>
          )
        })}
        <rect
          x={0}
          y={0}
          width={L}
          height={A}
          fill="transparent"
          onPointerDown={mover}
          onPointerMove={mover}
          style={{ touchAction: 'pan-y' }}
        />
      </svg>
    </div>
  )
}
