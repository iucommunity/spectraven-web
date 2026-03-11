import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { eventService, userService, stripeService } from '../../lib/services'
import { useAuth } from '../../contexts/AuthContext'
import { appHelper } from '../../lib/helpers/appHelper'
import ImageCarousel from '../common/ImageCarousel'
import Avatar from '../ui/Avatar'
import {
  Calendar, MapPin, Users, Loader2, Minus, Plus,
  ShoppingBag, X,
} from 'lucide-react'
import StripePaymentModal from '../payments/StripePaymentModal'
import toast from 'react-hot-toast'

export default function BrowseEventPanel({ eventId, onClose }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [organizer, setOrganizer] = useState(null)
  const [loading, setLoading] = useState(true)

  // Ticket purchase state
  const [showPurchase, setShowPurchase] = useState(false)
  const [selectedTicketIdx, setSelectedTicketIdx] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [purchasing, setPurchasing] = useState(false)
  const [paymentData, setPaymentData] = useState(null)

  useEffect(() => {
    if (!eventId) return
    setLoading(true)
    setShowPurchase(false)
    setQuantity(1)
    setSelectedTicketIdx(0)
    setPaymentData(null)

    const unsub = eventService.onEventSnapshot(eventId, async (e) => {
      setEvent(e)
      setLoading(false)
      if (e?.userId) {
        try {
          const u = await userService.getUserById(e.userId)
          setOrganizer(u)
        } catch { /* ignore */ }
      }
    })
    return unsub
  }, [eventId])

  const handlePurchase = async () => {
    const ticket = event?.tickets?.[selectedTicketIdx]
    if (!ticket || !user) return
    setPurchasing(true)
    try {
      const docId = `${user.uid}_${Date.now()}`
      const result = await stripeService.createPaymentIntent(eventId, selectedTicketIdx, quantity, docId)
      setPaymentData({
        clientSecret: result.clientSecret,
        amount: ticket.price * quantity,
      })
    } catch (err) {
      toast.error(err.message || 'Failed to start checkout')
    } finally {
      setPurchasing(false)
    }
  }

  if (!eventId) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-sm">
        <p>Select an event to view details</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="animate-spin text-[#5669FF]" size={24} />
      </div>
    )
  }

  if (!event) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-sm">
        Event not found
      </div>
    )
  }

  const maxPerUser = event.maxTicketsPerUser || 10
  const selectedTicket = event.tickets?.[selectedTicketIdx]

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <h3 className="text-sm font-semibold text-text-primary">Event Details</h3>
        {onClose && (
          <button onClick={onClose} className="text-text-muted hover:text-text-primary cursor-pointer">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        {/* Image carousel */}
        <ImageCarousel images={event.imageUrls} height="h-44" />

        <div className="p-4 space-y-4">
          {/* Event Name */}
          <h2 className="text-lg font-bold text-text-primary leading-tight">{event.name}</h2>

          {/* Attendees */}
          {event.attendeeCount > 0 && (
            <div className="flex items-center gap-2">
              <Users size={14} className="text-[#5669FF]" />
              <span className="text-xs text-text-secondary">{event.attendeeCount} attending</span>
            </div>
          )}

          {/* Date/Time */}
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#5669FF]/10 flex items-center justify-center shrink-0 mt-0.5">
              <Calendar size={14} className="text-[#5669FF]" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-text-primary">
                {event.start ? appHelper.formatDateTime(event.start) : 'No date'}
              </p>
              {event.end && (
                <p className="text-[11px] text-text-muted">
                  Ends {appHelper.formatDateTime(event.end)}
                </p>
              )}
            </div>
          </div>

          {/* Venue */}
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#5669FF]/10 flex items-center justify-center shrink-0 mt-0.5">
              <MapPin size={14} className="text-[#5669FF]" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-text-primary">
                {event.venueTitle || 'Venue Not Set'}
              </p>
              {event.fullAddress && event.fullAddress !== event.venueTitle && (
                <p className="text-[11px] text-text-muted">{event.fullAddress}</p>
              )}
            </div>
          </div>

          {/* Organizer */}
          {organizer && (
            <div
              onClick={() => navigate(`/users/${organizer.id}`)}
              className="flex items-center gap-2.5 p-2.5 bg-surface-secondary rounded-xl cursor-pointer hover:bg-surface-tertiary transition-colors"
            >
              <Avatar src={organizer.avatarUrl} name={organizer.fullName} size="sm" />
              <div>
                <p className="text-[13px] font-semibold text-text-primary">{organizer.fullName}</p>
                <p className="text-[10px] text-text-muted">Organizer</p>
              </div>
            </div>
          )}

          {/* Description */}
          <div className="border-t border-border pt-3">
            <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wide mb-1.5">About This Event</h4>
            <p className="text-[13px] text-text-secondary whitespace-pre-wrap leading-relaxed">
              {event.description || 'No description'}
            </p>
          </div>

          {/* Ticket Purchase Section */}
          {showPurchase && event.tickets?.length > 0 && (
            <div className="border-t border-border pt-3 space-y-3">
              <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wide">Purchase Tickets</h4>

              {/* Ticket type selection */}
              {event.tickets.length > 1 && (
                <div className="space-y-1.5">
                  {event.tickets.map((t, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedTicketIdx(i)}
                      className={`w-full p-2.5 rounded-lg border text-left cursor-pointer transition-all text-[13px] ${
                        selectedTicketIdx === i
                          ? 'border-[#5669FF] bg-[#5669FF]/5'
                          : 'border-border hover:border-[#5669FF]/30'
                      }`}
                    >
                      <span className="font-semibold text-text-primary">${t.price}</span>
                      <span className="text-text-muted ml-1.5">({t.quantity} available)</span>
                      {t.description && (
                        <p className="text-[11px] text-text-muted mt-0.5">{t.description}</p>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Quantity */}
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full border border-border flex items-center justify-center cursor-pointer hover:bg-surface-tertiary">
                  <Minus size={14} />
                </button>
                <span className="text-xl font-bold w-10 text-center">{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(maxPerUser, q + 1))}
                  className="w-8 h-8 rounded-full border border-border flex items-center justify-center cursor-pointer hover:bg-surface-tertiary">
                  <Plus size={14} />
                </button>
              </div>

              {/* Total */}
              {selectedTicket && (
                <div className="flex justify-between items-center p-2.5 bg-surface-secondary rounded-lg">
                  <span className="text-[13px] text-text-secondary">Total</span>
                  <span className="text-base font-bold text-text-primary">
                    ${(selectedTicket.price * quantity).toFixed(2)}
                  </span>
                </div>
              )}

              {/* Checkout button */}
              <button
                onClick={handlePurchase}
                disabled={purchasing}
                className="w-full py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl text-[13px] font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-[#5669FF]/20"
              >
                {purchasing ? (
                  <><Loader2 size={14} className="animate-spin" /> Processing...</>
                ) : (
                  <><ShoppingBag size={14} /> Checkout</>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom action button */}
      {!showPurchase && event.isEditable && (
        <div className="p-4 border-t border-border shrink-0">
          {event.isPaid ? (
            <button
              onClick={() => setShowPurchase(true)}
              className="w-full py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl text-[13px] font-semibold hover:opacity-90 cursor-pointer shadow-md shadow-[#5669FF]/20"
            >
              Purchase Tickets
            </button>
          ) : event.isPublic ? (
            <button
              className="w-full py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl text-[13px] font-semibold hover:opacity-90 cursor-pointer shadow-md shadow-[#5669FF]/20"
            >
              Register (Free)
            </button>
          ) : null}
        </div>
      )}

      {/* Stripe Payment Modal */}
      <StripePaymentModal
        isOpen={!!paymentData}
        onClose={() => setPaymentData(null)}
        onSuccess={() => { setPaymentData(null); setShowPurchase(false); window.location.href = '/tickets'; }}
        clientSecret={paymentData?.clientSecret}
        amount={paymentData?.amount}
      />
    </div>
  )
}