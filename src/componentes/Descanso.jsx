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
  const rolagemInicial = useRef(window.scrollY)

  // Rolou a tela para baixo? O painel encolhe e vira uma barrinha (dá pra ver o resto do treino)
  useEffect(() => {
    rolagemInicial.current = window.scrollY
    function aoRolar() {
      if (window.scrollY > rolagemInicial.current + 24) setCompacto(true)
    }
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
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

  if (compacto) {
    return (
      <div className="descanso descanso-compacto">
        <div className="descanso-barra descanso-barra-topo">
          <div style={{ transform: `scaleX(${progresso})` }} />
        </div>
        <button
          className="descanso-compacto-tempo"
          onClick={() => {
            rolagemInicial.current = window.scrollY
            setCompacto(false)
          }}
          aria-label="Abrir o descanso"
        >
          <span className="descanso-sub">Descanso</span>
          <strong>{formatarTempo(descanso.restante)}</strong>
          <Icone nome="chevron-up" />
        </button>
        <button className="botao" onClick={() => descanso.somar(15)}>
          +15s
        </button>
        <button className="botao" onClick={descanso.parar}>
          Pular descanso
        </button>
      </div>
    )
  }

  return (
    <div className="descanso">
      <button className="descanso-minimizar" onClick={() => setCompacto(true)} aria-label="Diminuir o descanso">
        <Icone nome="chevron-down" />
      </button>
      <p className="descanso-sub">Descansando</p>
      <p className="descanso-tempo">{formatarTempo(descanso.restante)}</p>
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
  )
}

// iPhone com o app aberto no Safari (e não pelo ícone da tela inicial)
const iphoneNoNavegador = () => /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone
