import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { marketplaceService, algoliaService } from '../../lib/services'
import { Search, Star, MapPin, Loader2 } from 'lucide-react'

export default function DecorationListPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [lastDoc, setLastDoc] = useState(null)
  const [hasMore, setHasMore] = useState(true)

  const load = async (reset = false) => {
    setLoading(true)
    try {
      if (search.trim()) {
        const result = await algoliaService.searchDecorations(search)
        setItems(result.hits.map(h => ({ id: h.objectID, ...h })))
        setHasMore(false)
      } else {
        const result = await marketplaceService.getDecorations({ lastDoc: reset ? null : lastDoc, pageSize: 12 })
        setItems(prev => reset ? result.items : [...prev, ...result.items])
        setLastDoc(result.lastDoc)
        setHasMore(result.items.length === 12)
      }
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }

  useEffect(() => { setItems([]); setLastDoc(null); load(true) }, [search])

  return (
    <div>
      <p className="text-text-secondary mb-6">Browse decoration packages</p>

      <div className="relative mb-6 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search decorations..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-surface text-[13px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" />
      </div>

      {loading && items.length === 0 ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No decorations found</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {items.map(v => (
              <div key={v.id} onClick={() => navigate(`/marketplace/decorations/${v.id}`)}
                className="gradient-border bg-surface cursor-pointer group hover:shadow-lg hover:shadow-primary/5 transition-all">
                <div className="h-[150px] overflow-hidden rounded-t-[14px]">
                  {v.imageUrls?.[0] ? <img src={v.imageUrls[0]} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /> :
                    <div className="w-full h-full bg-surface-tertiary flex items-center justify-center text-text-muted text-sm">No Image</div>}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-[14px] line-clamp-1 mb-1.5">{v.title}</h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Star size={14} className="text-yellow-500 fill-yellow-500" />
                      <span className="text-[12px] text-text-secondary font-medium">{v.averageRating?.toFixed(1) || '0.0'}</span>
                    </div>
                    <span className="text-[15px] font-bold text-[#E91E8C]">${v.pricePerEvent || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {hasMore && !loading && (
            <div className="flex justify-center mt-6">
              <button onClick={() => load()} className="px-6 py-2 text-sm text-[#5669FF] font-medium hover:bg-primary-light rounded-lg cursor-pointer">Load More</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
