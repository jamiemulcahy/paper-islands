import { random } from '../art/cut.ts'

/** Faint paper grain, painted once into a small tile. Plain transparency: blend modes are slow on the old iPad. */
export function paintGrain(): void {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const next = random(9)
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < image.data.length; i += 4) {
    const tone = next() < 0.5 ? 0 : 255
    image.data[i] = image.data[i + 1] = image.data[i + 2] = tone
    image.data[i + 3] = next() * (tone ? 20 : 13)
  }
  ctx.putImageData(image, 0, 0)
  // Long pale fibres and a few dark flecks.
  ctx.lineCap = 'round'
  for (let i = 0; i < 90; i++) {
    const [x, y, angle, length] = [next() * size, next() * size, next() * Math.PI * 2, 4 + next() * 14]
    ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.07)' : 'rgba(40,40,60,0.06)'
    ctx.lineWidth = 0.6 + next() * 0.7
    // Drawn on every side so the tile repeats without a seam.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        ctx.beginPath()
        ctx.moveTo(x + dx, y + dy)
        ctx.quadraticCurveTo(x + dx + Math.cos(angle) * length * 0.5 + 2, y + dy + Math.sin(angle) * length * 0.5, x + dx + Math.cos(angle) * length, y + dy + Math.sin(angle) * length)
        ctx.stroke()
      }
    }
  }
  document.documentElement.style.setProperty('--grain', `url(${canvas.toDataURL()})`)
}
