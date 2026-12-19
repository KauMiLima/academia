// Explosão de confete (só CSS) para comemorar quando você sobe de nível
const CORES = ['var(--destaque)', '#5ab0ff', '#ffb547', '#ff7ab6', '#b79cff', '#ffffff']

export default function Confete({ quantidade = 28 }) {
  return (
    <div className="confete" aria-hidden="true">
      {Array.from({ length: quantidade }, (_, i) => {
        // espalha em círculo, com distâncias e giros diferentes para cada pedaço
        const angulo = (i / quantidade) * Math.PI * 2
        const distancia = 90 + ((i * 37) % 70)
        return (
          <span
            key={i}
            style={{
              '--x': `${Math.cos(angulo) * distancia}px`,
              '--y': `${Math.sin(angulo) * distancia - 40}px`,
              '--giro': `${(i * 73) % 360}deg`,
              '--atraso': `${(i % 5) * 40}ms`,
              background: CORES[i % CORES.length],
            }}
          />
        )
      })}
    </div>
  )
}
