import { useEffect, useRef, useState } from 'react'
import { CupScene } from './cupScene'
import './CupViewer.css'

function CupViewer({ logoSrc }) {
  const containerRef = useRef(null)
  const sceneRef = useRef(null)
  const [angleDeg, setAngleDeg] = useState(0)
  const [heightRatio, setHeightRatio] = useState(0.55)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const scene = new CupScene(containerRef.current)
    sceneRef.current = scene
    return () => scene.dispose()
  }, [])

  useEffect(() => {
    sceneRef.current?.setLogo(logoSrc)
  }, [logoSrc])

  useEffect(() => {
    sceneRef.current?.setDecalParams({ angleDeg, heightRatio, scale })
  }, [angleDeg, heightRatio, scale])

  function handleExport() {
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
        {!logoSrc && (
          <p className="cup-viewer__hint">
            Sube y procesa un logo en la Fase 1 para verlo aplicado aquí
          </p>
        )}
      </div>

      <aside className="cup-viewer__panel">
        <label className="cup-viewer__field">
          <span>Posición horizontal (gira alrededor del vaso)</span>
          <input
            type="range"
            min="-180"
            max="180"
            value={angleDeg}
            onChange={(e) => setAngleDeg(Number(e.target.value))}
          />
        </label>

        <label className="cup-viewer__field">
          <span>Posición vertical</span>
          <input
            type="range"
            min="0.15"
            max="0.85"
            step="0.01"
            value={heightRatio}
            onChange={(e) => setHeightRatio(Number(e.target.value))}
          />
        </label>

        <label className="cup-viewer__field">
          <span>Tamaño del logo</span>
          <input
            type="range"
            min="0.4"
            max="2"
            step="0.05"
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>

        <button
          type="button"
          className="cup-viewer__export"
          onClick={handleExport}
          disabled={!logoSrc}
        >
          Exportar vista previa (PNG)
        </button>
      </aside>
    </div>
  )
}

export default CupViewer
