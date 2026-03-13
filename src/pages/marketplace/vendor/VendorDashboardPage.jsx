import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import { vendorService } from '../../../lib/services'
import { appHelper } from '../../../lib/helpers/appHelper'
import {
  ArrowLeft, DollarSign, TrendingUp, Clock, Plus,
  Loader2, ArrowRight, Check, X as XIcon, MessageCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  pending: 'bg-yellow-500/10 text-yellow-600',
  confirmed: 'bg-green-500/10 text-green-600',
  completed: 'bg-[#5669FF]/10 text-[#5669FF]',
  cancelled: 'bg-red-500/10 text-red-600',
}

export default function VendorDashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [earnings, setEarnings] = useState({ totalEarned: 0, incoming: 0 })
  const [bookings, setBookings] = useState([])
  const [listings, setListings] = useState([])
  const [respondingId, setRespondingId] = useState(null)

  useEffect(() => {
    if (!user) return
    const uid = user.uid

    // Load earnings and listings
    Promise.all([
      vendorService.getVendorEarnings(uid),
      vendorService.getMyListings(uid),
    ]).then(([e, l]) => {
      setEarnings(e)
      setListings(l)
    }).catch(() => {})

    // Real-time bookings
    const unsub = vendorService.onVendorBookingsSnapshot(uid, (b) => {
      setBookings(b)
      setLoading(false)
    }, (err) => {
      console.error('Vendor bookings error:', err)
      setLoading(false)
    })
    return unsub
  }, [user])

  const handleRespond = async (bookingId, accept) => {
    setRespondingId(bookingId)
    try {
      await vendorService.respondToBooking(bookingId, accept)
      toast.success(accept ? 'Booking accepted!' : 'Booking declined')
    } catch (err) {
      toast.error(err.message || 'Failed to respond')
    } finally {
      setRespondingId(null)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
  }

  const pendingBookings = bookings.filter(b => b.status === 'pending' || b.status === 'confirmed')

  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={() => navigate('/marketplace')}
        className="flex items-center gap-2 text-text-secondary hover:text-text-primary mb-4 cursor-pointer text-sm">
        <ArrowLeft size={16} /> Marketplace
      </button>
      <h1 className="text-2xl font-bold mb-6">Vendor Dashboard</h1>

      {/* Earnings */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-5">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign size={18} className="text-green-500" />
            <span className="text-sm text-text-muted">Total Earned</span>
          </div>
          <p className="text-2xl font-bold text-green-600">${earnings.totalEarned.toFixed(2)}</p>
        </div>
        <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={18} className="text-[#5669FF]" />
            <span className="text-sm text-text-muted">Incoming</span>
          </div>
          <p className="text-2xl font-bold text-[#5669FF]">${earnings.incoming.toFixed(2)}</p>
        </div>
      </div>

      {/* Upcoming Bookings */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Upcoming Bookings</h3>
          {bookings.length > 0 && (
            <button onClick={() => navigate('/marketplace/vendor/bookings')}
              className="text-xs text-[#5669FF] hover:underline cursor-pointer">View All</button>
          )}
        </div>

        {pendingBookings.length === 0 ? (
          <p className="text-sm text-text-muted text-center py-6">No upcoming bookings</p>
        ) : (
          <div className="space-y-3">
            {pendingBookings.slice(0, 5).map(b => (
              <div key={b.id} className="rounded-xl border border-border p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="text-sm font-semibold">{b.listingTitle}</h4>
                    <p className="text-xs text-text-muted">
                      {b.eventDate ? appHelper.formatDateTime(b.eventDate) : 'No date set'}
                      {b.persons ? ` · ${b.persons} guests` : ''}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${STATUS_COLORS[b.status]}`}>
                    {b.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#5669FF]">${b.price.toFixed(2)}</span>
                  {b.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleRespond(b.id, false)} disabled={respondingId === b.id}
                        className="px-3 py-1.5 border border-red-300 text-red-500 rounded-lg text-xs font-medium hover:bg-red-50 cursor-pointer disabled:opacity-50">
                        Decline
                      </button>
                      <button onClick={() => handleRespond(b.id, true)} disabled={respondingId === b.id}
                        className="px-3 py-1.5 bg-green-500 text-white rounded-lg text-xs font-medium hover:bg-green-600 cursor-pointer disabled:opacity-50">
                        {respondingId === b.id ? <Loader2 size={12} className="animate-spin" /> : 'Accept'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* My Services */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">My Services</h3>
        </div>

        {listings.length === 0 ? (
          <p className="text-sm text-text-muted text-center py-6">No services yet</p>
        ) : (
          <div className="space-y-3">
            {listings.map(l => (
              <div key={l.id} className="flex items-center gap-4 rounded-xl border border-border p-3">
                {l.imageUrls[0] ? (
                  <img src={l.imageUrls[0]} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-surface-tertiary shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold truncate">{l.title}</h4>
                  <p className="text-xs text-text-muted truncate">{l.description}</p>
                  <span className="text-xs font-semibold text-[#5669FF]">
                    ${l.price.toFixed(2)} {l.priceType === 'perPerson' ? '/ person' : '/ event'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}