// Íconos temáticos simples (fútbol) dibujados con primitivas de canvas 2D,
// usados como capa de patrón repetido alrededor del vaso.

function drawBalon(ctx, size, color) {
  const cx = size / 2
  const cy = size / 2
  const r = size * 0.4
  ctx.strokeStyle = color
  ctx.lineWidth = size * 0.035
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()

  const sides = 5
  const innerR = r * 0.42
  ctx.beginPath()
  for (let i = 0; i <= sides; i++) {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
    const x = cx + Math.cos(angle) * innerR
    const y = cy + Math.sin(angle) * innerR
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.stroke()

  for (let i = 0; i < sides; i++) {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
    const x1 = cx + Math.cos(angle) * innerR
    const y1 = cy + Math.sin(angle) * innerR
    const x2 = cx + Math.cos(angle) * r * 0.94
    const y2 = cy + Math.sin(angle) * r * 0.94
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
}

function drawCancha(ctx, size, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = size * 0.035
  const padX = size * 0.1
  const padY = size * 0.18
  ctx.strokeRect(padX, padY, size - padX * 2, size - padY * 2)

  ctx.beginPath()
  ctx.moveTo(size / 2, padY)
  ctx.lineTo(size / 2, size - padY)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size * 0.14, 0, Math.PI * 2)
  ctx.stroke()

  const gw = size * 0.14
  const gh = size * 0.3
  ctx.strokeRect(padX, size / 2 - gh / 2, gw, gh)
  ctx.strokeRect(size - padX - gw, size / 2 - gh / 2, gw, gh)
}

function drawBandera(ctx, size, color) {
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = size * 0.05

  ctx.beginPath()
  ctx.moveTo(size * 0.3, size * 0.12)
  ctx.lineTo(size * 0.3, size * 0.9)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(size * 0.3, size * 0.15)
  ctx.lineTo(size * 0.8, size * 0.3)
  ctx.lineTo(size * 0.3, size * 0.45)
  ctx.closePath()
  ctx.fill()
}

export const PATTERN_ICONS = [
  { id: 'balon', label: 'Balón', draw: drawBalon },
  { id: 'cancha', label: 'Cancha', draw: drawCancha },
  { id: 'bandera', label: 'Bandera', draw: drawBandera },
]
