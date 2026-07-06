import { useCallback, useState } from 'react'
import CupViewer from './components/CupViewer/CupViewer'
import LayerEditor from './components/LayerEditor/LayerEditor'
import { createLogoLayer, createPatternLayer, createTextLayer } from './utils/layers'
import { convertLogoToSolidColor, detectHasTransparency, loadImageFromFile } from './utils/imageProcessing'
import { CUP_COLORS } from './utils/cupColors'
import './App.css'

function App() {
  const [layers, setLayers] = useState([createLogoLayer()])
  const [selectedLayerId, setSelectedLayerId] = useState('logo')
  const [cupColor, setCupColor] = useState(CUP_COLORS[0].hex)

  // Único punto que actualiza una capa. Para el logo, recalcula el PNG en
  // 1 color al vuelo (misma imagen original + color/umbral vigentes) para
  // que subir el archivo y ajustar color/umbral ocurran en el mismo lugar
  // donde se posiciona sobre el vaso.
  const handleUpdateLayer = useCallback((id, patch) => {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l
        const updated = { ...l, ...patch }
        if (updated.type === 'logo' && updated.rawImage) {
          updated.src = convertLogoToSolidColor(updated.rawImage, {
            threshold: updated.threshold,
            colorHex: updated.colorHex,
            hasTransparency: updated.hasTransparency,
          })
        }
        return updated
      }),
    )
  }, [])

  const handleLogoFileChange = useCallback(
    async (file) => {
      const img = await loadImageFromFile(file)
      const hasTransparency = detectHasTransparency(img)
      handleUpdateLayer('logo', {
        rawImage: img,
        hasTransparency,
        threshold: hasTransparency ? 128 : 240,
        fileName: file.name,
      })
    },
    [handleUpdateLayer],
  )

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

  // El vaso solo debe recibir capas con contenido real (el slot de logo
  // vacío antes de subir un archivo no debe intentar renderizarse).
  const visibleLayers = layers.filter((l) => l.type !== 'logo' || l.src)

  return (
    <div className="app">
      <header className="app__header">
        <h1>Simulador de Vasos Personalizados</h1>
        <p className="app__subtitle">
          Sube tu logo, ajústalo y mira al instante cómo queda aplicado en el vaso.
        </p>
      </header>

      <div className="app__layout">
        <LayerEditor
          layers={layers}
          selectedLayerId={selectedLayerId}
          onSelectLayer={setSelectedLayerId}
          onAddPattern={handleAddPattern}
          onAddText={handleAddText}
          onRemoveLayer={handleRemoveLayer}
          onUpdateLayer={handleUpdateLayer}
          onLogoFileChange={handleLogoFileChange}
        />
        <CupViewer
          layers={visibleLayers}
          cupColor={cupColor}
          onCupColorChange={setCupColor}
          onSelectLayer={setSelectedLayerId}
          onUpdateLayer={handleUpdateLayer}
        />
      </div>
    </div>
  )
}

export default App
