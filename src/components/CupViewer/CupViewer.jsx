import { useEffect, useRef } from 'react'
import { CupScene } from './cupScene'
import './CupViewer.css'

function CupViewer({ layers }) {
  const containerRef = useRef(null)
  const sceneRef = useRef(null)

  useEffect(() => {
    const scene = new CupScene(containerRef.current)
    sceneRef.current = scene
    return () => scene.dispose()
  }, [])

  useEffect(() => {
    sceneRef.current?.setLayers(layers)
  }, [layers])

  function handleGeneratePreview() {
    const dataUrl = sceneRef.current?.exportImage()
    if (!dataUrl) return
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = 'vaso-preview.png'
    link.click()
  }

  return (
    <div className="cup-viewer">
      <div className="cup-viewer__canvas-wrap">
        <div className="cup-viewer__canvas" ref={containerRef} />
        {layers.length === 0 && (
          <p className="cup-viewer__hint">
            Sube un logo o agrega una capa de patrón/texto para verla aplicada aquí
          </p>
        )}
      </div>

      <aside className="cup-viewer__panel">
        <p className="cup-viewer__note">
          Arrastra con el mouse para rotar el vaso y revisar el diseño desde todos los ángulos.
        </p>
        <button
          type="button"
          className="cup-viewer__export"
          onClick={handleGeneratePreview}
          disabled={layers.length === 0}
        >
          Generar vista previa (PNG)
        </button>
      </aside>
    </div>
  )
}

export default CupViewer
