import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID } from '../config'
import { entrarComGoogle, estadoSync, googleConfigurado, lerSessao, sair, sincronizar } from '../conta'
import Icone from './Icone'

// Carrega o script do "Entrar com o Google" uma vez só
let carregandoGoogle = null
function carregarGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve()
  carregandoGoogle ??= new Promise((resolver, rejeitar) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = resolver
    script.onerror = () => {
      carregandoGoogle = null
      rejeitar(new Error('Sem internet para carregar o login do Google.'))
    }
    document.head.appendChild(script)
  })
  return carregandoGoogle
}

const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

// Cartão "Salvar na nuvem": entrar com o Google, ver se está sincronizado, sair
export default function ContaNuvem() {
  const [sessao, setSessao] = useState(lerSessao)
  const [sync, setSync] = useState(estadoSync)
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)
  const botao = useRef(null)

  // Acompanha o estado da sincronização
  useEffect(() => {
    const ouvir = (e) => {
      setSync(e.detail)
      setSessao(lerSessao())
    }
    window.addEventListener('academia:sync-estado', ouvir)
    return () => window.removeEventListener('academia:sync-estado', ouvir)
  }, [])

  // Desenha o botão do Google quando não está logado
  useEffect(() => {
    if (sessao || !googleConfigurado()) return
    let cancelado = false
    carregarGoogle()
      .then(() => {
        if (cancelado || !botao.current) return
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          ux_mode: 'popup',
          callback: async ({ credential }) => {
            setEntrando(true)
            setErro('')
            try {
              await entrarComGoogle(credential)
              setSessao(lerSessao())
            } catch (falha) {
              setErro(falha.message || 'Não deu para entrar.')
            } finally {
              setEntrando(false)
            }
          },
        })
        window.google.accounts.id.renderButton(botao.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          locale: 'pt-BR',
          width: 280,
        })
      })
      .catch((falha) => setErro(falha.message))
    return () => {
      cancelado = true
    }
  }, [sessao])

  function sairDaConta() {
    if (!confirm('Sair da conta? Seus treinos continuam salvos neste celular e na nuvem.')) return
    sair()
    setSessao(null)
  }

  if (!sessao) {
    return (
      <section className="cartao conta">
        <p className="cartao-titulo titulo-icone">
          <Icone nome="cloud" className="icone-destaque" /> Salvar na nuvem
        </p>
        <p className="exercicio-detalhe">
          Entre com o Google para guardar seus treinos online. Trocou de celular ou limpou o navegador? É só entrar de
          novo que está tudo lá.
        </p>
        {googleConfigurado() ? (
          <div className="conta-botao" ref={botao} />
        ) : (
          <p className="aviso aviso-manter">
            Falta configurar o login: coloque o ID do cliente do Google em src/config.js (veja worker/README.md).
          </p>
        )}
        {entrando && <p className="dica">Entrando e juntando seus treinos...</p>}
        {erro && <p className="aviso aviso-manter">{erro}</p>}
      </section>
    )
  }

  const { usuario } = sessao
  const textoSync = {
    sincronizando: 'Sincronizando...',
    ok: sync.quando ? `Sincronizado às ${hora(sync.quando)}` : 'Sincronizado',
    erro: sync.mensagem,
    offline: sync.mensagem,
    parado: sync.quando ? `Última sincronização às ${hora(sync.quando)}` : 'Ainda não sincronizado',
  }[sync.situacao]

  return (
    <section className="cartao conta">
      <div className="conta-usuario">
        {usuario.foto ? (
          <img src={usuario.foto} alt="" className="conta-foto" referrerPolicy="no-referrer" />
        ) : (
          <span className="conta-foto conta-inicial">{(usuario.nome || usuario.email || '?')[0]}</span>
        )}
        <span className="exercicio-info">
          <span className="exercicio-nome">{usuario.nome || 'Sua conta'}</span>
          <span className="exercicio-detalhe">{usuario.email}</span>
        </span>
      </div>
      <p className={`conta-status ${sync.situacao === 'erro' ? 'conta-status-erro' : ''}`}>
        <Icone nome={sync.situacao === 'erro' ? 'cloud-off' : 'cloud'} /> {textoSync}
      </p>
      <div className="folha-botoes">
        <button className="botao" onClick={sairDaConta}>
          Sair
        </button>
        <button className="botao" onClick={() => sincronizar()} disabled={sync.situacao === 'sincronizando'}>
          Sincronizar agora
        </button>
      </div>
    </section>
  )
}
