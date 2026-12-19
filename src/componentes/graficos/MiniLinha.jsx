// Linha pequenininha (sparkline) para mostrar a tendência numa lista
export default function MiniLinha({ valores, largura = 64, altura = 24 }) {
  if (valores.length < 2) return <svg className="mini-linha" width={largura} height={altura} aria-hidden="true" />
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const faixa = max - min || 1
  const x = (i) => 2 + (i / (valores.length - 1)) * (largura - 4)
  const y = (v) => (max === min ? altura / 2 : altura - 3 - ((v - min) / faixa) * (altura - 6))
  const pontos = valores.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const ultimo = valores.length - 1
  return (
    <svg className="mini-linha" width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} aria-hidden="true">
      <polyline points={pontos} />
      <circle cx={x(ultimo)} cy={y(valores[ultimo])} r="2.5" />
    </svg>
  )
}
