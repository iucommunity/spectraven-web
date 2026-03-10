import { useNavigate } from 'react-router-dom'
import { Calendar, MapPin } from 'lucide-react'
import { appHelper } from '../../lib/helpers/appHelper'

// Category badge color map
const categoryColors = {
  'Music & Concerts': { bg: '#5669FF', light: 'rgba(86,105,255,0.12)' },
  'Sports & Fitness': { bg: '#F0635A', light: 'rgba(240,99,90,0.12)' },
  'Food & Drink': { bg: '#F59762', light: 'rgba(245,151,98,0.12)' },
  'Arts & Exhibitions': { bg: '#9F03FF', light: 'rgba(159,3,255,0.12)' },
  'Workshops & Networking': { bg: '#29D697', light: 'rgba(41,214,151,0.12)' },
}

export default function EventCard({ event, onClick, browsable = false }) {
  const navigate = useNavigate()
  const img = event.imageUrls?.[0]

  const handleClick = () => {
    if (onClick) return onClick(event)
    navigate(browsable ? `/events/browse/${event.id}` : `/events/${event.id}`)
  }

  // Format date for the overlay badge
  const startDate = event.start instanceof Date ? event.start : event.start ? new Date(event.start) : null
  const day = startDate ? startDate.getDate() : ''
  const month = startDate ? startDate.toLocaleString('en', { month: 'short' }).toUpperCase() : ''

  // Collaborators as attendees
  const attendees = event.collaborators || []
  const displayAvatars = attendees.slice(0, 3)
  const remainingCount = Math.max(0, attendees.length - 3)

  // Price from first ticket using payType (matching Flutter logic)
  const firstTicket = event.tickets?.[0]
  const payType = event.payType || 'Free'
  let priceLabel = 'Free'
  if (firstTicket && firstTicket.price > 0) {
    priceLabel = appHelper.priceToStringByType(firstTicket.price, payType)
  } else if (payType !== 'Free' && firstTicket) {
    priceLabel = appHelper.priceToStringByType(firstTicket.price || 0, payType)
  }

  // Category style
  const catColor = categoryColors[event.category] || { bg: '#5669FF', light: 'rgba(86,105,255,0.12)' }

  return (
    <div onClick={handleClick}
      className="bg-white rounded-2xl border border-border overflow-hidden cursor-pointer group hover:shadow-lg hover:shadow-primary/5 transition-all duration-200">
      {/* Image with badges */}
      <div className="relative h-[200px] overflow-hidden">
        {img ? (
          <img src={img} alt={event.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-surface-tertiary to-border flex items-center justify-center text-text-muted text-sm">No Image</div>
        )}

        {/* Category badge - colored pill */}
        {event.category && (
          <div
            className="absolute top-3 left-3 px-3 py-1.5 rounded-lg backdrop-blur-md shadow-sm"
            style={{ backgroundColor: catColor.light }}
          >
            <span className="text-[11px] font-bold" style={{ color: catColor.bg }}>
              {event.category}
            </span>
          </div>
        )}

        {/* Date badge */}
        {startDate && (
          <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm rounded-xl px-3 py-2 text-center min-w-[52px]">
            <p className="text-white text-xl font-bold leading-tight">{day}</p>
            <p className="text-[10px] font-bold tracking-wider bg-gradient-to-r from-[#5669FF] to-[#E91E8C] bg-clip-text text-transparent">{month}</p>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-[15px] text-text-primary line-clamp-1 mb-2">{event.name}</h3>

        {/* Date/Time */}
        <div className="flex items-center gap-2 mb-1.5">
          <Calendar size={14} className="text-[#5669FF] shrink-0" />
          <span className="text-[12px] text-text-secondary line-clamp-1">
            {startDate ? appHelper.formatDateTime(startDate) : 'No date set'}
            {event.end ? ` — ${appHelper.formatTime(event.end)}` : ''}
          </span>
        </div>

        {/* Venue */}
        <div className="flex items-center gap-2 mb-3">
          <MapPin size={14} className="text-[#5669FF] shrink-0" />
          <span className="text-[12px] text-text-secondary line-clamp-1">
            {event.venueTitle || event.fullAddress || 'Not Set'}
          </span>
        </div>

        {/* Attendees + Price row */}
        <div className="flex items-center justify-between">
          {/* Attendee avatars */}
          <div className="flex items-center">
            {attendees.length > 0 ? (
              <>
                <div className="flex -space-x-2">
                  {displayAvatars.map((collab, i) => {
                    const initial = (collab.firstName || collab.first_name || '?')[0]?.toUpperCase() || '?'
                    return (
                      <div key={i} className="w-7 h-7 rounded-full border-2 border-white bg-gradient-to-br from-[#5669FF] to-[#9F03FF] flex items-center justify-center shadow-sm">
                        <span className="text-white text-[9px] font-bold">{initial}</span>
                      </div>
                    )
                  })}
                </div>
                <span className="text-[11px] text-[#5669FF] font-semibold ml-2">
                  {remainingCount > 0 ? `+${remainingCount} Going` : `${attendees.length} Going`}
                </span>
              </>
            ) : (
              <span className="text-[11px] text-text-muted italic">No attendees yet</span>
            )}
          </div>

          {/* Price */}
          {priceLabel === 'Free' ? (
            <span className="text-[12px] font-bold text-[#29D697] bg-[#29D697]/10 px-2.5 py-1 rounded-full">
              Free
            </span>
          ) : (
            <span className="text-[14px] font-bold text-[#E91E8C]">
              {priceLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
