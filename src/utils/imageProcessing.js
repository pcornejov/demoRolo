// Utilidades de procesamiento de imagen para la conversión de logos a 1 color.
// Todo corre en canvas 2D, en el navegador (sin backend).

export const LOGO_COLORS = [
  { id: 'blanco', label: 'Blanco', hex: '#ffffff' },
  { id: 'negro', label: 'Negro', hex: '#000000' },
  { id: 'dorado', label: 'Dorado', hex: '#c9a227' },
  { id: 'plateado', label: 'Plateado', hex: '#a8adb4' },
]

const MAX_DIMENSION = 1024

function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  const bigint = parseInt(clean, 16)
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  }
}

export function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// Dibuja la imagen en un canvas limitado a MAX_DIMENSION para mantener el
// procesamiento rápido, y devuelve el contexto + dimensiones resultantes.
function drawToCanvas(image) {
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height))
  const width = Math.round(image.width * scale)
  const height = Math.round(image.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0, width, height)
  return { canvas, ctx, width, height }
}

// Detecta si la imagen trae un canal alpha con transparencia real (PNG),
// o si hay que inferir el fondo a partir del brillo (JPG / PNG sin alpha).
export function detectHasTransparency(image) {
  const { ctx, width, height } = drawToCanvas(image)
  const { data } = ctx.getImageData(0, 0, width, height)
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true
  }
  return false
}

// Convierte el logo a 1 color sólido.
// - Si la imagen tiene transparencia real: el umbral define a partir de qué
//   valor de alpha un pixel se considera "parte del logo".
// - Si no tiene transparencia (JPG con fondo claro): el umbral define a
//   partir de qué brillo (luminancia) un pixel se considera fondo.
// Devuelve un dataURL PNG con el logo en el color elegido y fondo transparente.
export function convertLogoToSolidColor(image, { threshold, colorHex, hasTransparency }) {
  const { canvas, ctx, width, height } = drawToCanvas(image)
  const imageData = ctx.getImageData(0, 0, width, height)
  const { data } = imageData
  const { r: cr, g: cg, b: cb } = hexToRgb(colorHex)

  for (let i = 0; i < data.length; i += 4) {
    let alpha
    if (hasTransparency) {
      alpha = data[i + 3] >= threshold ? 255 : 0
    } else {
      const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      alpha = luminance <= threshold ? 255 : 0
    }
    data[i] = cr
    data[i + 1] = cg
    data[i + 2] = cb
    data[i + 3] = alpha
  }

  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}
