import { useState } from 'react'
import LogoConverter from './components/LogoConverter/LogoConverter'
import CupViewer from './components/CupViewer/CupViewer'
import './App.css'

function App() {
  const [logoSrc, setLogoSrc] = useState(null)

  return (
    <div className="app">
      <header className="app__header">
        <h1>Simulador de Vasos Personalizados</h1>
      </header>

      <LogoConverter onLogoReady={setLogoSrc} />

      <section className="app__section">
        <h2 className="app__section-title">Fase 2 — Vaso 3D con el logo aplicado</h2>
        <CupViewer logoSrc={logoSrc} />
      </section>
    </div>
  )
}

export default App
