import { useState, useEffect } from 'react'
import { eventService, algoliaService } from '../../lib/services'
import { EVENT_CATEGORIES } from '../../lib/constants'
import EventCard from '../../components/events/EventCard'
import { Search, SlidersHorizontal, LayoutGrid, List, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'

const PAGE_SIZE = 8

export default function ExploreEventsPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All Category')
  const [viewMode, setViewMode] = useState('grid')
  const [page, setPage] = useState(1)
  const [lastDoc, setLastDoc] = useState(null)

  const loadEvents = async (reset = false) => {
    setLoading(true)
    try {
      if (search.trim()) {
        const filters = category !== 'All Category' ? `category:${category}` : undefined
        const result = await algoliaService.searchEvents(search, { filters })
        const hits = result.hits.map(h => ({ id: h.objectID, ...h, start: h.start ? new Date(h.start * 1000) : null }))
        setEvents(hits)
      } else {
        const cat = category !== 'All Category' ? category : null
        const result = await eventService.getPublicEvents({
          lastDoc: reset ? null : lastDoc,
          pageSize: 50,
          category: cat
        })
        setEvents(prev => reset ? result.events : [...prev, ...result.events])
        setLastDoc(result.lastDoc)
      }
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }

  useEffect(() => {
    setEvents([])
    setLastDoc(null)
    setPage(1)
    loadEvents(true)
  }, [search, category])

  const totalPages = Math.max(1, Math.ceil(events.length / PAGE_SIZE))
  const paged = events.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div>
      {/* Filters bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setCategory('All Category')}
            className={`px-4 py-2 rounded-full text-[13px] font-semibold cursor-pointer transition-all ${
              category === 'All Category'
                ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                : 'bg-surface text-text-secondary border border-border hover:border-primary'
            }`}>All</button>
          {EVENT_CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`px-4 py-2 rounded-full text-[13px] font-semibold cursor-pointer transition-all ${
                category === c
                  ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                  : 'bg-surface text-text-secondary border border-border hover:border-primary'
              }`}>{c}</button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search events..."
              className="w-56 pl-9 pr-3 py-2 rounded-xl border border-border bg-surface text-[13px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" />
          </div>
          <div className="flex items-center rounded-xl border border-border bg-surface overflow-hidden">
            <button onClick={() => setViewMode('grid')}
              className={`w-9 h-9 flex items-center justify-center cursor-pointer ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-text-muted hover:text-primary'}`}>
              <LayoutGrid size={16} />
            </button>
            <button onClick={() => setViewMode('list')}
              className={`w-9 h-9 flex items-center justify-center cursor-pointer ${viewMode === 'list' ? 'bg-primary text-white' : 'text-text-muted hover:text-primary'}`}>
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : paged.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No events found</div>
      ) : (
        <div className={viewMode === 'grid'
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
          : 'space-y-3'
        }>
          {paged.map(e => <EventCard key={e.id} event={e} browsable />)}
        </div>
      )}

      {/* Pagination */}
      {events.length > PAGE_SIZE && (
        <div className="flex items-center justify-between mt-8">
          <p className="text-[13px] text-text-muted">
            Showing <span className="font-semibold text-text-primary">{Math.min(PAGE_SIZE, paged.length)}</span> out of <span className="font-semibold text-text-primary">{events.length}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="w-9 h-9 rounded-xl border border-border flex items-center justify-center hover:border-primary cursor-pointer disabled:opacity-40">
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(num => (
              <button key={num} onClick={() => setPage(num)}
                className={`w-9 h-9 rounded-xl text-[13px] font-semibold flex items-center justify-center cursor-pointer transition-all ${
                  page === num ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25' : 'border border-border hover:border-primary text-text-secondary'
                }`}>{num}</button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="w-9 h-9 rounded-xl bg-[#5669FF] text-white flex items-center justify-center hover:bg-primary-hover cursor-pointer disabled:opacity-40">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
