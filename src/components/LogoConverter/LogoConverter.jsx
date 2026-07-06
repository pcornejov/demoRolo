import { useEffect, useRef, useState } from 'react'
import {
  LOGO_COLORS,
  convertLogoToSolidColor,
  detectHasTransparency,
  loadImageFromFile,
} from '../../utils/imageProcessing'
import './LogoConverter.css'

function LogoConverter() {
  const [originalImage, setOriginalImage] = useState(null)
  const [originalSrc, setOriginalSrc] = useState(null)
  const [hasTransparency, setHasTransparency] = useState(true)
  const [threshold, setThreshold] = useState(128)
  const [colorId, setColorId] = useState(LOGO_COLORS[1].id)
  const [processedSrc, setProcessedSrc] = useState(null)
  const [fileName, setFileName] = useState('')
  const fileInputRef = useRef(null)

  const selectedColor = LOGO_COLORS.find((c) => c.id === colorId) ?? LOGO_COLORS[0]

  async function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    setFileName(file.name)
    const img = await loadImageFromFile(file)
    const withAlpha = detectHasTransparency(img)

    setOriginalImage(img)
    setOriginalSrc(img.src)
    setHasTransparency(withAlpha)
    setThreshold(withAlpha ? 128 : 240)
  }

  useEffect(() => {
    if (!originalImage) return
    const dataUrl = convertLogoToSolidColor(originalImage, {
      threshold,
      colorHex: selectedColor.hex,
      hasTransparency,
    })
    setProcessedSrc(dataUrl)
  }, [originalImage, threshold, colorId, hasTransparency, selectedColor.hex])

  function handleDownload() {
    if (!processedSrc) return
    const link = document.createElement('a')
    link.href = processedSrc
    link.download = `logo-${colorId}.png`
    link.click()
  }

  return (
    <div className="logo-converter">
      <header className="logo-converter__header">
        <h1>Simulador de Vasos Personalizados</h1>
        <p className="logo-converter__subtitle">
          Fase 1 — Conversión de logo a 1 color
        </p>
      </header>

      <div className="logo-converter__layout">
        <aside className="logo-converter__panel">
          <label className="logo-converter__field">
            <span>1. Sube tu logo (PNG con transparencia o JPG)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleFileChange}
            />
          </label>

          {fileName && (
            <p className="logo-converter__filename">
              Archivo: {fileName} —{' '}
              {hasTransparency ? 'transparencia detectada' : 'sin transparencia (se usará el brillo del fondo)'}
            </p>
          )}

          <div className="logo-converter__field">
            <span>2. Color del logo</span>
            <div className="logo-converter__colors">
              {LOGO_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  className={
                    'logo-converter__swatch' +
                    (color.id === colorId ? ' logo-converter__swatch--active' : '')
                  }
                  style={{ backgroundColor: color.hex }}
                  title={color.label}
                  onClick={() => setColorId(color.id)}
                >
                  <span className="sr-only">{color.label}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="logo-converter__field">
            <span>
              3. Umbral ({threshold}){' '}
              {hasTransparency
                ? '— sensibilidad de transparencia'
                : '— qué tan claro es el fondo a quitar'}
            </span>
            <input
              type="range"
              min="0"
              max="255"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              disabled={!originalImage}
            />
          </label>

          <button
            type="button"
            className="logo-converter__download"
            onClick={handleDownload}
            disabled={!processedSrc}
          >
            Descargar logo procesado (PNG)
          </button>
        </aside>

        <main className="logo-converter__preview">
          <div className="logo-converter__preview-box">
            <h2>Original</h2>
            <div className="logo-converter__checker">
              {originalSrc ? (
                <img src={originalSrc} alt="Logo original" />
              ) : (
                <p className="logo-converter__placeholder">Sube un logo para comenzar</p>
              )}
            </div>
          </div>

          <div className="logo-converter__preview-box">
            <h2>Procesado ({selectedColor.label})</h2>
            <div className="logo-converter__checker">
              {processedSrc ? (
                <img src={processedSrc} alt="Logo procesado" />
              ) : (
                <p className="logo-converter__placeholder">Aquí verás el resultado</p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default LogoConverter
