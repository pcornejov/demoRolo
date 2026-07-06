import { FONT_OPTIONS } from './fonts'

let nextId = 1
function uid(prefix) {
  return `${prefix}-${nextId++}`
}

export function createLogoLayer(src) {
  return {
    id: 'logo',
    type: 'logo',
    label: 'Logo principal',
    src,
    angleDeg: 0,
    heightRatio: 0.55,
    scale: 1,
    rotationDeg: 0,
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
    rotationDeg: 0,
  }
}
