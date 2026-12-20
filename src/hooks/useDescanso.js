import { useEffect, useState } from 'react'
import { intervaloAlarme, pararAlarme, tocarAlarme } from '../alarme'
import { agendarAlarme, cancelarAlarme } from '../notificacoes'

// Timer de descanso.
// Em vez de contar segundo a segundo, guardamos o horário em que o descanso
// TERMINA. Assim, se o celular pausar o app, a conta continua certa.
export function useDescanso() {
  const [fimEm, setFimEm] = useState(null)
  const [total, setTotal] = useState(0)
  const [agora, setAgora] = useState(() => Date.now())
  const [tocando, setTocando] = useState(false)

  // Atualiza o relógio enquanto o descanso está rodando
  useEffect(() => {
    if (!fimEm) return
    const id = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(id)
  }, [fimEm])

  const restante = fimEm ? Math.max(0, Math.ceil((fimEm - agora) / 1000)) : 0

  // Chegou a zero: dispara o alarme
  useEffect(() => {
    if (fimEm && restante === 0) {
      setFimEm(null)
      setTocando(true)
      // App aberto na hora: toca aqui e cancela a notificação do servidor
      if (document.visibilityState === 'visible') cancelarAlarme()
    }
  }, [fimEm, restante])

  // Alarme repete até você parar (ou por 30 segundos)
  useEffect(() => {
    if (!tocando) return
    tocarAlarme()
    const repetir = setInterval(() => tocarAlarme(), intervaloAlarme())
    const desligar = setTimeout(() => setTocando(false), 30000)
    return () => {
      clearInterval(repetir)
      clearTimeout(desligar)
      pararAlarme() // tira da Central de Controle e devolve o som da sua música
    }
  }, [tocando])

  function iniciar(segundos) {
    const agoraMesmo = Date.now()
    setTocando(false)
    setAgora(agoraMesmo)
    setTotal(segundos)
    setFimEm(agoraMesmo + segundos * 1000)
    agendarAlarme(agoraMesmo + segundos * 1000) // para tocar mesmo com a tela bloqueada
  }

  function somar(segundos) {
    if (!fimEm) return
    setFimEm(fimEm + segundos * 1000)
    setTotal((t) => t + segundos)
    agendarAlarme(fimEm + segundos * 1000) // reagenda com o horário novo
  }

  function parar() {
    if (fimEm) cancelarAlarme()
    setFimEm(null)
    setTocando(false)
  }

  return { ativo: fimEm !== null, restante, total, tocando, iniciar, somar, parar }
}
