import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  collection, query, where, orderBy, limit, doc, getDoc,
  getCountFromServer, getAggregateFromServer, getDocs,
  average, sum,
} from 'firebase/firestore'
import { db } from '../../lib/firebase'
import {
  Mail, Phone, MapPin, Edit, Eye, Calendar, MapPinned,
  ChevronRight, Star, Users, CalendarDays, Loader2,
  BadgeCheck, Store, DollarSign, Tag,
} from 'lucide-react'
import Avatar from '../../components/ui/Avatar'
import { appHelper } from '../../lib/helpers/appHelper'

export default function MyProfilePage() {
  const navigate = useNavigate()
  const { userDetail } = useAuth()
  const [stats, setStats] = useState({ attendees: 0, avgRating: 0, eventsThisMonth: 0 })
  const [recentEvents, setRecentEvents] = useState([])
  const [vendorServices, setVendorServices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userDetail) return
    const loadData = async () => {
      setLoading(true)
      try {
        const eventsRef = collection(db, 'events')

        // ── Statistics (matching Flutter's my_profile_page.dart) ──
        const now = new Date()
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        const nextMonthStart = now.getMonth() < 11
          ? new Date(now.getFullYear(), now.getMonth() + 1, 1)
          : new Date(now.getFullYear() + 1, 0, 1)

        const [attendeesSnap, ratingSnap, monthSnap] = await Promise.all([
          // Total attendees: sum('total_attendees') from private events
          getAggregateFromServer(
            query(eventsRef,
              where('user_id', '==', userDetail.id),
              where('visibility', '==', 'private'),
            ),
            { totalAttendees: sum('total_attendees') }
          ),
          // Average rating: average('rating') from all user events
          getAggregateFromServer(
            query(eventsRef, where('user_id', '==', userDetail.id)),
            { avgRating: average('rating') }
          ),
          // Events this month: count where start >= monthStart AND end < nextMonthStart
          getCountFromServer(
            query(eventsRef,
              where('user_id', '==', userDetail.id),
              where('start', '>=', monthStart),
              where('start', '<', nextMonthStart),
            )
          ),
        ])

        setStats({
          attendees: attendeesSnap.data().totalAttendees || 0,
          avgRating: ratingSnap.data().avgRating || 0,
          eventsThisMonth: monthSnap.data().count || 0,
        })

        // ── Recent Events (matching Flutter's browse_profile_page query) ──
        const recentQ = query(
          eventsRef,
          where('user_id', '==', userDetail.id),
          where('visibility', '==', 'public'),
          where('status', 'in', ['editable', 'finished']),
          orderBy('start', 'desc'),
          limit(5),
        )
        const recentSnap = await getDocs(recentQ)
        setRecentEvents(recentSnap.docs.map(d => {
          const data = d.data()
          return {
            id: d.id,
            ...data,
            start: data.start?.toDate?.() || (data.start?.seconds ? new Date(data.start.seconds * 1000) : new Date()),
            imageUrls: data.image_urls || [],
            venueTitle: data.venue_title || '',
            fullAddress: data.full_address || '',
          }
        }))

        // ── Vendor Services (if user is vendor — matching Flutter's browse_profile_page) ──
        if (userDetail.isVendor) {
          const servicesSnap = await getDocs(
            query(collection(db, 'users', userDetail.id, 'services'), orderBy('created_at', 'desc'))
          )
          const services = []
          for (const sDoc of servicesSnap.docs) {
            const refData = sDoc.data()
            const listingType = refData.listing_type || ''
            const listingId = refData.listing_id || sDoc.id
            const collName = listingType === 'venue' ? 'venues'
              : listingType === 'catering' ? 'caterings'
              : listingType === 'decoration' ? 'decorations'
              : 'venues'
            // Fetch listing by doc ID directly (like Flutter), not with where('__name__')
            const listingSnap = await getDoc(doc(db, collName, listingId))
            if (listingSnap.exists()) {
              const listing = listingSnap.data()
              services.push({
                ...listing,
                listing_type: listingType,
                listing_id: listingId,
                collection: collName,
              })
            }
          }
          setVendorServices(services)
        }
      } catch (err) {
        console.error('Failed to load profile data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [userDetail])

  if (!userDetail) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Profile</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/profile/edit')}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#5669FF] border border-[#5669FF] rounded-lg hover:bg-[#5669FF]/5 cursor-pointer">
            <Edit size={16} /> Edit Profile
          </button>
          <button onClick={() => navigate(`/profile/browse/${userDetail.id}`)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-[#5669FF] to-[#9F03FF] rounded-lg hover:opacity-90 cursor-pointer">
            <Eye size={16} /> View Public Profile
          </button>
        </div>
      </div>

      {/* ── Combined User Info + Statistics Card ── */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8 mb-6">
        <div className="flex gap-8">
          {/* Left: Avatar + Name + Vendor Badge */}
          <div className="flex flex-col items-center shrink-0">
            <Avatar src={userDetail.avatarUrl} name={userDetail.fullName} size="3xl" />
            <h2 className="text-xl font-bold mt-4 text-center">{userDetail.fullName}</h2>
            {userDetail.isVendor && (
              <div className="flex items-center gap-1.5 mt-2 px-3 py-1 bg-[#5669FF]/10 border border-[#5669FF]/30 rounded-full">
                <BadgeCheck size={14} className="text-[#5669FF]" />
                <span className="text-[12px] font-semibold text-[#5669FF]">Verified Vendor</span>
              </div>
            )}
          </div>

          {/* Right: Personal Info (top) + Stats (bottom) */}
          <div className="flex-1 flex flex-col gap-6 min-w-0">
            {/* Personal Info */}
            <div>
              <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-3">Personal Info</h3>
              <div className="space-y-3">
                <InfoRow icon={<Mail size={18} />} label="Email" value={userDetail.email} />
                <InfoRow icon={<Phone size={18} />} label="Phone" value={userDetail.phoneNumber} />
                <InfoRow icon={<MapPin size={18} />} label="Address" value={userDetail.fullAddress || `${userDetail.city}, ${userDetail.state}`} />
              </div>
            </div>

            {/* Event Statistics */}
            <div>
              <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-3">Event Statistics</h3>
              <div className="grid grid-cols-3 gap-3">
                <StatCard
                  icon={<Users size={18} />}
                  label="Total Attendees"
                  value={loading ? '...' : stats.attendees.toLocaleString()}
                  color="#5669FF"
                />
                <StatCard
                  icon={<Star size={18} />}
                  label="Average Rating"
                  value={loading ? '...' : stats.avgRating.toFixed(1)}
                  color="#FFBB33"
                />
                <StatCard
                  icon={<CalendarDays size={18} />}
                  label="Events This Month"
                  value={loading ? '...' : stats.eventsThisMonth}
                  color="#26EF76"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom Row: Recent Events + Vendor Services ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Events */}
        <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6">
          <h3 className="text-lg font-semibold text-text-primary mb-4">Recent Events</h3>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-[#5669FF]" size={24} />
            </div>
          ) : recentEvents.length === 0 ? (
            <p className="text-sm text-text-secondary py-4">No events yet</p>
          ) : (
            <div className="space-y-3">
              {recentEvents.map(event => (
                <EventListItem key={event.id} event={event} onClick={() => navigate(`/events/${event.id}`)} />
              ))}
            </div>
          )}
        </div>

        {/* Vendor Services (only if vendor) */}
        {userDetail.isVendor && (
          <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6">
            <h3 className="text-lg font-semibold text-text-primary mb-4">My Services</h3>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin text-[#5669FF]" size={24} />
              </div>
            ) : vendorServices.length === 0 ? (
              <p className="text-sm text-text-secondary py-4">No services listed yet</p>
            ) : (
              <div className="space-y-3">
                {vendorServices.map((listing, i) => (
                  <ListingCard
                    key={listing.listing_id || i}
                    listing={listing}
                    onClick={() => navigate(`/marketplace/${listing.collection}/${listing.listing_id}`)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Sub-components ─── */

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-[#5669FF]/10 flex items-center justify-center text-[#5669FF]">{icon}</div>
      <div>
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="text-sm font-medium text-text-primary">{value || '—'}</p>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className="rounded-xl border border-white/[0.12] bg-white/[0.04] p-4 text-center">
      <div className="flex justify-center mb-2" style={{ color }}>{icon}</div>
      <p className="text-2xl font-bold text-text-primary">{value}</p>
      <p className="text-[11px] text-text-muted mt-1">{label}</p>
    </div>
  )
}

function EventListItem({ event, onClick }) {
  const img = event.imageUrls?.[0]
  const startDate = event.start instanceof Date ? event.start : new Date()

  return (
    <div onClick={onClick}
      className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface/60 cursor-pointer hover:border-[#5669FF]/30 transition-colors">
      {/* Thumbnail */}
      <div className="w-[72px] h-[72px] rounded-lg overflow-hidden shrink-0">
        {img ? (
          <img src={img} alt={event.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-surface-tertiary flex items-center justify-center">
            <Calendar size={24} className="text-text-muted" />
          </div>
        )}
      </div>
      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-text-primary line-clamp-1">{event.name}</p>
        <div className="flex items-center gap-1.5 mt-1">
          <Calendar size={12} className="text-text-muted shrink-0" />
          <span className="text-[12px] text-text-muted line-clamp-1">
            {appHelper.formatDateTime(startDate)}
          </span>
        </div>
        {(event.venueTitle || event.fullAddress) && (
          <div className="flex items-center gap-1.5 mt-0.5">
            <MapPinned size={12} className="text-text-muted shrink-0" />
            <span className="text-[12px] text-text-muted line-clamp-1">
              {event.venueTitle || event.fullAddress}
            </span>
          </div>
        )}
      </div>
      <ChevronRight size={16} className="text-text-muted shrink-0" />
    </div>
  )
}

function ListingCard({ listing, onClick }) {
  const title = listing.title || ''
  const price = listing.price || listing.price_per_event || listing.price_per_person || 0
  const priceType = listing.price_type || 'perEvent'
  const images = listing.image_urls || []
  const listingType = listing.listing_type || ''
  const typeLabel = listingType ? listingType[0].toUpperCase() + listingType.slice(1) : ''

  return (
    <div onClick={onClick}
      className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface/60 cursor-pointer hover:border-[#5669FF]/30 transition-colors">
      {/* Image */}
      <div className="w-[72px] h-[72px] rounded-lg overflow-hidden shrink-0">
        {images.length > 0 ? (
          <img src={images[0]} alt={title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-surface-tertiary flex items-center justify-center">
            <Store size={24} className="text-text-muted" />
          </div>
        )}
      </div>
      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-text-primary line-clamp-1">{title}</p>
        <div className="flex items-center gap-1.5 mt-1">
          <Tag size={12} className="text-text-muted shrink-0" />
          <span className="text-[12px] text-text-muted">{typeLabel}</span>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <DollarSign size={12} className="text-[#5669FF] shrink-0" />
          <span className="text-[12px] text-[#5669FF] font-semibold">
            ${price.toFixed(0)} {priceType === 'perPerson' ? '/ person' : '/ event'}
          </span>
        </div>
      </div>
      <ChevronRight size={16} className="text-text-muted shrink-0" />
    </div>
  )
}