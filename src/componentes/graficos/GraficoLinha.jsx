import { useRef, useState } from 'react'
import { eixoY, xNoSvg } from './escala'
import { formatarData } from '../../formatar'

const L = 340 // largura do desenho
const A = 170 // altura do desenho
const M = { esq: 36, dir: 14, topo: 12, base: 24 } // margens

// Gráfico de linha de UMA série ao longo do tempo.
// pontos: [{ data, valor }]. Toque/passe o dedo para ler cada ponto.
export default function GraficoLinha({ pontos, formatarValor, descrever }) {
  const svg = useRef(null)
  const [ativo, setAtivo] = useState(pontos.length - 1)
  const i = Math.min(ativo, pontos.length - 1)

  const { min, max, marcas } = eixoY(pontos.map((p) => p.valor))
  const t0 = pontos[0].data
  const t1 = pontos[pontos.length - 1].data
  const x = (data) => (t1 === t0 ? (M.esq + L - M.dir) / 2 : M.esq + ((data - t0) / (t1 - t0)) * (L - M.esq - M.dir))
  const y = (valor) => M.topo + (1 - (valor - min) / (max - min)) * (A - M.topo - M.base)

  const caminho = pontos.map((p, j) => `${j === 0 ? 'M' : 'L'}${x(p.data)},${y(p.valor)}`).join(' ')

  // Acha o ponto mais perto do dedo
  function mover(e) {
    const px = xNoSvg(e, svg.current, L)
    let perto = 0
    pontos.forEach((p, j) => {
      if (Math.abs(x(p.data) - px) < Math.abs(x(pontos[perto].data) - px)) perto = j
    })
    setAtivo(perto)
  }

  const p = pontos[i]

  return (
    <div className="grafico">
      <p className="grafico-leitura">
        <strong>{formatarValor(p.valor)}</strong>
        <span>
          {formatarData(p.data)}
          {descrever ? ` · ${descrever(p)}` : ''}
        </span>
      </p>
      <svg ref={svg} viewBox={`0 0 ${L} ${A}`} className="grafico-svg" role="img" aria-label="Gráfico de evolução">
        {marcas.map((m) => (
          <g key={m}>
            <line className="grafico-grade" x1={M.esq} x2={L - M.dir} y1={y(m)} y2={y(m)} />
            <text className="grafico-rotulo" x={M.esq - 6} y={y(m) + 3.5} textAnchor="end">
              {m.toLocaleString('pt-BR')}
            </text>
          </g>
        ))}
        <text className="grafico-rotulo" x={x(t0)} y={A - 6} textAnchor={t1 === t0 ? 'middle' : 'start'}>
          {formatarData(t0)}
        </text>
        {t1 !== t0 && (
          <text className="grafico-rotulo" x={x(t1)} y={A - 6} textAnchor="end">
            {formatarData(t1)}
          </text>
        )}

        <line className="grafico-mira" x1={x(p.data)} x2={x(p.data)} y1={M.topo} y2={A - M.base} />
        <path className="grafico-linha" d={caminho} />
        {pontos.map((ponto, j) => (
          <circle
            key={j}
            className="grafico-ponto"
            cx={x(ponto.data)}
            cy={y(ponto.valor)}
            r={j === i ? 6 : pontos.length > 20 ? 0 : 4}
          />
        ))}

        {/* Área invisível maior que os pontos, para facilitar o toque */}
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
