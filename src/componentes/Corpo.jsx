import { useId } from 'react'

// Bonequinho de frente e de costas com os músculos desenhados em SVG.
// Os músculos do grupo que você passar em "destaque" ficam coloridos.

// Cada forma: [grupo muscular (ou null = parte neutra), tipo da forma SVG, atributos]
// À esquerda (x ≈ 50) o corpo de frente; à direita (x ≈ 150) de costas.
const formas = [
  [null, 'circle', { cx: 50, cy: 14, r: 9 }],
  [null, 'rect', { x: 46, y: 21, width: 8, height: 8, rx: 2 }],
  ['ombros', 'ellipse', { cx: 31, cy: 38, rx: 8, ry: 7 }],
  ['ombros', 'ellipse', { cx: 69, cy: 38, rx: 8, ry: 7 }],
  ['peito', 'path', { d: 'M49,32 L49,54 Q42,57 36,52 Q33,43 37,36 Q43,31 49,32Z' }],
  ['peito', 'path', { d: 'M51,32 L51,54 Q58,57 64,52 Q67,43 63,36 Q57,31 51,32Z' }],
  ['biceps', 'ellipse', { cx: 27, cy: 56, rx: 5, ry: 11 }],
  ['biceps', 'ellipse', { cx: 73, cy: 56, rx: 5, ry: 11 }],
  [null, 'ellipse', { cx: 24.5, cy: 80, rx: 4.5, ry: 12 }],
  [null, 'ellipse', { cx: 75.5, cy: 80, rx: 4.5, ry: 12 }],
  [null, 'circle', { cx: 23.5, cy: 96, r: 3.8 }],
  [null, 'circle', { cx: 76.5, cy: 96, r: 3.8 }],
  [null, 'path', { d: 'M41,58 L41,90 Q37,86 36,74 Q36,63 41,58Z' }],
  [null, 'path', { d: 'M59,58 L59,90 Q63,86 64,74 Q64,63 59,58Z' }],
  ['abdomen', 'rect', { x: 42.5, y: 57, width: 7, height: 10, rx: 2.5 }],
  ['abdomen', 'rect', { x: 50.5, y: 57, width: 7, height: 10, rx: 2.5 }],
  ['abdomen', 'rect', { x: 42.5, y: 68.5, width: 7, height: 10, rx: 2.5 }],
  ['abdomen', 'rect', { x: 50.5, y: 68.5, width: 7, height: 10, rx: 2.5 }],
  ['abdomen', 'rect', { x: 42.5, y: 80, width: 7, height: 11, rx: 2.5 }],
  ['abdomen', 'rect', { x: 50.5, y: 80, width: 7, height: 11, rx: 2.5 }],
  [null, 'path', { d: 'M40,93 L60,93 L57,102 Q50,106 43,102Z' }],
  ['pernas', 'ellipse', { cx: 42, cy: 125, rx: 8, ry: 21 }],
  ['pernas', 'ellipse', { cx: 58, cy: 125, rx: 8, ry: 21 }],
  [null, 'ellipse', { cx: 42.5, cy: 167, rx: 5, ry: 17 }],
  [null, 'ellipse', { cx: 57.5, cy: 167, rx: 5, ry: 17 }],
  [null, 'ellipse', { cx: 41, cy: 188, rx: 5.5, ry: 3 }],
  [null, 'ellipse', { cx: 59, cy: 188, rx: 5.5, ry: 3 }],
  [null, 'circle', { cx: 150, cy: 14, r: 9 }],
  [null, 'rect', { x: 146, y: 21, width: 8, height: 8, rx: 2 }],
  ['costas', 'path', { d: 'M150,25 L163,32 L157,44 L150,50 L143,44 L137,32Z' }],
  ['ombros', 'ellipse', { cx: 131, cy: 38, rx: 8, ry: 7 }],
  ['ombros', 'ellipse', { cx: 169, cy: 38, rx: 8, ry: 7 }],
  ['costas', 'path', { d: 'M148,48 L148,84 Q141,83 138,72 Q134,57 138,43 Q143,45 148,48Z' }],
  ['costas', 'path', { d: 'M152,48 L152,84 Q159,83 162,72 Q166,57 162,43 Q157,45 152,48Z' }],
  ['triceps', 'ellipse', { cx: 127, cy: 56, rx: 5, ry: 11 }],
  ['triceps', 'ellipse', { cx: 173, cy: 56, rx: 5, ry: 11 }],
  [null, 'ellipse', { cx: 124.5, cy: 80, rx: 4.5, ry: 12 }],
  [null, 'ellipse', { cx: 175.5, cy: 80, rx: 4.5, ry: 12 }],
  [null, 'circle', { cx: 123.5, cy: 96, r: 3.8 }],
  [null, 'circle', { cx: 176.5, cy: 96, r: 3.8 }],
  [null, 'rect', { x: 139, y: 86, width: 22, height: 8, rx: 3 }],
  ['pernas', 'ellipse', { cx: 143, cy: 104, rx: 8, ry: 9 }],
  ['pernas', 'ellipse', { cx: 157, cy: 104, rx: 8, ry: 9 }],
  ['pernas', 'ellipse', { cx: 142, cy: 132, rx: 7.5, ry: 17 }],
  ['pernas', 'ellipse', { cx: 158, cy: 132, rx: 7.5, ry: 17 }],
  ['pernas', 'ellipse', { cx: 142.5, cy: 164, rx: 6, ry: 13 }],
  ['pernas', 'ellipse', { cx: 157.5, cy: 164, rx: 6, ry: 13 }],
  [null, 'ellipse', { cx: 142.5, cy: 180, rx: 3.5, ry: 7 }],
  [null, 'ellipse', { cx: 157.5, cy: 180, rx: 3.5, ry: 7 }],
  [null, 'ellipse', { cx: 141, cy: 188, rx: 5.5, ry: 3 }],
  [null, 'ellipse', { cx: 159, cy: 188, rx: 5.5, ry: 3 }],
]

