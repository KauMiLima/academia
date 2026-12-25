// Teclado do celular: o iPhone abre o teclado POR CIMA da tela, sem diminuir a página.
// Aqui a gente lê o pedaço da tela que continua visível (visualViewport)
// e guarda em variáveis CSS, para os painéis de baixo subirem junto com o teclado.
export function acompanharTeclado() {
  const vv = window.visualViewport
  if (!vv) return
  const raiz = document.documentElement

  function atualizar() {
    raiz.style.setProperty('--vv-top', `${vv.offsetTop}px`)
    raiz.style.setProperty('--vv-altura', `${vv.height}px`)
    // teclado aberto = sobrou bem menos tela do que a janela tem
    raiz.classList.toggle('teclado-aberto', window.innerHeight - vv.height > 120)
  }

  vv.addEventListener('resize', atualizar)
  vv.addEventListener('scroll', atualizar)
  atualizar()
}
