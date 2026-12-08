import { useState } from 'react'

// Painel para dar (ou mudar) o nome de um treino salvo
export default function NomeTreino({ inicial, titulo, onSalvar, onFechar }) {
  const [nome, setNome] = useState(inicial)

  function salvar(e) {
    e.preventDefault()
    if (nome.trim()) onSalvar(nome.trim())
  }

  return (
    <div className="folha-fundo" onClick={onFechar}>
      <form className="folha" onClick={(e) => e.stopPropagation()} onSubmit={salvar}>
        <p className="cartao-titulo">{titulo}</p>
        <input
          className="campo-texto"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex.: Treino A – Peito e Tríceps"
          autoFocus
          onFocus={(e) => e.target.select()}
          enterKeyHint="done"
        />
        <button className="botao botao-principal" type="submit" disabled={!nome.trim()}>
          Salvar
        </button>
        <button className="botao" type="button" onClick={onFechar}>
          Cancelar
        </button>
      </form>
    </div>
  )
}
