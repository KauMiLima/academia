import { useRef, useState } from 'react'
import { lerPainel } from '../logica/lerPainel'
import Icone from './Icone'

// Botão "Ler foto do painel": preenche o tempo sozinho e mostra os outros
// números encontrados para você dizer o que é cada um.
export default function LerFotoCardio({ intensidadeNome, onTempo, onDistancia, onIntensidade }) {
  const seletor = useRef(null)
  const [estado, setEstado] = useState('parado') // parado | lendo | pronto | erro
  const [progresso, setProgresso] = useState(0)
  const [resultado, setResultado] = useState(null)
  const [foto, setFoto] = useState(null)
  const [escolhido, setEscolhido] = useState(null) // número tocado
  const [erro, setErro] = useState('')

  async function ler(e) {
    const arquivo = e.target.files[0]
    e.target.value = ''
    if (!arquivo) return
    if (foto) URL.revokeObjectURL(foto)
    setFoto(URL.createObjectURL(arquivo))
    setEstado('lendo')
    setProgresso(0)
    setEscolhido(null)
    try {
      const lido = await lerPainel(arquivo, setProgresso)
      if (lido.tempoMin) onTempo(lido.tempoMin)
      setResultado(lido)
      setEstado('pronto')
    } catch (falha) {
      setErro(falha.message || 'Não consegui ler a foto.')
      setEstado('erro')
    }
  }

  function usarComo(destino) {
    if (destino === 'distancia') onDistancia(escolhido)
    else onIntensidade(escolhido)
    setEscolhido(null)
  }

  const nadaLido = resultado && !resultado.tempoMin && resultado.numeros.length === 0

  return (
    <div className="ler-foto">
      <button type="button" className="botao" onClick={() => seletor.current.click()} disabled={estado === 'lendo'}>
        {estado === 'lendo' ? (
          `Lendo a foto... ${Math.round(progresso * 100)}%`
        ) : (
          <>
            <Icone nome="camera" /> Ler foto do painel
          </>
        )}
      </button>
      <input ref={seletor} type="file" accept="image/*" hidden onChange={ler} />

      {estado === 'erro' && <p className="aviso aviso-manter">{erro}</p>}

      {estado === 'pronto' && (
        <div className="ler-foto-resultado">
          {foto && <img src={foto} alt="Foto do painel" className="ler-foto-imagem" />}

          {nadaLido ? (
            <p className="aviso aviso-manter">
              Não achei números. Tente uma foto mais de perto, reta e sem reflexo na tela.
            </p>
          ) : (
            <>
              {resultado.tempoMin && (
                <p className="aviso aviso-reps">
                  Tempo lido: <strong>{resultado.tempoMin} min</strong> (já preenchido abaixo).
                </p>
              )}
              {resultado.numeros.length > 0 && (
                <>
                  <p className="dica">Toque num número e diga o que ele é:</p>
                  <div className="chips">
                    {resultado.numeros.map((n) => (
                      <button
                        type="button"
                        key={n}
                        className={`chip ${escolhido === n ? 'chip-ativo' : ''}`}
                        onClick={() => setEscolhido(escolhido === n ? null : n)}
                      >
                        {n.toLocaleString('pt-BR')}
                      </button>
                    ))}
                  </div>
                  {escolhido != null && (
                    <div className="folha-botoes">
                      <button type="button" className="botao" onClick={() => usarComo('distancia')}>
                        É a distância (km)
                      </button>
                      <button type="button" className="botao" onClick={() => usarComo('intensidade')}>
                        É {intensidadeNome.toLowerCase() === 'velocidade' ? 'a' : 'o'} {intensidadeNome.toLowerCase()}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
          <p className="dica">Confira os valores antes de registrar: a leitura pode errar.</p>
        </div>
      )}
    </div>
  )
}
