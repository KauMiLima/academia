// Teclado do celular: no iPhone o teclado abre POR CIMA da tela, sem diminuir a página,
// e só avisa o tamanho dele depois que já terminou de abrir. Se a gente esperar esse aviso,
// o painel pula atrasado. Então:
// 1. assim que você toca num campo, o painel já começa a subir junto com o teclado,
//    usando a altura do teclado da última vez (fica guardada);
// 2. quando o iPhone avisa a altura certa, só faz um ajuste fino.
const CHAVE = 'academia:altura-teclado'

const ehCampoDeTexto = (el) =>
  el?.tagName === 'TEXTAREA' ||
  (el?.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button', 'submit', 'file'].includes(el.type))

export function acompanharTeclado() {
  // só em celular (tela de toque); no computador não tem teclado na tela
  if (!window.matchMedia?.('(pointer: coarse)').matches) return
  const raiz = document.documentElement
  const vv = window.visualViewport
  let estimado = Number(localStorage.getItem(CHAVE)) || Math.round(window.screen.height * 0.38)

  function definir(px) {
    raiz.style.setProperty('--teclado', `${px}px`)
    raiz.classList.toggle('teclado-aberto', px > 0)
  }

  let conferir = 0
  document.addEventListener('focusin', (e) => {
    if (!ehCampoDeTexto(e.target)) return
    definir(estimado)
    // se o teclado acabou não abrindo (às vezes o iPhone não abre sozinho), o painel volta
    clearTimeout(conferir)
    conferir = setTimeout(() => {
      if (vv && window.innerHeight - vv.height < 120) definir(0)
    }, 900)
  })

  document.addEventListener('focusout', () => {
    // espera um pouco: se você só passou para outro campo, o teclado continua aberto
    setTimeout(() => {
      if (!ehCampoDeTexto(document.activeElement)) definir(0)
    }, 60)
  })

  vv?.addEventListener('resize', () => {
    const real = Math.round(window.innerHeight - vv.height - vv.offsetTop)
    if (real > 120) {
      estimado = real
      localStorage.setItem(CHAVE, String(real))
      definir(real)
    } else if (!ehCampoDeTexto(document.activeElement)) {
      definir(0)
    }
  })
}
