// Som do alarme feito com a Web Audio API (não precisa de arquivo de áudio).
// O iPhone só libera som depois de um toque do usuário,
// por isso chamamos prepararAudio() quando você registra a série.
let contexto = null

export function prepararAudio() {
  try {
    if (!contexto) {
      const Contexto = window.AudioContext || window.webkitAudioContext
      contexto = new Contexto()
    }
    if (contexto.state === 'suspended') contexto.resume()
  } catch {
    // navegador sem suporte a áudio
  }
}

export function tocarAlarme() {
  try {
    navigator.vibrate?.([300, 150, 300]) // só funciona no Android
  } catch {
    // ignora
  }
  if (!contexto) return

  const inicio = contexto.currentTime
  // três bipes curtos
  for (const atraso of [0, 0.25, 0.5]) {
    const oscilador = contexto.createOscillator()
    const volume = contexto.createGain()
    oscilador.type = 'square'
    oscilador.frequency.value = 880
    volume.gain.setValueAtTime(0.0001, inicio + atraso)
    volume.gain.exponentialRampToValueAtTime(0.3, inicio + atraso + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, inicio + atraso + 0.18)
    oscilador.connect(volume).connect(contexto.destination)
    oscilador.start(inicio + atraso)
    oscilador.stop(inicio + atraso + 0.2)
  }
}
