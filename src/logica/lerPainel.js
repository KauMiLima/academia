// Lê os números do painel da esteira/bicicleta a partir de uma foto.
// Usa o Tesseract.js (OCR que roda no próprio celular, sem mandar a foto pra lugar nenhum).
// Ele é baixado da internet só na primeira vez que você usa (alguns MB).

const URL_TESSERACT = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'

let carregando = null

// Carrega o script do Tesseract uma vez só
function carregarTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract)
  carregando ??= new Promise((resolver, rejeitar) => {
    const script = document.createElement('script')
    script.src = URL_TESSERACT
    script.onload = () => resolver(window.Tesseract)
    script.onerror = () => {
      carregando = null
      rejeitar(new Error('Sem internet para baixar o leitor de fotos.'))
    }
    document.head.appendChild(script)
  })
  return carregando
}

// Deixa a foto mais fácil de ler: menor, preto e branco, alto contraste
// e com o número escuro no fundo claro (painéis costumam ser o contrário).
async function prepararImagem(arquivo) {
  const imagem = await createImageBitmap(arquivo)
  const escala = Math.min(1, 1000 / Math.max(imagem.width, imagem.height)) // tamanho fixo: o leitor fica mais estável
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(imagem.width * escala)
  canvas.height = Math.round(imagem.height * escala)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height)

  const dados = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const px = dados.data
  const cinza = new Uint8Array(px.length / 4)
  const histograma = new Array(256).fill(0)
  for (let i = 0; i < cinza.length; i++) {
    const g = Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2])
    cinza[i] = g
    histograma[g]++
  }

  // Limiar automático (método de Otsu): separa "número" de "fundo"
  const total = cinza.length
  let soma = 0
  for (let t = 0; t < 256; t++) soma += t * histograma[t]
  let somaFundo = 0
  let pesoFundo = 0
  let melhor = 0
  let limiar = 128
  for (let t = 0; t < 256; t++) {
    pesoFundo += histograma[t]
    if (!pesoFundo) continue
    const pesoFrente = total - pesoFundo
    if (!pesoFrente) break
    somaFundo += t * histograma[t]
    const mediaFundo = somaFundo / pesoFundo
    const mediaFrente = (soma - somaFundo) / pesoFrente
    const variancia = pesoFundo * pesoFrente * (mediaFundo - mediaFrente) ** 2
    if (variancia > melhor) {
      melhor = variancia
      limiar = t
    }
  }

  // Se a maior parte da foto é escura (painel de LED), inverte as cores
  const claros = cinza.filter((g) => g > limiar).length
  const inverter = claros < total / 2
  let pb = new Uint8Array(total)
  for (let i = 0; i < total; i++) {
    const v = cinza[i] > limiar ? 255 : 0
    pb[i] = inverter ? 255 - v : v
  }

  // Painéis usam números de "7 segmentos", com espacinhos entre os traços.
  // Engrossar o preto um pouco junta os traços e o leitor acerta bem mais.
  pb = engrossar(pb, canvas.width, canvas.height, 1)

  for (let i = 0; i < total; i++) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = pb[i]
  ctx.putImageData(dados, 0, 0)
  return canvas
}

// "Filtro de mínimo": cada pixel vira o mais escuro da vizinhança (raio r)
function engrossar(img, largura, altura, r) {
  const temp = new Uint8Array(img.length)
  const saida = new Uint8Array(img.length)
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      let min = 255
      for (let k = Math.max(0, x - r); k <= Math.min(largura - 1, x + r); k++) min = Math.min(min, img[y * largura + k])
      temp[y * largura + x] = min
    }
  }
  for (let x = 0; x < largura; x++) {
    for (let y = 0; y < altura; y++) {
      let min = 255
      for (let k = Math.max(0, y - r); k <= Math.min(altura - 1, y + r); k++) min = Math.min(min, temp[k * largura + x])
      saida[y * largura + x] = min
    }
  }
  return saida
}

// Separa o que parece tempo (25:30) dos outros números (3.20, 8.5...)
export function interpretar(texto) {
  let tempoMin = null
  const semTempos = texto.replace(/(\d{1,2}):(\d{2})(?::(\d{2}))?/g, (_, a, b, c) => {
    // h:mm:ss  ou  mm:ss
    const minutos = c != null ? Number(a) * 60 + Number(b) + Number(c) / 60 : Number(a) + Number(b) / 60
    if (tempoMin == null && minutos > 0) tempoMin = Math.round(minutos)
    return ' '
  })

  const numeros = []
  for (const m of semTempos.matchAll(/\d+(?:[.,]\d+)?/g)) {
    const n = Number(m[0].replace(',', '.'))
    if (n > 0 && n < 1000 && !numeros.includes(n)) numeros.push(n)
  }
  return { tempoMin, numeros: numeros.slice(0, 8) }
}

// Lê a foto e devolve { tempoMin, numeros }. aoProgredir recebe de 0 a 1.
export async function lerPainel(arquivo, aoProgredir = () => {}) {
  const Tesseract = await carregarTesseract()
  const canvas = await prepararImagem(arquivo)
  const worker = await Tesseract.createWorker('eng', 1, {
    logger: (m) => m.status === 'recognizing text' && aoProgredir(m.progress),
  })
  try {
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789:.,', // só números
      tessedit_pageseg_mode: '11', // texto espalhado pela imagem (como num painel)
    })
    const { data } = await worker.recognize(canvas)
    return interpretar(data.text)
  } finally {
    await worker.terminate()
  }
}
