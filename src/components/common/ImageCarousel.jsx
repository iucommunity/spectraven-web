import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function ImageCarousel({ images = [], className = '', height = 'h-64' }) {
  const [idx, setIdx] = useState(0)
  if (!images.length) return (
    <div className={`${height} bg-surface-tertiary flex items-center justify-center text-text-muted rounded-xl ${className}`}>
      No Images
    </div>
  )

  return (
    <div className={`relative ${height} rounded-xl overflow-hidden ${className}`}>
      <img src={images[idx]} alt="" className="w-full h-full object-cover" />
      {images.length > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); setIdx(i => (i - 1 + images.length) % images.length) }}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center">
            <ChevronLeft size={18} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); setIdx(i => (i + 1) % images.length) }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center">
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
            {images.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full ${i === idx ? 'bg-surface' : 'bg-surface/50'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
