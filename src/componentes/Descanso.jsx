import { useEffect, useRef, useState } from 'react'
import { formatarTempo } from '../formatar'
import Icone from './Icone'
import { ativarPush, agendarAlarme, pushAtivo, suportaPush } from '../notificacoes'

// Painel do descanso que aparece embaixo da tela
export default function Descanso({ descanso }) {
  if (descanso.tocando) {
    return (
      <div className="descanso descanso-fim" role="alert">
        <p className="descanso-titulo">Descanso acabou!</p>
        <p className="descanso-sub">Bora pra próxima série</p>
        <button className="botao botao-principal" onClick={descanso.parar}>
          Parar alarme
        </button>
      </div>
    )
  }

  if (!descanso.ativo) return null

  return <PainelDescanso descanso={descanso} />
}

function PainelDescanso({ descanso }) {
  const [push, setPush] = useState(pushAtivo)
  const [erro, setErro] = useState('')
  const [compacto, setCompacto] = useState(false)
  const painel = useRef(null)
  const linha = useRef(null)
  const estado = useRef({ inicio: 0, p: 0, compacto: false })

  // Quanto o painel desce até sobrar só a barrinha de baixo
  const distancia = () => Math.max(1, painel.current.offsetHeight - linha.current.offsetHeight)

  // p vai de 0 (aberto) a 1 (barrinha). Sem "animar", segue o dedo; com, desliza sozinho.
  function aplicar(p, animar) {
    const el = painel.current
    if (!el) return
    el.dataset.animando = animar ? 'sim' : '' // atributo (e não classe) para o React não apagar ao re-renderizar
    el.style.setProperty('--desce', `${distancia()}px`)
    el.style.setProperty('--p', p)
    estado.current.p = p
  }

  function encolher(sim) {
    aplicar(sim ? 1 : 0, true)
    estado.current.compacto = sim
    estado.current.inicio = window.scrollY
    setCompacto(sim)
  }

  // O painel abaixa junto com a rolagem da tela. Quando você solta, ele termina o movimento.
  useEffect(() => {
    const e = estado.current
    e.inicio = window.scrollY
    let quadro = 0
    let parou = 0

    function aoRolar() {
      if (e.compacto) return
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(() => {
        const y = window.scrollY
        if (y < e.inicio) e.inicio = y // subiu a tela: recomeça a conta daqui
        const p = Math.min(1, Math.max(0, (y - e.inicio) / distancia()))
        aplicar(p, false)
        if (p === 1) encolher(true)
      })
      clearTimeout(parou)
      parou = setTimeout(() => {
        if (!e.compacto && e.p > 0) encolher(e.p > 0.35)
      }, 140)
    }

    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => {
      window.removeEventListener('scroll', aoRolar)
      cancelAnimationFrame(quadro)
      clearTimeout(parou)
    }
  }, [])

  async function ativar() {
    try {
      await ativarPush()
      setPush(true)
      agendarAlarme(Date.now() + descanso.restante * 1000) // já vale para este descanso
    } catch (e) {
      setErro(e.message || 'Não deu para ativar as notificações.')
    }
  }

  const progresso = descanso.total ? 1 - descanso.restante / descanso.total : 0
  const tempo = formatarTempo(descanso.restante)

  return (
    <div ref={painel} className={`descanso descanso-deslizante ${compacto ? 'esta-compacto' : ''}`}>
      {/* Barrinha: aparece no alto do painel conforme ele desce */}
      <div ref={linha} className="descanso-linha" aria-hidden={!compacto}>
        <div className="descanso-barra descanso-barra-topo">
          <div style={{ transform: `scaleX(${progresso})` }} />
        </div>
        <button
          className="descanso-compacto-tempo"
          onClick={() => encolher(false)}
          aria-label="Abrir o descanso"
          tabIndex={compacto ? 0 : -1}
        >
          <span className="descanso-sub">Descanso</span>
          <strong>{tempo}</strong>
          <Icone nome="chevron-up" />
        </button>
        <button className="botao" onClick={() => descanso.somar(15)} tabIndex={compacto ? 0 : -1}>
          +15s
        </button>
        <button className="botao" onClick={descanso.parar} tabIndex={compacto ? 0 : -1}>
          Pular
        </button>
      </div>

      {/* Painel completo */}
      <div className="descanso-cheio" aria-hidden={compacto}>
        <button className="descanso-minimizar" onClick={() => encolher(true)} aria-label="Diminuir o descanso">
          <Icone nome="chevron-down" />
        </button>
        <p className="descanso-sub">Descansando</p>
        <p className="descanso-tempo">{tempo}</p>
        <div className="descanso-barra">
          <div style={{ transform: `scaleX(${progresso})` }} />
        </div>
        <div className="descanso-botoes">
          <button className="botao" onClick={() => descanso.somar(15)}>
            +15s
          </button>
          <button className="botao" onClick={descanso.parar}>
            Pular
          </button>
        </div>

        {suportaPush() && !push && (
          <button className="link link-forte" onClick={ativar}>
            <Icone nome="bell" /> Tocar também com a tela bloqueada
          </button>
        )}
        {push && <p className="dica descanso-dica">Pode bloquear a tela: o alarme chega por notificação.</p>}
        {!suportaPush() && iphoneNoNavegador() && (
          <p className="dica descanso-dica">
            Para o alarme tocar com a tela bloqueada, adicione o app à tela inicial (Compartilhar → Adicionar à Tela de
            Início).
          </p>
        )}
        {erro && <p className="aviso aviso-manter">{erro}</p>}
      </div>
    </div>
  )
}

// iPhone com o app aberto no Safari (e não pelo ícone da tela inicial)
const iphoneNoNavegador = () => /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone
