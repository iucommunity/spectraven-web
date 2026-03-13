import { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { vendorService, eventService, marketplaceService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import {
  ArrowLeft, Calendar, Users, FileText, Loader2, Send,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function BookingRequestPage() {
  const { type, id } = useParams() // type: venue|catering|decoration, id: listing id
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [listing, setListing] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState({
    eventId: searchParams.get('eventId') || '',
    persons: '',
    notes: '',
  })

  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    const load = async () => {
      try {
        // Load listing
        let l = null
        if (type === 'venue') l = await marketplaceService.getVenueById(id)
        else if (type === 'catering') l = await marketplaceService.getCateringById(id)
        else if (type === 'decoration') l = await marketplaceService.getDecorationById(id)
        setListing(l)

        // Load user's events
        const res = await eventService.getMyEvents({ status: 'editable', pageSize: 50 })
        setEvents(res.events)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [type, id])

  const calculateTotal = () => {
    if (!listing) return 0
    const price = listing.pricePerPerson || listing.pricePerEvent || listing.price || 0
    if ((listing.pricePerPerson || listing.priceType === 'perPerson') && form.persons) {
      return price * Number(form.persons)
    }
    return price
  }

  const handleSubmit = async () => {
    if (!form.eventId) return toast.error('Please select an event')
    if (!listing) return

    const price = calculateTotal()
    if (price <= 0) return toast.error('Invalid price')

    setSubmitting(true)
    try {
      const selectedEvent = events.find(e => e.id === form.eventId)
      await vendorService.createBooking({
        vendor_id: listing.vendorId,
        event_id: form.eventId,
        listing_id: id,
        listing_type: type,
        listing_title: listing.title,
        price,
        notes: form.notes || '',
        event_date: selectedEvent?.start ? Math.floor(selectedEvent.start.getTime() / 1000) : undefined,
        persons: form.persons ? Number(form.persons) : undefined,
      })
      toast.success('Booking request sent!')
      navigate('/booking')
    } catch (err) {
      toast.error(err.message || 'Failed to create booking')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
  }

  if (!listing) {
    return <div className="text-center py-20 text-text-secondary">Listing not found</div>
  }

  const unitPrice = listing.pricePerPerson || listing.pricePerEvent || listing.price || 0
  const isPerPerson = listing.pricePerPerson > 0 || listing.priceType === 'perPerson'
  const total = calculateTotal()
  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF] text-sm"

  return (
    <div className="max-w-xl mx-auto">
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-text-secondary hover:text-text-primary mb-4 cursor-pointer text-sm">
        <ArrowLeft size={16} /> Back
      </button>
      <h1 className="text-2xl font-bold mb-6">Book Service</h1>

      {/* Listing preview */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-4 mb-6 flex items-center gap-4">
        {listing.imageUrls?.[0] ? (
          <img src={listing.imageUrls[0]} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
        ) : (
          <div className="w-16 h-16 rounded-xl bg-surface-tertiary shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm truncate">{listing.title}</h3>
          <p className="text-xs text-text-muted capitalize">{type}</p>
          <span className="text-sm font-semibold text-[#5669FF]">
            ${unitPrice.toFixed(2)} {isPerPerson ? '/ person' : '/ event'}
          </span>
        </div>
      </div>

      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 space-y-4">
        {/* Event selection */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            <Calendar size={14} className="inline mr-1" /> Select Event *
          </label>
          <select value={form.eventId} onChange={e => u('eventId', e.target.value)} className={inputCls}>
            <option value="">Choose an event...</option>
            {events.map(e => (
              <option key={e.id} value={e.id}>{e.name} — {appHelper.formatDate(e.start)}</option>
            ))}
          </select>
        </div>

        {/* Persons (for per-person pricing) */}
        {isPerPerson && (
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">
              <Users size={14} className="inline mr-1" /> Number of Guests
            </label>
            <input type="number" value={form.persons} onChange={e => u('persons', e.target.value)}
              className={inputCls} placeholder="e.g. 50" min="1" />
          </div>
        )}

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            <FileText size={14} className="inline mr-1" /> Notes (optional)
          </label>
          <textarea value={form.notes} onChange={e => u('notes', e.target.value)}
            rows={3} className={inputCls} placeholder="Any special requirements or requests..." />
        </div>

        {/* Price summary */}
        <div className="bg-surface-tertiary/50 rounded-xl p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-text-secondary">
              {isPerPerson && form.persons ? `$${unitPrice.toFixed(2)} x ${form.persons} guests` : 'Service price'}
            </span>
            <span className="text-sm font-semibold">${total.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border mt-2">
            <span className="text-sm font-semibold">Total</span>
            <span className="text-lg font-bold text-[#5669FF]">${total.toFixed(2)}</span>
          </div>
        </div>

        <button onClick={handleSubmit} disabled={submitting || !form.eventId}
          className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
          {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          Send Booking Request
        </button>
      </div>
    </div>
  )
}