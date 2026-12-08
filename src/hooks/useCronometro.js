import { useEffect, useState } from 'react'

// Cronômetro que conta para cima, com pausa.
// Igual ao descanso: guardamos horários, não contamos segundo a segundo.
export function useCronometro() {
  const [inicio, setInicio] = useState(null) // quando apertou "Iniciar"
  const [acumulado, setAcumulado] = useState(0) // tempo de antes da última pausa (ms)
  const [agora, setAgora] = useState(() => Date.now())

  useEffect(() => {
    if (!inicio) return
    const id = setInterval(() => setAgora(Date.now()), 500)
    return () => clearInterval(id)
  }, [inicio])

  const ms = acumulado + (inicio ? agora - inicio : 0)

  function iniciar() {
    const t = Date.now()
    setAgora(t)
    setInicio(t)
  }

  function pausar() {
    setAcumulado((a) => a + Date.now() - inicio)
    setInicio(null)
  }

  function zerar() {
    setInicio(null)
    setAcumulado(0)
  }

  return { rodando: inicio !== null, segundos: Math.floor(ms / 1000), iniciar, pausar, zerar }
}
