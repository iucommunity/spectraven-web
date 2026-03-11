import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { eventService, algoliaService } from '../../lib/services'
import { EVENT_CATEGORIES } from '../../lib/constants'
import EventCard from '../../components/events/EventCard'
import CreateEventDialog from '../../components/events/CreateEventDialog'
import BrowseEventPanel from '../../components/events/BrowseEventPanel'
import MyEventDetailPanel from '../../components/events/MyEventDetailPanel'
import { Search, Plus, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'

const PAGE_SIZE = 12

export default function MyEventsPage() {
  const navigate = useNavigate()
  const [mainTab, setMainTab] = useState('discover') // 'discover' | 'myevents'
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState(null)

  // Clear selection when switching tabs
  const handleTabChange = (tab) => {
    setMainTab(tab)
    setSelectedEventId(null)
  }

  return (
    <div className="flex gap-0 h-[calc(100vh-80px)]">
      {/* ── Left panel: Event grid (2/3 or full width) ── */}
      <div className={`flex flex-col min-w-0 transition-all duration-300 ${
        selectedEventId ? 'flex-[2]' : 'flex-1'
      }`}>
        <div className="px-1 pb-2 shrink-0">
          {/* Top-level tabs */}
          <div className="flex items-center gap-1 mb-4 bg-surface-tertiary rounded-xl p-1 w-fit">
            <button
              onClick={() => handleTabChange('discover')}
              className={`px-5 py-2.5 rounded-lg text-[13px] font-semibold transition-all cursor-pointer ${
                mainTab === 'discover'
                  ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Discover Events
            </button>
            <button
              onClick={() => handleTabChange('myevents')}
              className={`px-5 py-2.5 rounded-lg text-[13px] font-semibold transition-all cursor-pointer ${
                mainTab === 'myevents'
                  ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              My Events
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-1 pb-4">
          {mainTab === 'discover'
            ? <DiscoverEvents selectedEventId={selectedEventId} onSelectEvent={setSelectedEventId} />
            : <MyEvents navigate={navigate} onCreateEvent={() => setShowCreateDialog(true)} selectedEventId={selectedEventId} onSelectEvent={setSelectedEventId} />
          }
        </div>

        <CreateEventDialog isOpen={showCreateDialog} onClose={() => setShowCreateDialog(false)} />
      </div>

      {/* ── Right panel: Detail / Browse (1/3) ── */}
      {selectedEventId && (
        <div className="flex-1 min-w-[320px] max-w-[420px] border-l border-border bg-surface/60 backdrop-blur-sm">
          {mainTab === 'discover' ? (
            <BrowseEventPanel eventId={selectedEventId} onClose={() => setSelectedEventId(null)} />
          ) : (
            <MyEventDetailPanel eventId={selectedEventId} onClose={() => setSelectedEventId(null)} />
          )}
        </div>
      )}
    </div>
  )
}

/* ─── Discover Events Tab ─── */
function DiscoverEvents({ selectedEventId, onSelectEvent }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [lastDoc, setLastDoc] = useState(null)
  const [page, setPage] = useState(1)

  const loadEvents = async (reset = false) => {
    setLoading(true)
    try {
      if (search.trim()) {
        const filters = category !== 'All' ? `category:${category}` : undefined
        const result = await algoliaService.searchEvents(search, { filters })
        const hits = result.hits.map(h => ({
          id: h.objectID, ...h,
          start: h.start ? new Date(h.start * 1000) : null,
        }))
        setEvents(hits)
      } else {
        // Fetch all public events without category filter (avoids missing composite index)
        const result = await eventService.getPublicEvents({
          lastDoc: reset ? null : lastDoc,
          pageSize: 50,
        })
        setEvents(prev => reset ? result.events : [...prev, ...result.events])
        setLastDoc(result.lastDoc)
      }
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }

  // Re-fetch only when search changes
  useEffect(() => {
    setEvents([])
    setLastDoc(null)
    setPage(1)
    loadEvents(true)
  }, [search])

  // Reset page when category changes (client-side filter)
  useEffect(() => { setPage(1) }, [category])

  // Apply category filter client-side
  const filtered = category === 'All'
    ? events
    : events.filter(e => e.category === category)

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <>
      {/* Search bar */}
      <div className="relative mb-4 max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search events..."
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-surface text-[12px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
        />
      </div>

      {/* Category filter pills */}
      <div className="flex items-center gap-1.5 flex-wrap mb-4">
        {['All', ...EVENT_CATEGORIES].map(c => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-all ${
              category === c
                ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                : 'bg-surface text-text-secondary border border-border hover:border-primary hover:text-primary'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Events grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-[#5669FF]" size={24} />
        </div>
      ) : paged.length === 0 ? (
        <div className="text-center py-16 text-text-secondary text-sm">No events found</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {paged.map(e => (
            <EventCard
              key={e.id}
              event={e}
              selected={selectedEventId === e.id}
              onClick={(ev) => onSelectEvent(ev.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {filtered.length > PAGE_SIZE && (
        <Pagination page={page} setPage={setPage} totalPages={totalPages} total={filtered.length} />
      )}
    </>
  )
}

/* ─── My Events Tab ─── */
function MyEvents({ navigate, onCreateEvent, selectedEventId, onSelectEvent }) {
  const [subTab, setSubTab] = useState('upcoming') // 'upcoming' | 'past'
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    setLoading(true)
    const status = subTab === 'upcoming' ? 'editable' : 'finished'
    const unsub = eventService.onMyEventsSnapshot(status, (evts) => {
      setEvents(evts)
      setLoading(false)
    })
    return unsub
  }, [subTab])

  useEffect(() => { setPage(1) }, [subTab, search])

  const filtered = events.filter(e => {
    if (search && !e.name?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <>
      {/* Sub-tabs + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-1 bg-surface-tertiary rounded-xl p-1">
          <button
            onClick={() => setSubTab('upcoming')}
            className={`px-4 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
              subTab === 'upcoming'
                ? 'bg-surface text-text-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            UPCOMING
          </button>
          <button
            onClick={() => setSubTab('past')}
            className={`px-4 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
              subTab === 'past'
                ? 'bg-surface text-text-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            PAST EVENTS
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search my events..."
              className="w-48 pl-9 pr-3 py-1.5 rounded-xl border border-border bg-surface text-[12px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
          <button
            onClick={onCreateEvent}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#5669FF] text-white rounded-xl text-[12px] font-semibold hover:bg-primary-hover cursor-pointer shadow-md shadow-[#5669FF]/25"
          >
            <Plus size={14} />
            Create Event
          </button>
        </div>
      </div>

      {/* Events grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-[#5669FF]" size={24} />
        </div>
      ) : paged.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-text-secondary text-sm mb-3">
            No {subTab === 'upcoming' ? 'upcoming' : 'past'} events
          </p>
          {subTab === 'upcoming' && (
            <button
              onClick={onCreateEvent}
              className="px-5 py-2 bg-[#5669FF] text-white rounded-xl text-sm font-medium hover:bg-primary-hover cursor-pointer"
            >
              Create Your First Event
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {paged.map(e => (
            <EventCard
              key={e.id}
              event={e}
              selected={selectedEventId === e.id}
              onClick={(ev) => onSelectEvent(ev.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {filtered.length > PAGE_SIZE && (
        <Pagination page={page} setPage={setPage} totalPages={totalPages} total={filtered.length} />
      )}
    </>
  )
}

/* ─── Shared Pagination ─── */
function Pagination({ page, setPage, totalPages, total }) {
  return (
    <div className="flex items-center justify-between mt-6">
      <p className="text-[12px] text-text-muted">
        Showing <span className="font-semibold text-text-primary">{Math.min(PAGE_SIZE, total - (page - 1) * PAGE_SIZE)}</span> of <span className="font-semibold text-text-primary">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
          className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:border-primary cursor-pointer disabled:opacity-40"
        >
          <ChevronLeft size={14} />
        </button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
          let num
          if (totalPages <= 5) num = i + 1
          else if (page <= 3) num = i + 1
          else if (page >= totalPages - 2) num = totalPages - 4 + i
          else num = page - 2 + i
          return (
            <button
              key={num}
              onClick={() => setPage(num)}
              className={`w-7 h-7 rounded-lg text-[11px] font-semibold flex items-center justify-center cursor-pointer transition-all ${
                page === num
                  ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                  : 'border border-border hover:border-primary text-text-secondary'
              }`}
            >
              {num}
            </button>
          )
        })}
        {totalPages > 5 && page < totalPages - 2 && (
          <span className="text-text-muted text-xs px-0.5">...</span>
        )}
        {totalPages > 5 && (
          <button
            onClick={() => setPage(totalPages)}
            className={`w-7 h-7 rounded-lg text-[11px] font-semibold flex items-center justify-center cursor-pointer ${
              page === totalPages ? 'bg-[#5669FF] text-white' : 'border border-border hover:border-primary text-text-secondary'
            }`}
          >
            {totalPages}
          </button>
        )}
        <button
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
          className="w-7 h-7 rounded-lg bg-[#5669FF] text-white flex items-center justify-center hover:bg-primary-hover cursor-pointer disabled:opacity-40"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}