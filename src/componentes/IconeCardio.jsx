// Coração com linha de batimento (imagem do grupo Cardio)
export default function IconeCardio({ ativo = true, className = '', estiloCoracao }) {
  return (
    <svg className={`corpo ${className}`} viewBox="-12 -8 124 108" role="img" aria-label="Cardio">
      <path
        className={ativo ? 'corpo-ativo' : 'corpo-musculo'}
        style={estiloCoracao}
        d="M50 88 C20 66 6 50 6 32 C6 17 18 7 31 7 C40 7 46 12 50 19 C54 12 60 7 69 7 C82 7 94 17 94 32 C94 50 80 66 50 88Z"
      />
      <polyline className="cardio-pulso" points="12,44 32,44 39,30 48,62 57,22 64,44 88,44" />
    </svg>
  )
}
