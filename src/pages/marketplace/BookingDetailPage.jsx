import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { vendorService, stripeService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import {
  ArrowLeft, Loader2, Check, X as XIcon,
  CreditCard, Calendar, Users, MessageCircle, DollarSign,
} from 'lucide-react'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  pending: 'bg-yellow-500/10 text-yellow-600 border-yellow-200',
  confirmed: 'bg-green-500/10 text-green-600 border-green-200',
  completed: 'bg-[#5669FF]/10 text-[#5669FF] border-[#5669FF]/20',
  cancelled: 'bg-red-500/10 text-red-600 border-red-200',
}

export default function BookingDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState(false)

  const isVendor = booking && booking.vendorId === user?.uid
  const isCustomer = booking && booking.customerId === user?.uid

  useEffect(() => {
    if (!id) return
    vendorService.getBookingById(id).then(b => {
      setBooking(b)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [id])

  // Vendor: Accept/Decline
  const handleRespond = async (accept) => {
    setActionLoading(true)
    try {
      await vendorService.respondToBooking(id, accept)
      toast.success(accept ? 'Booking accepted!' : 'Booking declined')
      // Reload
      const b = await vendorService.getBookingById(id)
      setBooking(b)
    } catch (err) {
      toast.error(err.message || 'Failed to respond')
    } finally {
      setActionLoading(false)
    }
  }

  // Customer: Pay for confirmed booking
  const handlePay = async () => {
    setPaymentLoading(true)
    try {
      const { clientSecret } = await vendorService.getBookingPaymentSheet(id)

      // Load Stripe and confirm payment
      const stripe = await stripeService.getStripe()
      const { error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: { token: 'tok_visa' }, // This won't work in prod — need Elements
        },
      })

      // For web, we need to use Stripe Elements. Let's open a payment flow.
      // Actually, let's redirect to a Stripe-hosted checkout
      // For now, we use the existing StripePaymentModal approach
      toast.error('Payment flow requires Stripe Elements integration. Opening Stripe checkout...')

      // Alternative: Open Stripe checkout URL
      // For the MVP, let's use the confirmPayment approach with redirect
      if (clientSecret) {
        // Store the booking ID and navigate to a payment page
        navigate(`/booking/${id}/pay?secret=${encodeURIComponent(clientSecret)}&amount=${booking.price}`)
      }
    } catch (err) {
      toast.error(err.message || 'Failed to initiate payment')
    } finally {
      setPaymentLoading(false)
    }
  }

  // Customer: Complete payment after Stripe confirms
  const handleCompletePayment = async () => {
    setPaymentLoading(true)
    try {
      await vendorService.completeBookingPayment(id)
      toast.success('Payment completed! Service has been booked.')
      const b = await vendorService.getBookingById(id)
      setBooking(b)
    } catch (err) {
      toast.error(err.message || 'Failed to complete payment')
    } finally {
      setPaymentLoading(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
  }

  if (!booking) {
    return (
      <div className="text-center py-20">
        <p className="text-text-secondary">Booking not found</p>
        <button onClick={() => navigate('/booking')} className="mt-4 text-[#5669FF] hover:underline cursor-pointer">Back to bookings</button>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto">
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-text-secondary hover:text-text-primary mb-4 cursor-pointer text-sm">
        <ArrowLeft size={16} /> Back
      </button>
      <h1 className="text-2xl font-bold mb-6">Booking Details</h1>

      {/* Status badge */}
      <div className={`rounded-xl border p-4 mb-6 ${STATUS_COLORS[booking.status]}`}>
        <p className="font-semibold capitalize text-sm">{booking.status}</p>
        <p className="text-xs mt-0.5 opacity-80">
          {booking.status === 'pending' && (isVendor ? 'Waiting for your response' : 'Waiting for vendor response')}
          {booking.status === 'confirmed' && (isCustomer ? 'Payment required to complete booking' : 'Waiting for customer payment')}
          {booking.status === 'completed' && 'Booking completed and paid'}
          {booking.status === 'cancelled' && 'This booking was declined'}
        </p>
      </div>

      {/* Booking info */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-5 mb-6 space-y-4">
        <div>
          <h3 className="font-semibold text-base">{booking.listingTitle}</h3>
          <p className="text-xs text-text-muted capitalize mt-0.5">{booking.listingType}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {booking.eventDate && (
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-[#5669FF]" />
              <div>
                <p className="text-xs text-text-muted">Event Date</p>
                <p className="text-sm font-medium">{appHelper.formatDate(booking.eventDate)}</p>
              </div>
            </div>
          )}
          {booking.persons && (
            <div className="flex items-center gap-2">
              <Users size={16} className="text-[#5669FF]" />
              <div>
                <p className="text-xs text-text-muted">Guests</p>
                <p className="text-sm font-medium">{booking.persons}</p>
              </div>
            </div>
          )}
        </div>

        {booking.notes && (
          <div className="flex gap-2">
            <MessageCircle size={16} className="text-text-muted shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-text-muted">Notes</p>
              <p className="text-sm">{booking.notes}</p>
            </div>
          </div>
        )}

        {/* Price breakdown */}
        <div className="bg-surface-tertiary/50 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-text-secondary">Price</span>
            <span className="text-sm font-medium">${booking.price.toFixed(2)}</span>
          </div>
          {isVendor && (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-text-secondary">Commission (5%)</span>
                <span className="text-sm text-red-500">-${booking.commissionAmount.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="text-sm font-semibold">Your Payout</span>
                <span className="text-lg font-bold text-green-600">${booking.vendorPayout.toFixed(2)}</span>
              </div>
            </>
          )}
          {isCustomer && (
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="text-sm font-semibold">Total</span>
              <span className="text-lg font-bold text-[#5669FF]">${booking.price.toFixed(2)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      {/* Vendor: Accept/Decline pending bookings */}
      {isVendor && booking.status === 'pending' && (
        <div className="flex gap-3">
          <button onClick={() => handleRespond(false)} disabled={actionLoading}
            className="flex-1 py-3 border border-red-300 text-red-500 rounded-xl font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
            <XIcon size={18} /> Decline
          </button>
          <button onClick={() => handleRespond(true)} disabled={actionLoading}
            className="flex-1 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
            {actionLoading ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
            Accept
          </button>
        </div>
      )}

      {/* Customer: Pay for confirmed bookings */}
      {isCustomer && booking.status === 'confirmed' && (
        <button onClick={handleCompletePayment} disabled={paymentLoading}
          className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
          {paymentLoading ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />}
          Pay ${booking.price.toFixed(2)}
        </button>
      )}
    </div>
  )
}