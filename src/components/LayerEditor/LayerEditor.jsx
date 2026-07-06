import { FONT_OPTIONS } from '../../utils/fonts'
import { PATTERN_ICONS } from '../../utils/patternIcons'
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
}) {
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null

  function patch(fields) {
    if (!selectedLayer) return
    onUpdateLayer(selectedLayer.id, fields)
  }

  return (
    <div className="layer-editor">
      <div className="layer-editor__list-section">
        <h3>Capas</h3>

        {layers.length === 0 && (
          <p className="layer-editor__empty">
            Aún no hay capas. Sube un logo en la Fase 1, o agrega un patrón o texto.
          </p>
        )}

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
            <span>Tamaño</span>
            <input
              type="range"
              min="0.3"
              max="2"
              step="0.05"
              value={selectedLayer.scale}
              onChange={(e) => patch({ scale: Number(e.target.value) })}
            />
          </label>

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
        </div>
      )}
    </div>
  )
}

export default LayerEditor
