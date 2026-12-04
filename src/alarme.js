// Alarme do descanso.
// Antes usávamos a Web Audio API, mas ela sai baixa e o iPhone/Android
// às vezes "suspende" o áudio. Agora geramos um arquivo de som (WAV) aqui
// mesmo, em JavaScript, e tocamos com um <audio>, que sai como mídia (mais alto).

let audio = null

// Cria um bipe alto: 3 bipes alternando 2000 Hz e 2600 Hz.
// Essa faixa de frequência é onde o alto-falante do celular soa mais forte.
function criarSomDoAlarme() {
  const taxa = 22050 // amostras por segundo
  const bipes = [
    { inicio: 0.0, duracao: 0.22, freq: 2000 },
    { inicio: 0.3, duracao: 0.22, freq: 2600 },
    { inicio: 0.6, duracao: 0.22, freq: 2000 },
    { inicio: 0.9, duracao: 0.22, freq: 2600 },
  ]
  const total = Math.ceil(taxa * 1.2)
  const amostras = new Int16Array(total)

  for (const bipe of bipes) {
    const comeco = Math.floor(bipe.inicio * taxa)
    const tamanho = Math.floor(bipe.duracao * taxa)
    for (let i = 0; i < tamanho; i++) {
      const t = i / taxa
      // onda quadrada "suavizada" (soa mais alto que uma senoidal)
      const onda = Math.tanh(4 * Math.sin(2 * Math.PI * bipe.freq * t))
      // rampa de 5 ms no começo e fim para não estalar
      const rampa = Math.min(1, i / (taxa * 0.005), (tamanho - i) / (taxa * 0.005))
      amostras[comeco + i] = onda * rampa * 32767 * 0.95
    }
  }

  // Monta o cabeçalho WAV (formato PCM 16 bits, mono)
  const buffer = new ArrayBuffer(44 + amostras.length * 2)
  const v = new DataView(buffer)
  const texto = (pos, s) => [...s].forEach((c, i) => v.setUint8(pos + i, c.charCodeAt(0)))
  texto(0, 'RIFF')
  v.setUint32(4, 36 + amostras.length * 2, true)
  texto(8, 'WAVE')
  texto(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, taxa, true)
  v.setUint32(28, taxa * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  texto(36, 'data')
  v.setUint32(40, amostras.length * 2, true)
  amostras.forEach((a, i) => v.setInt16(44 + i * 2, a, true))

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
}

// Precisa ser chamado num toque seu (o celular só libera som assim).
// Toca o som mudo uma vez para "destravar" o <audio>.
export function prepararAudio() {
  try {
    // No iPhone (Safari 17+), faz o som tocar como mídia
    if (navigator.audioSession) navigator.audioSession.type = 'playback'

    if (!audio) {
      audio = new Audio(criarSomDoAlarme())
      audio.preload = 'auto'
    }
    audio.muted = true
    audio
      .play()
      .then(() => {
        audio.pause()
        audio.currentTime = 0
        audio.muted = false
      })
      .catch(() => {
        audio.muted = false
      })
  } catch {
    // navegador sem suporte a áudio
  }
}

export function tocarAlarme() {
  try {
    navigator.vibrate?.([400, 200, 400]) // só funciona no Android
  } catch {
    // ignora
  }
  if (!audio) return
  audio.muted = false
  audio.volume = 1
  audio.currentTime = 0
  audio.play().catch(() => {})
}
