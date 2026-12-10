// Ajuda a montar os eixos: escolhe números "redondos" (1, 2, 2,5, 5, 10...)
function passoBonito(bruto) {
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * potencia >= bruto) return m * potencia
  return 10 * potencia
}

// Recebe os valores e devolve { min, max, marcas } para o eixo Y
export function eixoY(valores, { comecaNoZero = false, divisoes = 3 } = {}) {
  let min = comecaNoZero ? 0 : Math.min(...valores)
  let max = Math.max(...valores)
  if (min === max) {
    max += 1
    if (!comecaNoZero) min = Math.max(0, min - 1)
  }
  const passo = passoBonito((max - min) / divisoes)
  min = Math.floor(min / passo) * passo
  max = Math.ceil(max / passo) * passo
  const marcas = []
  for (let v = min; v <= max + passo / 2; v += passo) marcas.push(Math.round(v * 100) / 100)
  return { min, max, marcas }
}

// Converte a posição do dedo/mouse em coordenada do SVG
export function xNoSvg(evento, svg, larguraViewBox) {
  const caixa = svg.getBoundingClientRect()
  return ((evento.clientX - caixa.left) / caixa.width) * larguraViewBox
}
