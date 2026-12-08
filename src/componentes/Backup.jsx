import { useRef, useState } from 'react'
import { restaurarBackup, salvarBackup, ultimoBackup } from '../backup'
import { formatarDataLonga } from '../formatar'

export default function Backup({ onRestaurado }) {
  const [ultimo, setUltimo] = useState(ultimoBackup)
  const [mensagem, setMensagem] = useState(null)
  const seletor = useRef(null)

  async function salvar() {
    setMensagem(null)
    try {
      if (await salvarBackup()) {
        setUltimo(ultimoBackup())
        setMensagem({ tipo: 'reps', texto: 'Backup criado! Guarde o arquivo num lugar seguro (Drive, WhatsApp...).' })
      }
    } catch {
      setMensagem({ tipo: 'manter', texto: 'Não consegui criar o backup. Tente de novo.' })
    }
  }

  async function restaurar(e) {
    const arquivo = e.target.files[0]
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    try {
      const { treinosNovos } = await restaurarBackup(arquivo)
      setMensagem({
        tipo: 'reps',
        texto:
          treinosNovos > 0
            ? `Backup restaurado! ${treinosNovos} ${treinosNovos === 1 ? 'treino voltou' : 'treinos voltaram'} para o histórico.`
            : 'Backup lido. Todos os treinos dele já estavam no app.',
      })
      onRestaurado()
    } catch (erro) {
      setMensagem({ tipo: 'manter', texto: erro.message })
    }
  }

  return (
    <section className="cartao">
      <p className="cartao-titulo">Backup dos dados</p>
      <p className="exercicio-detalhe">
        Seus treinos ficam só neste celular. Salve um backup de vez em quando para não perder nada se trocar de
        celular ou limpar o navegador.
      </p>
      <p className="exercicio-detalhe">
        Último backup: <strong>{ultimo ? formatarDataLonga(ultimo) : 'nunca'}</strong>
      </p>

      <div className="folha-botoes">
        <button className="botao" onClick={() => seletor.current.click()}>
          Restaurar
        </button>
        <button className="botao botao-principal" onClick={salvar}>
          Salvar backup
        </button>
      </div>
      <input ref={seletor} type="file" accept=".json,application/json" hidden onChange={restaurar} />

      {mensagem && <p className={`aviso aviso-${mensagem.tipo}`}>{mensagem.texto}</p>}
      <p className="dica">Restaurar soma o backup ao que já está no app, sem apagar nada.</p>
    </section>
  )
}
