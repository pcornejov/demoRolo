import { FONT_OPTIONS } from './fonts'
import { LOGO_COLORS } from './imageProcessing'

let nextId = 1
function uid(prefix) {
  return `${prefix}-${nextId++}`
}

// La capa de logo siempre existe (es el elemento principal): arranca vacía
// (sin rawImage/src) hasta que el usuario sube un archivo, y luego guarda
// tanto la imagen original como los parámetros de conversión (color/umbral)
// para poder reprocesarla en el mismo lugar donde se posiciona en el vaso.
export function createLogoLayer() {
  return {
    id: 'logo',
    type: 'logo',
    label: 'Logo principal',
    rawImage: null,
    fileName: '',
    hasTransparency: true,
    threshold: 128,
    colorHex: LOGO_COLORS[1].hex,
    src: null,
    angleDeg: 0,
    heightRatio: 0.55,
    scale: 1,
    repeatEnabled: false,
    repeatCount: 8,
  }
}

export function createPatternLayer() {
  return {
    id: uid('pattern'),
    type: 'pattern',
    label: 'Patrón: Balón',
    icon: 'balon',
    color: '#ffffff',
    opacity: 0.85,
    repeticiones: 8,
    angleDeg: 0,
    heightRatio: 0.78,
    scale: 0.5,
    rotationDeg: 0,
  }
}

export function createTextLayer() {
  return {
    id: uid('text'),
    type: 'text',
    label: 'Texto: 50 AÑOS',
    text: '50 AÑOS',
    font: FONT_OPTIONS[0].value,
    color: '#ffffff',
    angleDeg: 0,
    heightRatio: 0.3,
    scale: 1,
  }
}
