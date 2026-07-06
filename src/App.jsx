import { useCallback, useState } from 'react'
import LogoConverter from './components/LogoConverter/LogoConverter'
import CupViewer from './components/CupViewer/CupViewer'
import LayerEditor from './components/LayerEditor/LayerEditor'
import { createLogoLayer, createPatternLayer, createTextLayer } from './utils/layers'
import './App.css'

function App() {
  const [layers, setLayers] = useState([])
  const [selectedLayerId, setSelectedLayerId] = useState(null)

  const handleLogoReady = useCallback((dataUrl) => {
    setLayers((prev) => {
      const exists = prev.find((l) => l.id === 'logo')
      if (!dataUrl) return prev.filter((l) => l.id !== 'logo')
      if (exists) return prev.map((l) => (l.id === 'logo' ? { ...l, src: dataUrl } : l))
      return [...prev, createLogoLayer(dataUrl)]
    })
    setSelectedLayerId((current) => current ?? 'logo')
  }, [])

  function handleAddPattern() {
    const layer = createPatternLayer()
    setLayers((prev) => [...prev, layer])
    setSelectedLayerId(layer.id)
  }

  function handleAddText() {
    const layer = createTextLayer()
    setLayers((prev) => [...prev, layer])
    setSelectedLayerId(layer.id)
  }

  function handleRemoveLayer(id) {
    setLayers((prev) => prev.filter((l) => l.id !== id))
    setSelectedLayerId((current) => (current === id ? null : current))
  }

  function handleUpdateLayer(id, patch) {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1>Simulador de Vasos Personalizados</h1>
      </header>

      <LogoConverter onLogoReady={handleLogoReady} />

      <section className="app__section">
        <h2 className="app__section-title">
          Fase 2 y 3 — Vaso 3D con capas (logo, patrón y texto)
        </h2>
        <div className="app__phase3-layout">
          <LayerEditor
            layers={layers}
            selectedLayerId={selectedLayerId}
            onSelectLayer={setSelectedLayerId}
            onAddPattern={handleAddPattern}
            onAddText={handleAddText}
            onRemoveLayer={handleRemoveLayer}
            onUpdateLayer={handleUpdateLayer}
          />
          <CupViewer layers={layers} />
        </div>
      </section>
    </div>
  )
}

export default App
