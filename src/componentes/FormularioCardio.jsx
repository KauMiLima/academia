import { useEffect, useRef, useState } from 'react'
import Contador from './Contador'
import LerFotoCardio from './LerFotoCardio'
import { useCronometro } from '../hooks/useCronometro'
import { intervaloAlarme, pararAlarme, prepararAudio, tocarAlarme } from '../alarme'
import { formatarTempo, intensidade as textoIntensidade } from '../formatar'
import Icone from './Icone'

export default function FormularioCardio({ ex, onRegistrar }) {
  const cronometro = useCronometro()
  const [tempo, setTempo] = useState(ex.meta.tempo ?? '')
  const [versao, setVersao] = useState(0) // muda para os campos se atualizarem (cronômetro ou foto)
  const [intensidade, setIntensidade] = useState(ex.meta.intensidade ?? '')
  const [distancia, setDistancia] = useState('')
  const avisou = useRef(false)

  const metaSegundos = (ex.meta.tempo || 0) * 60
  const bateuMeta = metaSegundos > 0 && cronometro.segundos >= metaSegundos
  const progresso = metaSegundos ? Math.min(1, cronometro.segundos / metaSegundos) : 0

  // Chegou no tempo da meta: toca o alarme 3 vezes
  useEffect(() => {
    if (!bateuMeta || avisou.current) return
    avisou.current = true
    tocarAlarme()
    const a = setTimeout(() => tocarAlarme(), intervaloAlarme())
    const b = setTimeout(() => tocarAlarme(), intervaloAlarme() * 2)
    const fim = setTimeout(pararAlarme, intervaloAlarme() * 3)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
      clearTimeout(fim)
    }
  }, [bateuMeta])

  function iniciarOuPausar() {
    if (cronometro.rodando) {
      cronometro.pausar()
      // Ao pausar, joga os minutos do cronômetro no campo "Tempo"
      const minutos = Math.round(cronometro.segundos / 60)
      if (minutos > 0) {
        setTempo(minutos)
        setVersao((v) => v + 1)
      }
    } else {
      prepararAudio() // libera o som (exigência do iPhone)
      cronometro.iniciar()
    }
  }

  function zerar() {
    cronometro.zerar()
    avisou.current = false
  }

  const podeRegistrar = Number(tempo) > 0 && intensidade !== ''

  function enviar(e) {
    e.preventDefault()
    if (!podeRegistrar) return
    if (cronometro.rodando) cronometro.pausar()
    onRegistrar({
      tempo: Number(tempo),
      intensidade: Number(intensidade),
      distancia: distancia === '' ? null : Number(distancia),
      intensidadeNome: ex.intensidadeNome,
      unidade: ex.unidade,
    })
  }

  return (
    <form className="cartao" onSubmit={enviar} noValidate>
      <p className="cartao-titulo">Cardio</p>
      <p className="meta">
        Meta: <strong>{ex.meta.tempo} min</strong>
        {ex.meta.intensidade != null && (
          <>
            {' '}
            a <strong>{textoIntensidade(ex.meta.intensidade, ex.intensidadeNome, ex.unidade)}</strong>
          </>
        )}
      </p>

      <div className={`cronometro ${bateuMeta ? 'cronometro-meta' : ''}`}>
        <p className="cronometro-tempo">{formatarTempo(cronometro.segundos)}</p>
        <div className="descanso-barra">
          <div style={{ transform: `scaleX(${progresso})` }} />
        </div>
        {bateuMeta && (
          <p className="cronometro-aviso">
            <Icone nome="check-circle" /> Meta de tempo batida!
          </p>
        )}
        <div className="folha-botoes">
          <button type="button" className="botao" onClick={zerar} disabled={cronometro.segundos === 0}>
            Zerar
          </button>
          <button type="button" className="botao botao-principal" onClick={iniciarOuPausar}>
            {cronometro.rodando ? 'Pausar' : cronometro.segundos > 0 ? 'Continuar' : 'Iniciar'}
          </button>
        </div>
      </div>

      <p className="dica">Usou o timer da máquina? Tire uma foto do painel ou preencha abaixo.</p>

      <LerFotoCardio
        intensidadeNome={ex.intensidadeNome}
        onTempo={(min) => {
          setTempo(min)
          setVersao((v) => v + 1)
        }}
        onDistancia={(km) => {
          setDistancia(km)
          setVersao((v) => v + 1)
        }}
        onIntensidade={(n) => {
          setIntensidade(n)
          setVersao((v) => v + 1)
        }}
      />

      <div className="contadores">
        <Contador key={`tempo-${versao}`} rotulo="Tempo" valor={tempo} passo={1} onChange={setTempo} sufixo="min" />
        <Contador
          key={`intensidade-${versao}`}
          rotulo={ex.intensidadeNome}
          valor={intensidade}
          passo={ex.passoIntensidade}
          onChange={setIntensidade}
          sufixo={ex.unidade}
          decimal
        />
        <Contador key={`distancia-${versao}`} rotulo="Distância (opcional)" valor={distancia} passo={0.5} onChange={setDistancia} sufixo="km" decimal />
      </div>

      <button className="botao botao-principal" type="submit" disabled={!podeRegistrar}>
        Registrar cardio
      </button>
    </form>
  )
}
