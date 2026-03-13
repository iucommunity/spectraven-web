import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { vendorService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import {
  Calendar, Loader2, ArrowRight, CreditCard,
  Building2, UtensilsCrossed, Palette, Clock,
} from 'lucide-react'

const STATUS_COLORS = {
  pending: 'bg-yellow-500/10 text-yellow-600',
  confirmed: 'bg-green-500/10 text-green-600',
  completed: 'bg-[#5669FF]/10 text-[#5669FF]',
  cancelled: 'bg-red-500/10 text-red-600',
}

const TYPE_ICONS = {
  venue: Building2,
  catering: UtensilsCrossed,
  decoration: Palette,
}

const TYPE_COLORS = {
  venue: '#5669FF',
  catering: '#E91E8C',
  decoration: '#9F03FF',
}

export default function BookingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    const unsub = vendorService.onCustomerBookingsSnapshot(user.uid, (b) => {
      setBookings(b)
      setLoading(false)
    })
    return unsub
  }, [user])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">My Bookings</h1>
      <p className="text-text-secondary text-sm mb-6">View and manage your vendor bookings</p>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#5669FF]" size={32} />
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-20">
          <Clock size={48} className="mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary mb-4">No bookings yet</p>
          <button onClick={() => navigate('/marketplace')}
            className="px-6 py-2.5 bg-[#5669FF] text-white rounded-xl font-medium hover:opacity-90 cursor-pointer">
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map(b => {
            const Icon = TYPE_ICONS[b.listingType] || Building2
            const color = TYPE_COLORS[b.listingType] || '#5669FF'

            return (
              <div key={b.id}
                onClick={() => navigate(`/booking/${b.id}`)}
                className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-4 cursor-pointer hover:border-[#5669FF]/30 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${color}15` }}>
                    <Icon size={22} style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold truncate">{b.listingTitle}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize shrink-0 ml-2 ${STATUS_COLORS[b.status]}`}>
                        {b.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {b.eventDate && (
                        <span className="text-xs text-text-muted flex items-center gap-1">
                          <Calendar size={11} /> {appHelper.formatDate(b.eventDate)}
                        </span>
                      )}
                      <span className="text-xs font-semibold" style={{ color }}>${b.price.toFixed(2)}</span>
                    </div>
                    {b.status === 'confirmed' && (
                      <div className="flex items-center gap-1 mt-1.5 text-xs text-green-600 font-medium">
                        <CreditCard size={12} /> Payment required
                      </div>
                    )}
                  </div>
                  <ArrowRight size={16} className="text-text-muted shrink-0" />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}