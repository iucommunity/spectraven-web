import { useNavigate } from 'react-router-dom'
import { Calendar, MapPin, Users } from 'lucide-react'
import { appHelper } from '../../lib/helpers/appHelper'

function TicketPrice({ tickets }) {
  if (!tickets || tickets.length === 0) return null
  const prices = tickets.map(t => t.price || 0)
  const minPrice = Math.min(...prices)
  const isFree = minPrice === 0 && prices.every(p => p === 0)

  return (
    <span className="text-[13px] font-semibold text-[#5669FF] whitespace-nowrap">
      {isFree ? 'Free' : `$${minPrice.toFixed(0)}${prices.length > 1 ? '+' : ''}`}
    </span>
  )
}

function AttendeeAvatars({ recentAttendees, attendeeCount, avatarSize = 24 }) {
  if (!attendeeCount || attendeeCount === 0) {
    return (
      <div className="flex items-center gap-1.5">
        <Users size={14} className="text-text-muted shrink-0" />
        <span className="text-[13px] text-text-muted">No attendees yet</span>
      </div>
    )
  }

  const overlap = avatarSize * 0.35
  const displayAttendees = (recentAttendees || []).slice(0, 5)
  const totalWidth = displayAttendees.length > 0
    ? (displayAttendees.length - 1) * (avatarSize - overlap) + avatarSize
    : 0

  return (
    <div className="flex items-center gap-2">
      {displayAttendees.length > 0 && (
        <div className="relative" style={{ width: totalWidth, height: avatarSize }}>
          {displayAttendees.map((attendee, index) => (
            <div
              key={attendee.id || index}
              className="absolute top-0 rounded-full border-[1.5px] border-[#4A7DFF]/40 overflow-hidden"
              style={{
                left: index * (avatarSize - overlap),
                width: avatarSize,
                height: avatarSize,
                zIndex: index + 1,
                boxShadow: '0 0 8px rgba(74, 125, 255, 0.19)',
              }}
            >
              {attendee.avatarUrl ? (
                <img
                  src={attendee.avatarUrl}
                  alt={attendee.firstName}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <div className="w-full h-full bg-secondary flex items-center justify-center rounded-full">
                  <span className="text-text-primary font-semibold" style={{ fontSize: avatarSize * 0.45 }}>
                    {attendee.firstName ? attendee.firstName[0].toUpperCase() : '?'}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-1">
        {displayAttendees.length === 0 && <Users size={14} className="text-text-muted shrink-0" />}
        <span className="text-[13px] text-text-secondary font-medium">
          {attendeeCount} attending
        </span>
      </div>
    </div>
  )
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

        {/* Attendee avatars + ticket price */}
        <div className="flex items-center justify-between mt-2">
          <AttendeeAvatars
            recentAttendees={event.recentAttendees}
            attendeeCount={event.attendeeCount}
            avatarSize={24}
          />
          <TicketPrice tickets={event.tickets} />
        </div>
      </div>
    </div>
  )
}
