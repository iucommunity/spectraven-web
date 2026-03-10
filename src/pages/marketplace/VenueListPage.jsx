import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { marketplaceService, algoliaService, eventService } from '../../lib/services'
import { Search, Star, MapPin, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function VenueListPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const eventId = searchParams.get('eventId')
  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [lastDoc, setLastDoc] = useState(null)
  const [hasMore, setHasMore] = useState(true)

  const loadVenues = async (reset = false) => {
    setLoading(true)
    try {
      if (search.trim()) {
        const result = await algoliaService.searchVenues(search)
        setVenues(result.hits.map(h => ({ id: h.objectID, ...h })))
        setHasMore(false)
      } else {
        const result = await marketplaceService.getVenues({ lastDoc: reset ? null : lastDoc, pageSize: 12 })
        setVenues(prev => reset ? result.items : [...prev, ...result.items])
        setLastDoc(result.lastDoc)
        setHasMore(result.items.length === 12)
      }
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }

  useEffect(() => { setVenues([]); setLastDoc(null); loadVenues(true) }, [search])

  const selectVenue = async (venue) => {
    if (!eventId) return navigate(`/marketplace/venues/${venue.id}`)
    try {
      await eventService.updateVenue(false, eventId, venue.id)
      toast.success('Venue set!')
      navigate(`/events/${eventId}`)
    } catch (err) { toast.error(err.message || 'Failed') }
  }

  return (
    <div>
      <p className="text-text-secondary mb-6">{eventId ? 'Select a venue for your event' : 'Browse available venues'}</p>

      <div className="relative mb-6 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search venues..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-surface text-[13px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" />
      </div>

      {loading && venues.length === 0 ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : venues.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No venues found</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {venues.map(v => (
              <div key={v.id} onClick={() => selectVenue(v)}
                className="gradient-border bg-surface cursor-pointer group hover:shadow-lg hover:shadow-primary/5 transition-all">
                <div className="h-[150px] overflow-hidden rounded-t-[14px]">
                  {v.imageUrls?.[0] ? (
                    <img src={v.imageUrls[0]} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full bg-surface-tertiary flex items-center justify-center text-text-muted text-sm">No Image</div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-[14px] line-clamp-1 mb-1.5">{v.title}</h3>
                  {v.fullAddress && (
                    <div className="flex items-center gap-1.5 text-[12px] text-text-secondary mb-2">
                      <MapPin size={12} className="text-text-muted shrink-0" />
                      <span className="line-clamp-1">{v.fullAddress}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Star size={14} className="text-yellow-500 fill-yellow-500" />
                      <span className="text-[12px] text-text-secondary font-medium">{v.averageRating?.toFixed(1) || '0.0'} ({v.reviewAmount || 0})</span>
                    </div>
                    <span className="text-[15px] font-bold text-[#E91E8C]">${v.pricePerEvent || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {hasMore && !loading && (
            <div className="flex justify-center mt-8">
              <button onClick={() => loadVenues()}
                className="px-6 py-2.5 text-[13px] font-semibold text-primary border border-primary rounded-xl hover:bg-primary-light cursor-pointer">Load More</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
