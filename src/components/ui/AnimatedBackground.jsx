import { useEffect, useRef } from 'react'

// Each shape now has its own blur level for variety
// blur: low = faintly visible shape edges, high = soft glow
const SHAPES = [
  // Pink circle — large, moderate blur (visible)
  { cx: 0.20, cy: 0.25, r: 0.45, color: [217, 70, 168, 0.30], speedX: 0.031, speedY: 0.023, phaseX: 0.0, phaseY: 1.5, shape: 0, rotSpeed: 0.008, blur: 25 },
  // Pink circle — medium, heavy blur (soft glow)
  { cx: 0.70, cy: 0.65, r: 0.40, color: [224, 96, 176, 0.28], speedX: 0.019, speedY: 0.027, phaseX: 2.1, phaseY: 0.8, shape: 0, rotSpeed: 0.0, blur: 45 },
  // Rounded triangle — pink, light blur (most visible)
  { cx: 0.45, cy: 0.80, r: 0.38, color: [196, 64, 144, 0.26], speedX: 0.025, speedY: 0.017, phaseX: 4.0, phaseY: 3.2, shape: 1, rotSpeed: 0.012, blur: 15 },
  // Blue circle — large, moderate blur
  { cx: 0.80, cy: 0.20, r: 0.42, color: [74, 125, 255, 0.28], speedX: 0.022, speedY: 0.030, phaseX: 1.2, phaseY: 4.5, shape: 0, rotSpeed: 0.0, blur: 30 },
  // Irregular blob — blue, light blur (visible)
  { cx: 0.30, cy: 0.50, r: 0.35, color: [111, 160, 255, 0.25], speedX: 0.028, speedY: 0.021, phaseX: 3.5, phaseY: 2.0, shape: 2, rotSpeed: 0.010, blur: 18 },
  // Red circle — medium, heavy blur
  { cx: 0.55, cy: 0.35, r: 0.32, color: [255, 77, 106, 0.22], speedX: 0.015, speedY: 0.026, phaseX: 5.0, phaseY: 1.0, shape: 0, rotSpeed: 0.0, blur: 40 },
  // Rounded triangle — red, very light blur (clearly visible)
  { cx: 0.15, cy: 0.75, r: 0.30, color: [255, 48, 80, 0.20], speedX: 0.024, speedY: 0.018, phaseX: 0.7, phaseY: 3.8, shape: 1, rotSpeed: 0.015, blur: 12 },
  // Irregular blob — purple, moderate blur
  { cx: 0.85, cy: 0.55, r: 0.30, color: [144, 96, 221, 0.22], speedX: 0.018, speedY: 0.024, phaseX: 1.8, phaseY: 5.2, shape: 2, rotSpeed: 0.009, blur: 22 },
]

const BASE_COLOR = '#0A0515'

function drawRoundedTriangle(ctx, cx, cy, radius, rotation) {
  const cornerRadius = 0.25
  const cr = radius * cornerRadius

  const vertices = []
  for (let i = 0; i < 3; i++) {
    const angle = rotation + (i * 2 * Math.PI / 3) - Math.PI / 2
    vertices.push({
      x: cx + radius * 0.85 * Math.cos(angle),
      y: cy + radius * 0.85 * Math.sin(angle),
    })
  }

  ctx.beginPath()
  for (let i = 0; i < 3; i++) {
    const curr = vertices[i]
    const next = vertices[(i + 1) % 3]
    const prev = vertices[(i + 2) % 3]

    const toPrevX = prev.x - curr.x, toPrevY = prev.y - curr.y
    const toNextX = next.x - curr.x, toNextY = next.y - curr.y
    const lenPrev = Math.sqrt(toPrevX * toPrevX + toPrevY * toPrevY)
    const lenNext = Math.sqrt(toNextX * toNextX + toNextY * toNextY)

    const p1x = curr.x + (toPrevX / lenPrev) * cr
    const p1y = curr.y + (toPrevY / lenPrev) * cr
    const p2x = curr.x + (toNextX / lenNext) * cr
    const p2y = curr.y + (toNextY / lenNext) * cr

    if (i === 0) ctx.moveTo(p1x, p1y)
    else ctx.lineTo(p1x, p1y)
    ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y)
  }
  ctx.closePath()
}

function drawBlob(ctx, cx, cy, radius, rotation, t) {
  const pointCount = 6
  const points = []
  for (let i = 0; i < pointCount; i++) {
    const angle = rotation + (i * 2 * Math.PI / pointCount)
    const r = radius * (0.7 + 0.3 * Math.sin(angle * 2.3 + t * 0.5 + i * 1.7))
    points.push({
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    })
  }

  ctx.beginPath()
  ctx.moveTo(
    (points[pointCount - 1].x + points[0].x) / 2,
    (points[pointCount - 1].y + points[0].y) / 2,
  )
  for (let i = 0; i < pointCount; i++) {
    const curr = points[i]
    const next = points[(i + 1) % pointCount]
    const midX = (curr.x + next.x) / 2
    const midY = (curr.y + next.y) / 2
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY)
  }
  ctx.closePath()
}

export default function AnimatedBackground() {
  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const startTimeRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const animate = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp
      const t = (timestamp - startTimeRef.current) / 1000

      const w = canvas.width
      const h = canvas.height

      // Dark base fill
      ctx.fillStyle = BASE_COLOR
      ctx.fillRect(0, 0, w, h)

      // Draw each shape with its own blur level
      for (const s of SHAPES) {
        const dx = Math.sin(t * s.speedX * Math.PI * 2 + s.phaseX) * 0.08
        const dy = Math.cos(t * s.speedY * Math.PI * 2 + s.phaseY) * 0.08

        const cx = (s.cx + dx) * w
        const cy = (s.cy + dy) * h
        const radius = s.r * w

        ctx.save()
        ctx.filter = `blur(${s.blur}px)`

        // Radial gradient: center color fading to transparent
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
        const [r, g, b, a] = s.color
        gradient.addColorStop(0, `rgba(${r},${g},${b},${a})`)
        gradient.addColorStop(0.6, `rgba(${r},${g},${b},${a * 0.5})`)
        gradient.addColorStop(1, `rgba(${r},${g},${b},0)`)
        ctx.fillStyle = gradient

        const rotation = t * s.rotSpeed * Math.PI * 2

        if (s.shape === 1) {
          drawRoundedTriangle(ctx, cx, cy, radius, rotation)
          ctx.fill()
        } else if (s.shape === 2) {
          drawBlob(ctx, cx, cy, radius, rotation, t)
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.arc(cx, cy, radius, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.restore()
      }

      animRef.current = requestAnimationFrame(animate)
    }

    animRef.current = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('resize', resize)
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  )
}