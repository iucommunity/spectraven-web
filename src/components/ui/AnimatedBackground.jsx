import { useEffect, useRef } from 'react'

// Generate shapes with random positions, directions, and constant speeds
function createShapes() {
  const colors = [
    'rgba(86,105,255,0.12)',
    'rgba(159,3,255,0.10)',
    'rgba(233,30,140,0.08)',
    'rgba(86,105,255,0.10)',
    'rgba(159,3,255,0.08)',
    'rgba(100,80,255,0.09)',
  ]

  const shapes = []

  // Circles
  for (let i = 0; i < 6; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.3 + Math.random() * 0.4
    shapes.push({
      type: 'circle',
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 80 + Math.random() * 140,
      color: colors[i % colors.length],
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    })
  }

  // Blunt-cornered triangles (rounded)
  for (let i = 0; i < 5; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.2 + Math.random() * 0.35
    shapes.push({
      type: 'roundedTriangle',
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 40 + Math.random() * 60,
      color: colors[(i + 2) % colors.length],
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 0.4,
    })
  }

  // Irregular blobs (organic circles)
  for (let i = 0; i < 5; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.25 + Math.random() * 0.3
    // Generate random radii offsets for blob shape
    const points = []
    const numPoints = 6 + Math.floor(Math.random() * 4)
    for (let j = 0; j < numPoints; j++) {
      points.push(0.6 + Math.random() * 0.4)
    }
    shapes.push({
      type: 'blob',
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 60 + Math.random() * 120,
      color: colors[(i + 4) % colors.length],
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      points,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 0.2,
    })
  }

  return shapes
}

export default function AnimatedBackground() {
  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const shapesRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    if (!shapesRef.current) {
      shapesRef.current = createShapes()
    }
    const shapes = shapesRef.current

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const drawCircle = (x, y, size, color) => {
      ctx.beginPath()
      ctx.arc(x, y, size / 2, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }

    const drawRoundedTriangle = (x, y, size, color, rotation) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((rotation * Math.PI) / 180)
      const r = size * 0.15 // corner radius
      const h = size * 0.866 // height of equilateral triangle
      // Three vertices of equilateral triangle
      const pts = [
        { x: 0, y: -h / 2 },
        { x: size / 2, y: h / 2 },
        { x: -size / 2, y: h / 2 },
      ]
      ctx.beginPath()
      for (let i = 0; i < 3; i++) {
        const curr = pts[i]
        const next = pts[(i + 1) % 3]
        const prev = pts[(i + 2) % 3]
        // Vectors from current vertex to adjacent vertices
        const dx1 = prev.x - curr.x, dy1 = prev.y - curr.y
        const dx2 = next.x - curr.x, dy2 = next.y - curr.y
        const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1)
        const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2)
        // Points offset from vertex toward adjacent vertices
        const p1x = curr.x + (dx1 / len1) * r
        const p1y = curr.y + (dy1 / len1) * r
        const p2x = curr.x + (dx2 / len2) * r
        const p2y = curr.y + (dy2 / len2) * r
        if (i === 0) ctx.moveTo(p1x, p1y)
        else ctx.lineTo(p1x, p1y)
        ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y)
      }
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      ctx.restore()
    }

    const drawBlob = (x, y, size, color, points, rotation) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((rotation * Math.PI) / 180)
      const n = points.length
      const angleStep = (Math.PI * 2) / n
      // Build smooth blob using bezier curves
      const pts = points.map((r, i) => ({
        x: Math.cos(angleStep * i) * (size / 2) * r,
        y: Math.sin(angleStep * i) * (size / 2) * r,
      }))
      ctx.beginPath()
      ctx.moveTo(
        (pts[n - 1].x + pts[0].x) / 2,
        (pts[n - 1].y + pts[0].y) / 2
      )
      for (let i = 0; i < n; i++) {
        const next = pts[(i + 1) % n]
        const midX = (pts[i].x + next.x) / 2
        const midY = (pts[i].y + next.y) / 2
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY)
      }
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      ctx.restore()
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      shapes.forEach(shape => {
        // Update position (percentage-based)
        shape.x += shape.vx * 0.02
        shape.y += shape.vy * 0.02

        // Bounce off edges with padding
        const pad = 5
        if (shape.x < -pad) { shape.x = -pad; shape.vx *= -1 }
        if (shape.x > 100 + pad) { shape.x = 100 + pad; shape.vx *= -1 }
        if (shape.y < -pad) { shape.y = -pad; shape.vy *= -1 }
        if (shape.y > 100 + pad) { shape.y = 100 + pad; shape.vy *= -1 }

        // Update rotation for types that have it
        if (shape.rotSpeed) {
          shape.rotation += shape.rotSpeed
        }

        const px = (shape.x / 100) * canvas.width
        const py = (shape.y / 100) * canvas.height

        if (shape.type === 'circle') {
          drawCircle(px, py, shape.size, shape.color)
        } else if (shape.type === 'roundedTriangle') {
          drawRoundedTriangle(px, py, shape.size, shape.color, shape.rotation)
        } else if (shape.type === 'blob') {
          drawBlob(px, py, shape.size, shape.color, shape.points, shape.rotation)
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
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0, filter: 'blur(40px)' }}
    />
  )
}
