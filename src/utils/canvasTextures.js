import { PATTERN_ICONS } from './patternIcons'

// Genera un canvas con el texto centrado; el tamaño del canvas se ajusta
// al ancho medido para que el decal en 3D respete el aspect ratio real.
export function createTextCanvas({ text, font, color }) {
  const refSize = 128
  const measure = document.createElement('canvas').getContext('2d')
  measure.font = `bold ${refSize}px ${font}`
  const textWidth = measure.measureText(text).width

  const paddingX = refSize * 0.3
  const paddingY = refSize * 0.55
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(textWidth + paddingX * 2)
  canvas.height = Math.ceil(refSize + paddingY * 2)

  const ctx = canvas.getContext('2d')
  ctx.font = `bold ${refSize}px ${font}`
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)
  return canvas
}

export function createPatternCanvas({ iconId, color, rotationDeg = 0 }) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.translate(size / 2, size / 2)
  ctx.rotate((rotationDeg * Math.PI) / 180)
  ctx.translate(-size / 2, -size / 2)
  const icon = PATTERN_ICONS.find((i) => i.id === iconId) ?? PATTERN_ICONS[0]
  icon.draw(ctx, size, color)
  return canvas
}
