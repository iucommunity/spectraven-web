import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { eventService } from '../../lib/services'
import { Calendar, MapPin, Building2, UtensilsCrossed, Palette, Loader2 } from 'lucide-react'
import { appHelper } from '../../lib/helpers/appHelper'

export default function BookingPage() {
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = eventService.onMyEventsSnapshot('editable', (evts) => {
      // Only show events that have at least one vendor booked
      const withBookings = evts.filter(e => e.venueId || e.cateringId || e.decorationId)
      setEvents(withBookings)
      setLoading(false)
    })
    return unsub
  }, [])

  return (
    <div>
      <p className="text-text-secondary mb-6">View vendor bookings for your events</p>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#5669FF]" size={32} />
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-text-secondary mb-4">No bookings yet</p>
          <button
            onClick={() => navigate('/marketplace')}
            className="px-6 py-2.5 bg-[#5669FF] text-white rounded-xl font-medium hover:bg-primary-hover cursor-pointer"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map(event => (
            <div key={event.id} className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-5">
              <div className="flex items-center gap-4 mb-4">
                {event.imageUrls?.[0] ? (
                  <img src={event.imageUrls[0]} alt={event.name} className="w-16 h-16 rounded-xl object-cover" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-surface-tertiary flex items-center justify-center">
                    <Calendar size={20} className="text-text-muted" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[15px] text-text-primary line-clamp-1">{event.name}</h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Calendar size={12} className="text-[#5669FF] shrink-0" />
                    <span className="text-[12px] text-text-secondary">{appHelper.formatDateTime(event.start)}</span>
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/events/${event.id}`)}
                  className="text-[12px] font-semibold text-[#5669FF] hover:underline cursor-pointer"
                >
                  View Event
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Venue */}
                <div className={`rounded-xl p-3 border ${event.venueId ? 'border-[#5669FF]/20 bg-[#5669FF]/5' : 'border-border bg-surface-tertiary'}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Building2 size={14} className={event.venueId ? 'text-[#5669FF]' : 'text-text-muted'} />
                    <span className="text-[11px] font-semibold text-text-secondary">Venue</span>
                  </div>
                  <p className="text-[13px] font-medium text-text-primary line-clamp-1">
                    {event.venueTitle || (event.venueId ? 'Booked' : 'Not set')}
                  </p>
                </div>

                {/* Catering */}
                <div className={`rounded-xl p-3 border ${event.cateringId ? 'border-[#E91E8C]/20 bg-[#E91E8C]/5' : 'border-border bg-surface-tertiary'}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <UtensilsCrossed size={14} className={event.cateringId ? 'text-[#E91E8C]' : 'text-text-muted'} />
                    <span className="text-[11px] font-semibold text-text-secondary">Catering</span>
                  </div>
                  <p className="text-[13px] font-medium text-text-primary line-clamp-1">
                    {event.cateringId ? 'Booked' : 'Not set'}
                  </p>
                </div>

                {/* Decoration */}
                <div className={`rounded-xl p-3 border ${event.decorationId ? 'border-[#9F03FF]/20 bg-[#9F03FF]/5' : 'border-border bg-surface-tertiary'}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Palette size={14} className={event.decorationId ? 'text-[#9F03FF]' : 'text-text-muted'} />
                    <span className="text-[11px] font-semibold text-text-secondary">Decoration</span>
                  </div>
                  <p className="text-[13px] font-medium text-text-primary line-clamp-1">
                    {event.decorationId ? 'Booked' : 'Not set'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
