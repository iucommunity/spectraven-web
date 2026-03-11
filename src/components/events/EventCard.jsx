import { useState, useEffect, useRef } from 'react'
import { Calendar, MapPin, Users, Ticket } from 'lucide-react'
import { appHelper } from '../../lib/helpers/appHelper'

/* ─── Category badge color map ─── */
const CATEGORY_COLORS = {
  'Music & Concerts': { bg: 'bg-purple-500/20', text: 'text-purple-300', border: 'border-purple-500/30' },
  'Sports & Fitness': { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30' },
  'Food & Drink': { bg: 'bg-orange-500/20', text: 'text-orange-300', border: 'border-orange-500/30' },
  'Arts & Exhibitions': { bg: 'bg-pink-500/20', text: 'text-pink-300', border: 'border-pink-500/30' },
  'Workshops & Networking': { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30' },
}
const DEFAULT_BADGE = { bg: 'bg-[#5669FF]/20', text: 'text-[#5669FF]', border: 'border-[#5669FF]/30' }

/* ─── Image Slider ─── */
function ImageSlider({ images, name }) {
  const [current, setCurrent] = useState(0)
  const timerRef = useRef(null)

  useEffect(() => {
    if (images.length <= 1) return
    timerRef.current = setInterval(() => {
      setCurrent(prev => (prev + 1) % images.length)
    }, 3500)
    return () => clearInterval(timerRef.current)
  }, [images.length])

  if (!images || images.length === 0) {
    return (
      <div className="w-full h-full bg-surface-tertiary flex items-center justify-center text-text-muted text-xs">
        No Image
      </div>
    )
  }

  return (
    <div className="relative w-full h-full">
      {images.map((img, i) => (
        <img
          key={i}
          src={img}
          alt={`${name} ${i + 1}`}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${i === current ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      {/* Dots indicator */}
      {images.length > 1 && (
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-0.5">
          {images.map((_, i) => (
            <div
              key={i}
              className={`w-1 h-1 rounded-full transition-all ${i === current ? 'bg-white w-2' : 'bg-white/50'}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Ticket Price ─── */
function TicketPrice({ tickets }) {
  if (!tickets || tickets.length === 0) return null
  const prices = tickets.map(t => t.price || 0)
  const minPrice = Math.min(...prices)
  const isFree = minPrice === 0 && prices.every(p => p === 0)

  return (
    <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#5669FF]/10 border border-[#5669FF]/20">
      <Ticket size={9} className="text-[#5669FF]" />
      <span className="text-[9px] font-bold text-[#5669FF]">
        {isFree ? 'Free' : `$${minPrice.toFixed(0)}${prices.length > 1 ? '+' : ''}`}
      </span>
    </div>
  )
}

/* ─── Attendee Avatars ─── */
function AttendeeAvatars({ recentAttendees, attendeeCount, avatarSize = 16 }) {
  if (!attendeeCount || attendeeCount === 0) {
    return (
      <div className="flex items-center gap-1">
        <Users size={10} className="text-text-muted shrink-0" />
        <span className="text-[9px] text-text-muted">No attendees yet</span>
      </div>
    )
  }

  const overlap = avatarSize * 0.35
  const displayAttendees = (recentAttendees || []).slice(0, 5)
  const totalWidth = displayAttendees.length > 0
    ? (displayAttendees.length - 1) * (avatarSize - overlap) + avatarSize
    : 0

  return (
    <div className="flex items-center gap-1.5">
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
      <div className="flex items-center gap-0.5">
        {displayAttendees.length === 0 && <Users size={10} className="text-text-muted shrink-0" />}
        <span className="text-[9px] text-text-secondary font-medium">
          {attendeeCount} attending
        </span>
      </div>
    </div>
  )
}

/* ─── Event Card (0.73x compact) ─── */
export default function EventCard({ event, onClick, selected = false }) {
  const images = event.imageUrls || []

  const handleClick = () => {
    if (onClick) return onClick(event)
  }

  const startDate = event.start instanceof Date ? event.start : event.start ? new Date(event.start) : null
  const day = startDate ? startDate.getDate() : ''
  const month = startDate ? startDate.toLocaleString('en', { month: 'short' }).toUpperCase() : ''

  const badge = CATEGORY_COLORS[event.category] || DEFAULT_BADGE

  return (
    <div onClick={handleClick}
      className={`bg-surface/80 backdrop-blur-md rounded-xl border overflow-hidden cursor-pointer group hover:shadow-lg hover:shadow-primary/10 transition-all duration-200 ${
        selected ? 'border-[#5669FF] ring-1 ring-[#5669FF]/30' : 'border-border'
      }`}>
      {/* Image area — 4:3 aspect ratio */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-xl">
        <ImageSlider images={images} name={event.name} />

        {/* Category badge — top left */}
        {event.category && (
          <div className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full ${badge.bg} border ${badge.border} backdrop-blur-sm`}>
            <span className={`text-[8px] font-semibold ${badge.text}`}>{event.category}</span>
          </div>
        )}

        {/* Date badge — bottom right */}
        {startDate && (
          <div className="absolute bottom-1.5 right-1.5 bg-black/50 backdrop-blur-sm rounded-md px-1.5 py-1 text-center">
            <p className="text-white text-[14px] font-bold leading-none">{day}</p>
            <p className="text-[8px] font-bold leading-none bg-gradient-to-r from-[#5669FF] to-[#9F03FF] bg-clip-text text-transparent mt-0.5">{month}</p>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-2">
        <h3 className="font-semibold text-[11px] text-text-primary line-clamp-1 mb-1">{event.name}</h3>

        {/* Date/Time row */}
        <div className="flex items-center gap-1 mb-0.5">
          <Calendar size={9} className="text-text-muted shrink-0" />
          <span className="text-[9px] text-text-muted line-clamp-1">
            {startDate ? appHelper.formatDateTime(startDate) : 'No date set'}
          </span>
        </div>

        {/* Venue row */}
        <div className="flex items-center gap-1">
          <MapPin size={9} className="text-text-muted shrink-0" />
          <span className="text-[9px] text-text-muted line-clamp-1">
            {event.venueTitle || event.fullAddress || 'Not Set'}
          </span>
        </div>

        {/* Attendee avatars + ticket price */}
        <div className="flex items-center justify-between mt-1.5">
          <AttendeeAvatars
            recentAttendees={event.recentAttendees}
            attendeeCount={event.attendeeCount}
            avatarSize={16}
          />
          <TicketPrice tickets={event.tickets} />
        </div>
      </div>
    </div>
  )
}