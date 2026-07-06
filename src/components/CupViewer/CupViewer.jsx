import { useEffect, useRef } from 'react'
import { CupScene } from './cupScene'
import { CUP_COLORS } from '../../utils/cupColors'
import './CupViewer.css'

function CupViewer({ layers, cupColor, onCupColorChange, onSelectLayer, onUpdateLayer }) {
  const containerRef = useRef(null)
  const sceneRef = useRef(null)

  useEffect(() => {
    const scene = new CupScene(containerRef.current)
    sceneRef.current = scene
    return () => scene.dispose()
  }, [])

  useEffect(() => {
    if (!sceneRef.current) return
    sceneRef.current.onSelectLayer = onSelectLayer
    sceneRef.current.onTransformLayer = onUpdateLayer
  }, [onSelectLayer, onUpdateLayer])

  useEffect(() => {
    sceneRef.current?.setLayers(layers)
  }, [layers])

  useEffect(() => {
    sceneRef.current?.setCupColor(cupColor)
  }, [cupColor])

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
            Sube tu logo o agrega una capa de patrón/texto para verla aplicada aquí
          </p>
        )}
      </div>

      <aside className="cup-viewer__panel">
        <div className="cup-viewer__field">
          <span>Color del vaso</span>
          <div className="cup-viewer__swatches">
            {CUP_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={
                  'cup-viewer__swatch' + (c.hex === cupColor ? ' cup-viewer__swatch--active' : '')
                }
                style={{ backgroundColor: c.hex }}
                title={c.label}
                onClick={() => onCupColorChange(c.hex)}
              >
                <span className="sr-only">{c.label}</span>
              </button>
            ))}
            <input
              type="color"
              className="cup-viewer__color-input"
              value={cupColor}
              onChange={(e) => onCupColorChange(e.target.value)}
              title="Color personalizado"
            />
          </div>
        </div>

        <p className="cup-viewer__note">
          Tocá y arrastrá un logo, patrón o texto sobre el vaso para moverlo; usá la rueda del
          mouse (o pellizcá con dos dedos) sobre él para agrandarlo o achicarlo. Arrastrá el fondo
          del vaso para rotarlo y verlo desde todos los ángulos.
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
