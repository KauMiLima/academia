import { useEffect } from 'react'

// Mantém a tela do celular acesa durante o treino (Wake Lock API).
// Só funciona em HTTPS (site publicado) ou localhost.
export function useTelaLigada(ativo) {
  useEffect(() => {
    if (!ativo || !('wakeLock' in navigator)) return

    let trava = null
    let cancelado = false

    async function pedir() {
      try {
        trava = await navigator.wakeLock.request('screen')
        if (cancelado) trava.release()
      } catch {
        // bateria fraca ou navegador recusou: segue sem
      }
    }

    // O celular solta a trava quando você sai do app; pedimos de novo ao voltar
    function aoVoltar() {
      if (document.visibilityState === 'visible') pedir()
    }

    pedir()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      cancelado = true
      document.removeEventListener('visibilitychange', aoVoltar)
      trava?.release().catch(() => {})
    }
  }, [ativo])
}
