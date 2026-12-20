// Som do alarme do descanso.
// Os sons são gerados aqui mesmo, em JavaScript (viram um arquivo WAV na memória),
// e tocados com um <audio>, que sai como mídia (mais alto que a Web Audio).
//
// Cuidados com o iPhone:
// - O som só é liberado depois de um toque seu: por isso prepararAudio() roda ao registrar a série.
// - audioSession "transient": o alarme só abaixa a sua música por um instante (não para a música).
// - Ao parar o alarme, "descarregamos" o áudio, senão ele fica na Central de Controle como se
//   fosse uma música pausada.

const CHAVE_SOM = 'academia:som-alarme'

export const SONS_ALARME = [
  { id: 'sino', nome: 'Sino suave' },
  { id: 'marimba', nome: 'Marimba' },
  { id: 'bipe', nome: 'Bipe clássico' },
]

export function somEscolhido() {
  try {
    const id = localStorage.getItem(CHAVE_SOM)
    return SONS_ALARME.some((s) => s.id === id) ? id : 'sino'
  } catch {
    return 'sino'
  }
}

export function escolherSom(id) {
  try {
    localStorage.setItem(CHAVE_SOM, id)
  } catch {
    // sem espaço: fica o padrão
  }
}

// ---------- Geração dos sons ----------
const TAXA = 22050 // amostras por segundo

// Uma "nota" com harmônicos e um final que vai sumindo (decaimento)
function nota(amostras, inicio, freq, { duracao, decaimento, harmonicos }) {
  const comeco = Math.floor(inicio * TAXA)
  const tamanho = Math.floor(duracao * TAXA)
  for (let i = 0; i < tamanho && comeco + i < amostras.length; i++) {
    const t = i / TAXA
    const ataque = Math.min(1, t / 0.004) // 4 ms para não estalar
    const envelope = ataque * Math.exp(-t / decaimento)
    let v = 0
    for (const [multiplo, volume] of harmonicos) v += volume * Math.sin(2 * Math.PI * freq * multiplo * t)
    amostras[comeco + i] += v * envelope
  }
}

function gerarSom(id) {
  if (id === 'bipe') {
    // o bipe antigo, um pouco mais baixo
    const amostras = new Float32Array(Math.ceil(TAXA * 1.2))
    for (const [inicio, freq] of [[0, 2000], [0.3, 2600], [0.6, 2000], [0.9, 2600]]) {
      const comeco = Math.floor(inicio * TAXA)
      const tamanho = Math.floor(0.22 * TAXA)
      for (let i = 0; i < tamanho; i++) {
        const rampa = Math.min(1, i / (TAXA * 0.005), (tamanho - i) / (TAXA * 0.005))
        amostras[comeco + i] = Math.tanh(4 * Math.sin((2 * Math.PI * freq * i) / TAXA)) * rampa * 0.7
      }
    }
    return amostras
  }

  if (id === 'marimba') {
    // duas notas de madeira, curtas e "redondas" (Sol e Dó)
    const amostras = new Float32Array(Math.ceil(TAXA * 1.1))
    const timbre = { duracao: 0.9, decaimento: 0.22, harmonicos: [[1, 1], [4, 0.25], [10, 0.05]] }
    nota(amostras, 0, 784, timbre)
    nota(amostras, 0.16, 1046.5, timbre)
    nota(amostras, 0.5, 784, timbre)
    nota(amostras, 0.66, 1046.5, timbre)
    return normalizar(amostras)
  }

  // sino: três notas subindo (Dó, Mi, Sol), com timbre de sino e final longo
  const amostras = new Float32Array(Math.ceil(TAXA * 1.8))
  const timbre = { duracao: 1.4, decaimento: 0.45, harmonicos: [[1, 1], [2, 0.3], [2.76, 0.12]] }
  nota(amostras, 0, 1046.5, timbre)
  nota(amostras, 0.18, 1318.5, timbre)
  nota(amostras, 0.36, 1568, timbre)
  return normalizar(amostras)
}

function normalizar(amostras, pico = 0.85) {
  const maior = amostras.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1
  return amostras.map((v) => (v / maior) * pico)
}

// Transforma as amostras num arquivo WAV (PCM 16 bits, mono)
function paraWav(amostras) {
  const buffer = new ArrayBuffer(44 + amostras.length * 2)
  const v = new DataView(buffer)
  const texto = (pos, s) => [...s].forEach((c, i) => v.setUint8(pos + i, c.charCodeAt(0)))
  texto(0, 'RIFF')
  v.setUint32(4, 36 + amostras.length * 2, true)
  texto(8, 'WAVE')
  texto(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, TAXA, true)
  v.setUint32(28, TAXA * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  texto(36, 'data')
  v.setUint32(40, amostras.length * 2, true)
  amostras.forEach((a, i) => v.setInt16(44 + i * 2, Math.round(a * 32767), true))
  return new Blob([buffer], { type: 'audio/wav' })
}

const urls = {}
function urlDoSom(id) {
  urls[id] ??= URL.createObjectURL(paraWav(gerarSom(id)))
  return urls[id]
}

// De quanto em quanto tempo o alarme repete (ms)
export const intervaloAlarme = () => ({ sino: 2200, marimba: 1600, bipe: 1500 })[somEscolhido()]

// ---------- Tocar ----------
let audio = null

function prepararSessao() {
  // Safari 17+: som curto que só abaixa a música por um instante
  if (navigator.audioSession) navigator.audioSession.type = 'transient'
}

// Precisa ser chamado num toque seu: "destrava" o <audio> tocando em silêncio
export function prepararAudio() {
  try {
    prepararSessao()
    audio ??= new Audio()
    audio.src = urlDoSom(somEscolhido())
    audio.muted = true
    audio
      .play()
      .then(() => pararAlarme())
      .catch(() => {})
  } catch {
    // navegador sem suporte a áudio
  }
}

export function tocarAlarme(id = somEscolhido()) {
  try {
    navigator.vibrate?.([400, 200, 400]) // só funciona no Android
  } catch {
    // ignora
  }
  if (!audio) return
  prepararSessao()
  if (!audio.src.endsWith(urlDoSom(id))) audio.src = urlDoSom(id)
  audio.muted = false
  audio.volume = 1
  audio.currentTime = 0
  audio.play().catch(() => {})
}

// Para e "descarrega" o áudio: some da Central de Controle e a sua música volta ao normal
export function pararAlarme() {
  if (!audio) return
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  audio.muted = false
  try {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = 'none'
    }
  } catch {
    // ignora
  }
}

// Botão "Ouvir" da escolha de som (é um toque, então pode tocar direto)
export function ouvirSom(id) {
  prepararSessao()
  audio ??= new Audio()
  audio.src = urlDoSom(id)
  audio.muted = false
  audio.currentTime = 0
  audio.play().catch(() => {})
  clearTimeout(ouvirSom.timer)
  ouvirSom.timer = setTimeout(pararAlarme, 2500)
}