// Qual parte do desenho mostrar (é um "zoom" no viewBox do SVG)
const recortes = {
  frente: '14 2 72 108', // tronco de frente
  costas: '114 2 72 108', // tronco de costas
  tronco: '14 2 172 108', // tronco, frente e costas
  pernas: '32 100.5 136 95.5', // pernas, frente e costas
  inteiro: '0 0 200 196',
}

// niveis (opcional): { peito: 0.8, costas: 0.3, ... } de 0 a 1.
// Quanto maior, mais forte o verde (vira um "mapa de calor" dos músculos).
// onEscolher (opcional): deixa os músculos tocáveis; recebe o grupo tocado.
// cores (opcional): { peito: { cor: '#d28e05', forca: 0.8 }, ... } pinta cada grupo com a sua cor;
// forca (0 a 1) deixa a cor mais forte ou mais apagada. O grupo em "destaque" ganha contorno.
export default function Corpo({ destaque = [], niveis, cores, lado = 'inteiro', className = '', titulo, onEscolher }) {
  const id = 'corpo' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [x, y, largura, altura] = recortes[lado].split(' ')

  return (
    <svg
      className={`corpo ${className}`}
      viewBox={recortes[lado]}
      role="img"
      aria-label={titulo ?? `Músculos: ${destaque.join(', ')}`}
    >
      {/* Corta o que fica fora do recorte (senão aparecem pedaços do resto do corpo) */}
      <clipPath id={id}>
        <rect x={x} y={y} width={largura} height={altura} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {formas.map(([grupo, Tipo, atributos], i) => {
          let classe = 'corpo-neutro'
          if (grupo) classe = destaque.includes(grupo) ? 'corpo-ativo' : 'corpo-musculo'
          const nivel = niveis?.[grupo] ?? 0
          let estilo =
            grupo && nivel > 0
              ? { fill: `color-mix(in srgb, var(--destaque) ${Math.round(25 + 75 * nivel)}%, #3a3f46)` }
              : undefined
          if (cores && grupo) {
            const pintura = cores[grupo]
            classe = 'corpo-musculo'
            estilo = pintura
              ? { fill: `color-mix(in srgb, ${pintura.cor} ${Math.round(30 + 70 * pintura.forca)}%, #3a3f46)` }
              : undefined
            if (destaque.includes(grupo)) {
              classe = 'corpo-musculo corpo-escolhido'
              estilo = { fill: pintura?.cor ?? '#8b929b' }
            }
          }
          const tocavel = grupo && onEscolher
          return (
            <Tipo
              key={i}
              {...atributos}
              className={tocavel ? `${classe} corpo-tocavel` : classe}
              style={estilo}
              onClick={tocavel ? () => onEscolher(grupo) : undefined}
            />
          )
        })}
      </g>
    </svg>
  )
}
