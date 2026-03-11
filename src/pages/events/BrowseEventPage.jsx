import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { eventService, userService, stripeService } from '../../lib/services'
import ImageCarousel from '../../components/common/ImageCarousel'
import Avatar from '../../components/ui/Avatar'
import Modal from '../../components/ui/Modal'
import { appHelper } from '../../lib/helpers/appHelper'
import { Calendar, MapPin, Loader2, Minus, Plus } from 'lucide-react'
import StripePaymentModal from '../../components/payments/StripePaymentModal'
import toast from 'react-hot-toast'

export default function BrowseEventPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [organizer, setOrganizer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showTicketModal, setShowTicketModal] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [selectedTicketIdx, setSelectedTicketIdx] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [purchasing, setPurchasing] = useState(false)
  const [paymentData, setPaymentData] = useState(null)

  useEffect(() => {
    if (!id) return
    const load = async () => {
      try {
        const e = await eventService.getEvent(id)
        setEvent(e)
        if (e) {
          const u = await userService.getUserById(e.userId)
          setOrganizer(u)
        }
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }
    load()
  }, [id])

  const handlePurchase = async () => {
    if (!selectedTicket || !user) return
    setPurchasing(true)
    try {
      const docId = `${user.uid}_${Date.now()}`
      const result = await stripeService.createPaymentIntent(id, selectedTicketIdx, quantity, docId)
      setPaymentData({
        clientSecret: result.clientSecret,
        amount: selectedTicket.price * quantity,
      })
    } catch (err) {
      toast.error(err.message || 'Failed to start checkout')
    } finally {
      setPurchasing(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
  if (!event) return <div className="text-center py-20 text-text-secondary">Event not found</div>

  const maxPerUser = event.maxTicketsPerUser || 10

  return (
    <div className="max-w-3xl mx-auto">
      <ImageCarousel images={event.imageUrls} height="h-72" className="mb-6" />

      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        <h1 className="text-2xl font-bold mb-4">{event.name}</h1>

        <div className="flex items-center gap-2 mb-3">
          <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center"><Calendar size={18} className="text-[#5669FF]" /></div>
          <div>
            <p className="text-sm font-medium">{event.start ? appHelper.formatDateTime(event.start) : 'No date'}</p>
            <p className="text-xs text-text-secondary">{event.end ? `Ends ${appHelper.formatDateTime(event.end)}` : ''}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-6">
          <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center"><MapPin size={18} className="text-[#5669FF]" /></div>
          <p className="text-sm">{event.venueTitle || event.fullAddress || 'No venue'}</p>
        </div>

        {/* Organizer */}
        {organizer && (
          <div onClick={() => navigate(`/users/${organizer.id}`)}
            className="flex items-center gap-3 p-3 bg-surface-secondary rounded-xl mb-6 cursor-pointer hover:bg-surface-tertiary">
            <Avatar src={organizer.avatarUrl} name={organizer.fullName} size="md" />
            <div>
              <p className="text-sm font-semibold">{organizer.fullName}</p>
              <p className="text-xs text-text-secondary">Organizer</p>
            </div>
          </div>
        )}

        <div className="border-t border-border pt-4">
          <h3 className="text-sm font-semibold text-text-secondary uppercase mb-2">About This Event</h3>
          <p className="text-sm text-text-secondary whitespace-pre-wrap">{event.description || 'No description'}</p>
        </div>
      </div>

      {/* Purchase button */}
      {event.isEditable && event.isPaid && (
        <button onClick={() => { setSelectedTicket(event.tickets?.[0]); setSelectedTicketIdx(0); setShowTicketModal(true) }}
          className="w-full py-3.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-medium hover:opacity-90 cursor-pointer text-lg">
          Purchase Tickets
        </button>
      )}
      {event.isEditable && !event.isPaid && event.isPublic && (
        <button className="w-full py-3.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-medium hover:opacity-90 cursor-pointer text-lg">
          Register (Free)
        </button>
      )}

      {/* Ticket Purchase Modal */}
      <Modal isOpen={showTicketModal && !paymentData} onClose={() => setShowTicketModal(false)} title="Purchase Tickets" size="sm">
        {event.tickets?.length > 1 && (
          <div className="space-y-2 mb-4">
            {event.tickets.map((t, i) => (
              <button key={i} onClick={() => { setSelectedTicket(t); setSelectedTicketIdx(i) }}
                className={`w-full p-3 rounded-lg border text-left cursor-pointer ${
                  selectedTicket === t ? 'border-[#5669FF] bg-primary-light' : 'border-border'
                }`}>
                <span className="font-medium">${t.price}</span>
                <span className="text-sm text-text-secondary ml-2">({t.quantity} available)</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-center gap-4 mb-6">
          <button onClick={() => setQuantity(q => Math.max(1, q - 1))}
            className="w-10 h-10 rounded-full border border-border flex items-center justify-center cursor-pointer hover:bg-surface-tertiary">
            <Minus size={18} />
          </button>
          <span className="text-2xl font-bold w-12 text-center">{quantity}</span>
          <button onClick={() => setQuantity(q => Math.min(maxPerUser, q + 1))}
            className="w-10 h-10 rounded-full border border-border flex items-center justify-center cursor-pointer hover:bg-surface-tertiary">
            <Plus size={18} />
          </button>
        </div>

        {selectedTicket && (
          <div className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg mb-4">
            <span className="text-sm text-text-secondary">Total</span>
            <span className="text-lg font-bold">${(selectedTicket.price * quantity).toFixed(2)}</span>
          </div>
        )}

        <button onClick={handlePurchase} disabled={purchasing}
          className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">
          {purchasing ? 'Processing...' : 'Purchase'}
        </button>
      </Modal>

      {/* Stripe Payment Modal */}
      <StripePaymentModal
        isOpen={!!paymentData}
        onClose={() => setPaymentData(null)}
        onSuccess={() => { setPaymentData(null); setShowTicketModal(false); window.location.href = '/tickets'; }}
        clientSecret={paymentData?.clientSecret}
        amount={paymentData?.amount}
      />
    </div>
  )
}
