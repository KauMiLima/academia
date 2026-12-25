import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { iniciarSincronizacao } from './conta'
import { acompanharTeclado } from './teclado'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service worker só na versão publicada (em dev ele atrapalha o recarregamento)
// Sincronização com a nuvem (só faz algo se você entrou com o Google)
iniciarSincronizacao()

// Painéis de baixo sobem quando o teclado abre
acompanharTeclado()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
}
