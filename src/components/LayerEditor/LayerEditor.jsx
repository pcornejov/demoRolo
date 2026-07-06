import { FONT_OPTIONS } from '../../utils/fonts'
import { PATTERN_ICONS } from '../../utils/patternIcons'
import { LOGO_COLORS } from '../../utils/imageProcessing'
import './LayerEditor.css'

const TYPE_LABELS = { logo: 'Logo', pattern: 'Patrón', text: 'Texto' }

function LayerEditor({
  layers,
  selectedLayerId,
  onSelectLayer,
  onAddPattern,
  onAddText,
  onRemoveLayer,
  onUpdateLayer,
  onLogoFileChange,
}) {
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null

  function patch(fields) {
    if (!selectedLayer) return
    onUpdateLayer(selectedLayer.id, fields)
  }

  function handleLogoFile(e) {
    const file = e.target.files?.[0]
    if (file) onLogoFileChange(file)
  }

  const showTransformControls = selectedLayer && (selectedLayer.type !== 'logo' || selectedLayer.rawImage)

  return (
    <div className="layer-editor">
      <div className="layer-editor__list-section">
        <h3>Capas</h3>

        <ul className="layer-editor__list">
          {layers.map((layer) => (
            <li
              key={layer.id}
              className={
                'layer-editor__item' +
                (layer.id === selectedLayerId ? ' layer-editor__item--active' : '')
              }
            >
              <button
                type="button"
                className="layer-editor__item-select"
                onClick={() => onSelectLayer(layer.id)}
              >
                <span className="layer-editor__item-type">{TYPE_LABELS[layer.type]}</span>
                <span className="layer-editor__item-label">{layer.label}</span>
              </button>
              {layer.type !== 'logo' && (
                <button
                  type="button"
                  className="layer-editor__item-remove"
                  onClick={() => onRemoveLayer(layer.id)}
                  aria-label={`Eliminar capa ${layer.label}`}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>

        <div className="layer-editor__add">
          <button type="button" onClick={onAddPattern}>
            + Patrón
          </button>
          <button type="button" onClick={onAddText}>
            + Texto
          </button>
        </div>
      </div>

      {selectedLayer && (
        <div className="layer-editor__controls">
          <h3>Ajustes — {TYPE_LABELS[selectedLayer.type]}</h3>

          {selectedLayer.type === 'logo' && (
            <>
              <label className="layer-editor__field">
                <span>Sube tu logo (PNG con transparencia o JPG)</span>
                <input type="file" accept="image/png,image/jpeg" onChange={handleLogoFile} />
              </label>

              {selectedLayer.fileName && (
                <p className="layer-editor__hint-text">
                  {selectedLayer.fileName} —{' '}
                  {selectedLayer.hasTransparency
                    ? 'transparencia detectada'
                    : 'sin transparencia (se usará el brillo del fondo)'}
                </p>
              )}

              {selectedLayer.rawImage && (
                <>
                  <label className="layer-editor__field">
                    <span>Color del logo</span>
                    <div className="layer-editor__colors">
                      {LOGO_COLORS.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          className={
                            'layer-editor__swatch' +
                            (color.hex === selectedLayer.colorHex ? ' layer-editor__swatch--active' : '')
                          }
                          style={{ backgroundColor: color.hex }}
                          title={color.label}
                          onClick={() => patch({ colorHex: color.hex })}
                        >
                          <span className="sr-only">{color.label}</span>
                        </button>
                      ))}
                      <input
                        type="color"
                        className="layer-editor__color-input"
                        value={selectedLayer.colorHex}
                        onChange={(e) => patch({ colorHex: e.target.value })}
                        title="Color personalizado"
                      />
                    </div>
                  </label>

                  <label className="layer-editor__field">
                    <span>
                      Umbral ({selectedLayer.threshold}){' '}
                      {selectedLayer.hasTransparency
                        ? '— sensibilidad de transparencia'
                        : '— qué tan claro es el fondo a quitar'}
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="255"
                      value={selectedLayer.threshold}
                      onChange={(e) => patch({ threshold: Number(e.target.value) })}
                    />
                  </label>

                  <label className="layer-editor__field layer-editor__field--checkbox">
                    <input
                      type="checkbox"
                      checked={selectedLayer.repeatEnabled}
                      onChange={(e) => patch({ repeatEnabled: e.target.checked })}
                    />
                    <span>Repetir alrededor del vaso</span>
                  </label>

                  {selectedLayer.repeatEnabled && (
                    <label className="layer-editor__field">
                      <span>Repeticiones ({selectedLayer.repeatCount})</span>
                      <input
                        type="range"
                        min="2"
                        max="24"
                        step="1"
                        value={selectedLayer.repeatCount}
                        onChange={(e) => patch({ repeatCount: Number(e.target.value) })}
                      />
                    </label>
                  )}
                </>
              )}
            </>
          )}

          {selectedLayer.type === 'pattern' && (
            <>
              <label className="layer-editor__field">
                <span>Ícono</span>
                <select
                  value={selectedLayer.icon}
                  onChange={(e) =>
                    patch({
                      icon: e.target.value,
                      label: `Patrón: ${PATTERN_ICONS.find((i) => i.id === e.target.value)?.label}`,
                    })
                  }
                >
                  {PATTERN_ICONS.map((icon) => (
                    <option key={icon.id} value={icon.id}>
                      {icon.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="layer-editor__field">
                <span>Color</span>
                <input
                  type="color"
                  value={selectedLayer.color}
                  onChange={(e) => patch({ color: e.target.value })}
                />
              </label>

              <label className="layer-editor__field">
                <span>Opacidad ({Math.round(selectedLayer.opacity * 100)}%)</span>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={selectedLayer.opacity}
                  onChange={(e) => patch({ opacity: Number(e.target.value) })}
                />
              </label>

              <label className="layer-editor__field">
                <span>Repeticiones ({selectedLayer.repeticiones})</span>
                <input
                  type="range"
                  min="3"
                  max="24"
                  step="1"
                  value={selectedLayer.repeticiones}
                  onChange={(e) => patch({ repeticiones: Number(e.target.value) })}
                />
              </label>
            </>
          )}

          {selectedLayer.type === 'text' && (
            <>
              <label className="layer-editor__field">
                <span>Texto</span>
                <input
                  type="text"
                  value={selectedLayer.text}
                  maxLength={40}
                  onChange={(e) => patch({ text: e.target.value, label: `Texto: ${e.target.value}` })}
                />
              </label>

              <label className="layer-editor__field">
                <span>Tipografía</span>
                <select
                  value={selectedLayer.font}
                  onChange={(e) => patch({ font: e.target.value })}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="layer-editor__field">
                <span>Color</span>
                <input
                  type="color"
                  value={selectedLayer.color}
                  onChange={(e) => patch({ color: e.target.value })}
                />
              </label>
            </>
          )}

          {showTransformControls && (
            <>
              <label className="layer-editor__field">
                <span>Posición horizontal (gira alrededor del vaso)</span>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={selectedLayer.angleDeg}
                  onChange={(e) => patch({ angleDeg: Number(e.target.value) })}
                />
              </label>

              <label className="layer-editor__field">
                <span>Posición vertical</span>
                <input
                  type="range"
                  min="0.15"
                  max="0.85"
                  step="0.01"
                  value={selectedLayer.heightRatio}
                  onChange={(e) => patch({ heightRatio: Number(e.target.value) })}
                />
              </label>

              <label className="layer-editor__field">
                <span>
                  Tamaño{' '}
                  {selectedLayer.type !== 'pattern' && '— si crece mucho, se extiende alrededor del vaso'}
                </span>
                <input
                  type="range"
                  min="0.3"
                  max="6"
                  step="0.1"
                  value={selectedLayer.scale}
                  onChange={(e) => patch({ scale: Number(e.target.value) })}
                />
              </label>

              {selectedLayer.type === 'pattern' && (
                <label className="layer-editor__field">
                  <span>Rotación</span>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    value={selectedLayer.rotationDeg}
                    onChange={(e) => patch({ rotationDeg: Number(e.target.value) })}
                  />
                </label>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default LayerEditor
