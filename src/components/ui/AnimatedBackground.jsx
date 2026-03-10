import { useEffect, useRef } from 'react'

const SHAPES = [
  // Circles
  { type: 'circle', x: 10, y: 15, size: 120, color: 'rgba(86,105,255,0.06)', speed: 0.3, drift: 20 },
  { type: 'circle', x: 75, y: 10, size: 180, color: 'rgba(159,3,255,0.05)', speed: 0.25, drift: 25 },
  { type: 'circle', x: 50, y: 70, size: 100, color: 'rgba(233,30,140,0.04)', speed: 0.35, drift: 15 },
  { type: 'circle', x: 85, y: 60, size: 140, color: 'rgba(86,105,255,0.05)', speed: 0.2, drift: 30 },
  { type: 'circle', x: 25, y: 80, size: 90, color: 'rgba(159,3,255,0.04)', speed: 0.4, drift: 18 },
  { type: 'circle', x: 60, y: 30, size: 60, color: 'rgba(86,105,255,0.06)', speed: 0.45, drift: 12 },
  // Triangles
  { type: 'triangle', x: 20, y: 40, size: 50, color: 'rgba(159,3,255,0.05)', speed: 0.15, drift: 22, rotation: 30 },
  { type: 'triangle', x: 70, y: 45, size: 40, color: 'rgba(86,105,255,0.05)', speed: 0.2, drift: 16, rotation: 120 },
  { type: 'triangle', x: 40, y: 85, size: 55, color: 'rgba(233,30,140,0.04)', speed: 0.18, drift: 20, rotation: 200 },
  { type: 'triangle', x: 90, y: 25, size: 35, color: 'rgba(159,3,255,0.04)', speed: 0.3, drift: 14, rotation: 70 },
  { type: 'triangle', x: 5, y: 55, size: 45, color: 'rgba(86,105,255,0.04)', speed: 0.22, drift: 18, rotation: 310 },
]

export default function AnimatedBackground() {
  const canvasRef = useRef(null)
  const animRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let time = 0

    const resize = () => {
      const parent = canvas.parentElement
      canvas.width = parent.offsetWidth
      canvas.height = parent.offsetHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const drawCircle = (ctx, x, y, size, color) => {
      ctx.beginPath()
      ctx.arc(x, y, size / 2, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }

    const drawTriangle = (ctx, x, y, size, color, rotation) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.beginPath()
      ctx.moveTo(0, -size / 2)
      ctx.lineTo(size / 2, size / 2)
      ctx.lineTo(-size / 2, size / 2)
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      ctx.restore()
    }

    const animate = () => {
      time += 0.005
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      SHAPES.forEach(shape => {
        const offsetX = Math.sin(time * shape.speed) * shape.drift
        const offsetY = Math.cos(time * shape.speed * 0.8) * shape.drift * 0.6
        const px = (shape.x / 100) * canvas.width + offsetX
        const py = (shape.y / 100) * canvas.height + offsetY

        if (shape.type === 'circle') {
          drawCircle(ctx, px, py, shape.size, shape.color)
        } else {
          const rot = (shape.rotation || 0) + time * shape.speed * 20
          drawTriangle(ctx, px, py, shape.size, shape.color, rot)
        }
      })

      animRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      window.removeEventListener('resize', resize)
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  )
}
