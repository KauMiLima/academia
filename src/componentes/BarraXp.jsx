// Barra de progresso do nível
export default function BarraXp({ info }) {
  const progresso = info.xpNoNivel / info.xpParaSubir
  return (
    <div className="barra-xp">
      <div className="barra-xp-trilho">
        <span style={{ transform: `scaleX(${progresso})` }} />
      </div>
      <p className="barra-xp-texto">
        <span>
          {info.xpNoNivel} / {info.xpParaSubir} XP
        </span>
        <span>faltam {info.xpParaSubir - info.xpNoNivel} para o nível {info.nivel + 1}</span>
      </p>
    </div>
  )
}
