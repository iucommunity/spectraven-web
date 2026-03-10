import { useNavigate } from 'react-router-dom'
import { Calendar, MapPin } from 'lucide-react'
import { appHelper } from '../../lib/helpers/appHelper'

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

  return (
    <div onClick={handleClick}
      className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border overflow-hidden cursor-pointer group hover:shadow-lg hover:shadow-primary/10 transition-all duration-200">
      {/* Image with date badge — matches Flutter EventUIItem */}
      <div className="relative h-[150px] overflow-hidden rounded-t-2xl">
        {img ? (
          <img src={img} alt={event.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full bg-surface-tertiary flex items-center justify-center text-text-muted text-sm">No Image</div>
        )}

        {/* Date badge — bottom right like Flutter */}
        {startDate && (
          <div className="absolute bottom-2 right-2 bg-black/50 backdrop-blur-sm rounded-md px-2 py-1 text-center">
            <p className="text-white text-[22px] font-bold leading-none">{day}</p>
            <p className="text-[12px] font-bold leading-none bg-gradient-to-r from-[#5669FF] to-[#9F03FF] bg-clip-text text-transparent">{month}</p>
          </div>
        )}
      </div>

      {/* Content — matches Flutter EventUIItem layout */}
      <div className="p-3">
        {/* Title */}
        <h3 className="font-semibold text-[16px] text-text-primary line-clamp-1 mb-2">{event.name}</h3>

        {/* Date/Time row */}
        <div className="flex items-center gap-1.5 mb-1">
          <Calendar size={14} className="text-text-muted shrink-0" />
          <span className="text-[13px] text-text-muted line-clamp-1">
            {startDate ? appHelper.formatDateTime(startDate) : 'No date set'}
            {event.end ? ` — ${appHelper.formatTime(event.end)}` : ''}
          </span>
        </div>

        {/* Venue row */}
        <div className="flex items-center gap-1.5">
          <MapPin size={14} className="text-text-muted shrink-0" />
          <span className="text-[13px] text-text-muted line-clamp-1">
            {event.venueTitle || event.fullAddress || 'Not Set'}
          </span>
        </div>
      </div>
    </div>
  )
}
