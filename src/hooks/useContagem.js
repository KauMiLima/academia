import { useEffect, useState } from 'react'

// Faz um número "subir contando" de 0 até o valor (ex.: +135 XP)
export function useContagem(valor, duracao = 900) {
  const semAnimacao =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [atual, setAtual] = useState(semAnimacao ? valor : 0)

  useEffect(() => {
    if (semAnimacao) return
    let quadro
    const inicio = performance.now()
    function passo(agora) {
      const t = Math.min(1, (agora - inicio) / duracao)
      const suave = 1 - (1 - t) ** 3 // começa rápido e desacelera no fim
      setAtual(Math.round(valor * suave))
      if (t < 1) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [valor, duracao, semAnimacao])

  return atual
}
