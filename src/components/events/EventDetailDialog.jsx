import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { eventService, userService, stripeService, ticketService } from '../../lib/services'
import { AttendeeAvatars } from './EventCard'
import ImageCarousel from '../common/ImageCarousel'
import Avatar from '../ui/Avatar'
import Modal from '../ui/Modal'
import { appHelper } from '../../lib/helpers/appHelper'
import StripePaymentModal from '../payments/StripePaymentModal'
import {
  Calendar, MapPin, Loader2, Minus, Plus, ShoppingBag,
  Video, VideoOff, X,
} from 'lucide-react'
import { collection, query, where, limit, getDocs } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import toast from 'react-hot-toast'

/* ─── Attendees Bottom Sheet ─── */
function AttendeesSheet({ isOpen, onClose, eventId }) {
  const [attendees, setAttendees] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isOpen || !eventId) return
    setLoading(true)
    const load = async () => {
      try {
        const q = query(
          collection(db, 'events', eventId, 'invitations'),
          where('attending_status', '==', 'Attending')
        )
        const snap = await getDocs(q)
        setAttendees(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }
    load()
  }, [isOpen, eventId])

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="All Attendees" size="sm">
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#5669FF]" size={24} /></div>
      ) : attendees.length === 0 ? (
        <p className="text-center text-text-muted text-sm py-8">No attendees yet</p>
      ) : (
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {attendees.map(a => (
            <div key={a.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-secondary">
              <Avatar name={`${a.first_name || ''} ${a.last_name || ''}`} src={a.avatar_url} size="sm" />
              <span className="text-sm font-medium text-text-primary">{a.first_name} {a.last_name}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}

/* ─── Purchase Tickets Sheet ─── */
function PurchaseSheet({ isOpen, onClose, event }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [purchasing, setPurchasing] = useState(false)
  const [paymentData, setPaymentData] = useState(null) // { clientSecret, amount, docId }

  if (!event?.tickets?.length) return null

  const maxPerUser = event.maxTicketsPerUser || 10
  const ticket = event.tickets[selectedIdx]

  // Matches Flutter flow: createPaymentIntent → reserveTicket → show payment UI
  const handleCheckout = async () => {
    if (!ticket || !user) return
    setPurchasing(true)
    try {
      const docId = `${user.uid}_${Date.now()}`

      // Step 1: Create PaymentIntent
      const result = await stripeService.createPaymentIntent(event.id, selectedIdx, quantity, docId)

      // Step 2: Reserve tickets on blockchain (must happen BEFORE payment)
      await ticketService.reserveTicket(event.id, selectedIdx, quantity)

      setPaymentData({
        clientSecret: result.clientSecret,
        amount: ticket.price * quantity,
        docId,
      })
    } catch (err) {
      toast.error(err.message || 'Failed to start checkout')
    } finally {
      setPurchasing(false)
    }
  }

  // Release blockchain reservation when payment is cancelled/closed
  const handlePaymentClose = async () => {
    try {
      await ticketService.releaseReservedTicket(event.id)
    } catch { /* ignore */ }
    setPaymentData(null)
  }

  // After successful payment, wait for ticket to appear in Firestore (matches Flutter's 30s timeout)
  const handlePaymentSuccess = async () => {
    const docId = paymentData?.docId
    setPaymentData(null)
    onClose()

    toast.success('Payment successful! Your ticket is being created...')

    if (docId && user) {
      try {
        // Wait for webhook to create the ticket document (up to 30s)
        const { doc: firestoreDoc, onSnapshot: onSnap } = await import('firebase/firestore')
        await new Promise((resolve, reject) => {
          const ticketRef = firestoreDoc(db, 'users', user.uid, 'tickets', docId)
          const timeout = setTimeout(() => {
            unsub()
            reject(new Error('timeout'))
          }, 30000)
          const unsub = onSnap(ticketRef, (snap) => {
            if (snap.exists()) {
              clearTimeout(timeout)
              unsub()
              resolve()
            }
          })
        })
        toast.success('Ticket purchased successfully!')
      } catch {
        toast('Your ticket will appear shortly.', { icon: '⏳' })
      }
    }

    navigate('/tickets')
  }

  return (
    <>
      <Modal isOpen={isOpen && !paymentData} onClose={onClose} title="Purchase Tickets" size="sm">
        <div className="space-y-4">
          {/* Quantity selector */}
          <div>
            <label className="block text-[13px] font-medium text-text-secondary mb-2">How many tickets?</label>
            <div className="flex items-center justify-center gap-4">
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-full border border-border flex items-center justify-center cursor-pointer hover:bg-surface-tertiary">
                <Minus size={16} />
              </button>
              <span className="text-2xl font-bold w-12 text-center">{quantity}</span>
              <button onClick={() => setQuantity(q => Math.min(maxPerUser, q + 1))}
                className="w-10 h-10 rounded-full border border-border flex items-center justify-center cursor-pointer hover:bg-surface-tertiary">
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Ticket type selection */}
          <div className="space-y-2">
            <label className="block text-[13px] font-medium text-text-secondary">Select ticket type</label>
            {event.tickets.map((t, i) => (
              <button
                key={i}
                onClick={() => setSelectedIdx(i)}
                className={`w-full p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  selectedIdx === i
                    ? 'border-[#5669FF] bg-[#5669FF]/5'
                    : 'border-border hover:border-[#5669FF]/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold bg-gradient-to-r from-[#5669FF] to-[#9F03FF] bg-clip-text text-transparent">
                    ${t.price}
                  </span>
                  <span className="text-xs text-text-muted">{t.quantity} available</span>
                </div>
                {t.description && (
                  <p className="text-[13px] text-text-muted mt-1">{t.description}</p>
                )}
              </button>
            ))}
          </div>

          {/* Total */}
          {ticket && (
            <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-xl">
              <span className="text-sm text-text-secondary">Total</span>
              <span className="text-xl font-bold text-text-primary">${(ticket.price * quantity).toFixed(2)}</span>
            </div>
          )}

          {/* Checkout */}
          <button
            onClick={handleCheckout}
            disabled={purchasing}
            className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-[#5669FF]/20"
          >
            {purchasing ? (
              <><Loader2 size={16} className="animate-spin" /> Processing...</>
            ) : (
              <><ShoppingBag size={16} /> Checkout</>
            )}
          </button>
        </div>
      </Modal>

      {/* Stripe Payment Modal */}
      <StripePaymentModal
        isOpen={!!paymentData}
        onClose={handlePaymentClose}
        onSuccess={handlePaymentSuccess}
        clientSecret={paymentData?.clientSecret}
        amount={paymentData?.amount}
      />
    </>
  )
}

/* ─── Main Event Detail Dialog ─── */
export default function EventDetailDialog({ isOpen, onClose, eventId }) {
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [organizer, setOrganizer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [hasVideo, setHasVideo] = useState(false)
  const [showAttendees, setShowAttendees] = useState(false)
  const [showPurchase, setShowPurchase] = useState(false)

  useEffect(() => {
    if (!isOpen || !eventId) return
    setLoading(true)
    setHasVideo(false)
    setOrganizer(null)

    const unsub = eventService.onEventSnapshot(eventId, async (e) => {
      setEvent(e)
      setLoading(false)

      // Load organizer
      if (e?.userId) {
        try {
          const u = await userService.getUserById(e.userId)
          setOrganizer(u)
        } catch { /* ignore */ }
      }

      // Check for attached videos
      try {
        const vq = query(
          collection(db, 'videos'),
          where('event_id', '==', eventId),
          limit(1)
        )
        const snap = await getDocs(vq)
        setHasVideo(!snap.empty)
      } catch { /* ignore */ }
    })
    return unsub
  }, [isOpen, eventId])

  if (!isOpen) return null

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/60" onClick={onClose} />
        <div className="relative bg-surface rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
          {/* Close button */}
          <button onClick={onClose}
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center cursor-pointer backdrop-blur-sm">
            <X size={16} />
          </button>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-[#5669FF]" size={32} />
            </div>
          ) : !event ? (
            <div className="text-center py-20 text-text-muted">Event not found</div>
          ) : (
            <>
              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto">
                {/* Image — 1.7x taller */}
                <ImageCarousel images={event.imageUrls} height="h-[380px]" />

                <div className="p-6 space-y-5">
                  {/* Event Title */}
                  <h1 className="text-2xl font-bold text-text-primary leading-tight">{event.name}</h1>

                  {/* Attendees widget — same style as event card with View All */}
                  <AttendeeAvatars
                    recentAttendees={event.recentAttendees}
                    attendeeCount={event.attendeeCount}
                    avatarSize={30}
                    onViewAll={() => setShowAttendees(true)}
                  />

                  {/* Date/Time */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#5669FF]/10 flex items-center justify-center shrink-0">
                      <Calendar size={18} className="text-[#5669FF]" />
                    </div>
                    <div>
                      <p className="text-[15px] font-medium text-text-primary">
                        {event.start ? appHelper.formatDateTime(event.start) : 'No date'}
                      </p>
                      {event.end && (
                        <p className="text-[13px] text-text-muted mt-0.5">
                          Ends {appHelper.formatDateTime(event.end)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Venue */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#5669FF]/10 flex items-center justify-center shrink-0">
                      <MapPin size={18} className="text-[#5669FF]" />
                    </div>
                    <div>
                      <p className="text-[15px] font-medium text-text-primary">
                        {event.venueTitle || 'Venue Not Set'}
                      </p>
                      {event.fullAddress && event.fullAddress !== event.venueTitle && (
                        <p className="text-[13px] text-text-muted mt-0.5">{event.fullAddress}</p>
                      )}
                    </div>
                  </div>

                  {/* Organizer */}
                  {organizer && (
                    <div className="flex items-center justify-between p-3 bg-surface-secondary rounded-xl">
                      <div className="flex items-center gap-3">
                        <Avatar src={organizer.avatarUrl} name={organizer.fullName} size="md" />
                        <div>
                          <p className="text-[15px] font-semibold text-text-primary">{organizer.fullName}</p>
                          <p className="text-[12px] text-text-muted">Organizer</p>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate(`/users/${organizer.id}`)}
                        className="px-4 py-1.5 text-[13px] font-semibold text-[#5669FF] border border-[#5669FF]/30 rounded-lg hover:bg-[#5669FF]/5 cursor-pointer transition-colors"
                      >
                        View
                      </button>
                    </div>
                  )}

                  {/* Description */}
                  <div className="border-t border-border pt-4">
                    <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-2">About This Event</h3>
                    <p className="text-[15px] text-text-secondary whitespace-pre-wrap leading-relaxed">
                      {event.description || 'No description'}
                    </p>
                  </div>

                  {/* Attached Video */}
                  <div className="flex items-center gap-2.5 py-2">
                    {hasVideo ? (
                      <>
                        <Video size={18} className="text-green-400" />
                        <span className="text-sm font-medium text-green-400">Attached Video</span>
                      </>
                    ) : (
                      <>
                        <VideoOff size={18} className="text-text-muted" />
                        <span className="text-sm text-text-muted">No video attached</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom action — Purchase Tickets */}
              {event.isEditable && event.isPublic && (
                <div className="p-4 border-t border-border shrink-0">
                  {event.isPaid ? (
                    <button
                      onClick={() => setShowPurchase(true)}
                      className="w-full py-3.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold text-base hover:opacity-90 cursor-pointer shadow-lg shadow-[#5669FF]/20 flex items-center justify-center gap-2"
                    >
                      <ShoppingBag size={18} /> Purchase Tickets
                    </button>
                  ) : (
                    <button
                      className="w-full py-3.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold text-base hover:opacity-90 cursor-pointer shadow-lg shadow-[#5669FF]/20"
                    >
                      Register (Free)
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Sub-modals */}
      <AttendeesSheet isOpen={showAttendees} onClose={() => setShowAttendees(false)} eventId={eventId} />
      <PurchaseSheet isOpen={showPurchase} onClose={() => setShowPurchase(false)} event={event} />
    </>
  )
}