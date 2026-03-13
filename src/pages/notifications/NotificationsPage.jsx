import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { db } from '../../lib/firebase'
import {
  collection, query, orderBy, onSnapshot, writeBatch, doc,
  where, getDocs, setDoc, addDoc, deleteDoc, serverTimestamp,
} from 'firebase/firestore'
import { appHelper } from '../../lib/helpers/appHelper'
import {
  Bell, Loader2, Ticket, Send, XCircle, UserPlus, User,
  CheckSquare, Wallet, ShoppingCart, CheckCircle, Star,
  ClipboardList, Trash2, X,
} from 'lucide-react'
import toast from 'react-hot-toast'

// ── Icon by notification type ──
function iconForType(type) {
  switch (type) {
    case 'booking_request': return ShoppingCart
    case 'booking_confirmed': return CheckSquare
    case 'booking_declined': return XCircle
    case 'booking_completed': return CheckCircle
    case 'booking_payout': return Wallet
    case 'event_review': return Star
    case 'service_review': return ClipboardList
    default: return null
  }
}

function iconForMessage(message) {
  const lower = (message || '').toLowerCase()
  if (lower.includes('ticket') && lower.includes('purchased')) return Ticket
  if (lower.includes('invited to')) return Send
  if (lower.includes('canceled')) return XCircle
  if (lower.includes('contact request') && lower.includes('sent')) return UserPlus
  if (lower.includes('contact request') && lower.includes('accepted')) return User
  if (lower.includes('has been ended')) return CheckSquare
  if (lower.includes('refund')) return Wallet
  return Bell
}

export default function NotificationsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [detailModal, setDetailModal] = useState(null)
  const [reviewModal, setReviewModal] = useState(null)
  const markedRef = useRef(false)

  useEffect(() => {
    if (!user) return
    const ref = collection(db, 'users', user.uid, 'notifications')
    const q = query(ref, orderBy('created_at', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return unsub
  }, [user])

  // Mark all as read on page load (like Flutter)
  useEffect(() => {
    if (!user || loading || markedRef.current) return
    markedRef.current = true
    markAllRead()
  }, [user, loading])

  const markAllRead = async () => {
    if (!user) return
    try {
      const ref = collection(db, 'users', user.uid, 'notifications')
      const q = query(ref, where('read', '==', false))
      const snap = await getDocs(q)
      if (snap.empty) return
      const batch = writeBatch(db)
      snap.docs.forEach(d => {
        batch.update(d.ref, { read: true })
      })
      // Reset count to 0 (like Flutter)
      const rtRef = doc(db, 'realtime_data', user.uid)
      batch.set(rtRef, { notification_count: 0 }, { merge: true })
      await batch.commit()
    } catch (err) {
      console.error('Failed to mark notifications as read:', err)
    }
  }

  const handleDelete = async (notifId) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notifications', notifId))
    } catch { /* ignore */ }
  }

  // ── Click handler matching Flutter's _onNotificationTap ──
  const handleNotificationTap = (n) => {
    const type = n.type
    const data = n.data || {}

    // Review notifications
    if (type === 'event_review' || type === 'service_review') {
      if (n.reviewed) return
      setReviewModal({ notifId: n.id, type, data })
      return
    }

    // Ticket purchase / refund — show detail dialog
    if (type === 'ticket_purchase' || type === 'refund') {
      setDetailModal(n)
      return
    }

    // Booking request
    if (type === 'booking_request') {
      const bookingId = data.booking_id
      if (bookingId) { navigate(`/booking/${bookingId}`); return }
    }

    // Booking confirmed / declined
    if (type === 'booking_confirmed' || type === 'booking_declined') {
      const bookingId = data.booking_id
      if (bookingId) { navigate(`/booking/${bookingId}`); return }
    }

    // Booking completed / payout
    if (type === 'booking_completed' || type === 'booking_payout') {
      const bookingId = data.booking_id
      if (bookingId) { navigate(`/booking/${bookingId}`); return }
    }

    // Event cancelled
    if (type === 'event_cancelled') {
      navigate('/invitations')
      return
    }

    // Event ended
    if (type === 'event_ended') {
      const eventId = data.event_id
      if (eventId) { navigate(`/events/browse/${eventId}`); return }
    }

    // Legacy message-based routing
    const message = (n.message || '').toLowerCase()
    if (message.includes('invited to')) { navigate('/invitations'); return }
    if (message.includes('contact request') && message.includes('sent')) { navigate('/contacts'); return }
    if (message.includes('contact request') && message.includes('accepted')) { navigate('/contacts'); return }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Notifications</h1>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-20">
          <Bell size={48} className="mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => {
            const Icon = iconForType(n.type) || iconForMessage(n.message)
            return (
              <div key={n.id}
                onClick={() => handleNotificationTap(n)}
                className={`flex items-start gap-3 p-4 rounded-xl border transition-colors cursor-pointer group ${
                  n.read ? 'bg-surface border-border hover:bg-surface-tertiary/50' : 'bg-[#5669FF]/5 border-[#5669FF]/20 hover:bg-[#5669FF]/10'
                }`}>
                {/* Icon */}
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  n.read ? 'bg-surface-tertiary' : 'bg-[#5669FF]/10'
                }`}>
                  <Icon size={18} className="text-[#5669FF]" />
                  {!n.read && (
                    <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#5669FF] border-2 border-white" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!n.read ? 'font-medium' : ''}`}>{n.message || n.body || n.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-text-muted">
                      {n.created_at ? appHelper.formatRelativeTime(
                        n.created_at.toDate ? n.created_at.toDate() : new Date(n.created_at.seconds * 1000)
                      ) : ''}
                    </p>
                    {n.reviewed && (
                      <span className="px-1.5 py-0.5 bg-[#5669FF]/10 text-[#5669FF] rounded-full text-[10px] font-semibold">
                        Reviewed
                      </span>
                    )}
                  </div>
                </div>

                {/* Delete button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(n.id) }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-500/10 rounded-lg cursor-pointer">
                  <Trash2 size={14} className="text-red-400" />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Ticket/Refund Detail Modal */}
      {detailModal && (
        <NotificationDetailModal
          notification={detailModal}
          onClose={() => setDetailModal(null)}
          onViewProfile={(uid) => { setDetailModal(null); navigate(`/users/${uid}`) }}
        />
      )}

      {/* Review Modal */}
      {reviewModal && (
        <ReviewModal
          userId={user?.uid}
          notifId={reviewModal.notifId}
          type={reviewModal.type}
          data={reviewModal.data}
          onClose={() => setReviewModal(null)}
          onSubmitted={() => {
            setReviewModal(null)
            toast.success('Thank you for your review!')
          }}
        />
      )}
    </div>
  )
}

// ── Ticket/Refund Detail Modal ──
function NotificationDetailModal({ notification, onClose, onViewProfile }) {
  const data = notification.data || {}
  const isRefund = notification.type === 'refund'
  const buyerName = [data.buyer_first_name, data.buyer_last_name].filter(Boolean).join(' ')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-surface rounded-2xl border border-border p-6 w-full max-w-sm mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${
            isRefund ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'
          }`}>
            {isRefund ? 'Refund' : 'Ticket Purchase'}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-surface-tertiary rounded-lg cursor-pointer">
            <X size={16} className="text-text-muted" />
          </button>
        </div>

        {/* Buyer info */}
        {data.buyer_id && (
          <div
            onClick={() => onViewProfile(data.buyer_id)}
            className="flex items-center gap-3 p-3 rounded-xl bg-surface-tertiary/50 mb-4 cursor-pointer hover:bg-surface-tertiary transition-colors">
            {data.buyer_avatar_url ? (
              <img src={data.buyer_avatar_url} alt="" className="w-10 h-10 rounded-full object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#5669FF]/10 flex items-center justify-center text-[#5669FF] font-bold text-sm">
                {(data.buyer_first_name || '?')[0]}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold">{buyerName || 'Unknown'}</p>
              <p className="text-xs text-text-muted">Tap to view profile</p>
            </div>
          </div>
        )}

        {/* Details */}
        <div className="rounded-xl border border-border p-4 space-y-2 mb-4">
          {data.event_name && (
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Event</span>
              <span className="font-medium text-right max-w-[60%] truncate">{data.event_name}</span>
            </div>
          )}
          {data.quantity != null && (
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Tickets</span>
              <span className="font-medium">{data.quantity}</span>
            </div>
          )}
          {data.price != null && (
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Price</span>
              <span className="font-medium">${Number(data.price).toFixed(2)} each</span>
            </div>
          )}
        </div>

        <p className="text-xs text-text-secondary text-center">{notification.message}</p>
      </div>
    </div>
  )
}

// ── Review Modal (star rating) ──
function ReviewModal({ userId, notifId, type, data, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const title = type === 'event_review'
    ? (data.event_name || 'Event')
    : (data.listing_title || 'Service')

  const subtitle = type === 'event_review'
    ? 'How was this event?'
    : 'How was this service?'

  const handleSubmit = async () => {
    if (rating === 0 || submitting) return
    setSubmitting(true)
    try {
      if (type === 'event_review') {
        const eventId = data.event_id
        await addDoc(collection(db, 'events', eventId, 'reviews'), {
          event_id: eventId,
          user_id: userId,
          rating,
          content: '',
          created_at: serverTimestamp(),
        })
      } else {
        const listingId = data.listing_id
        const listingType = data.listing_type
        const col = { venue: 'venues', catering: 'caterings', decoration: 'decorations' }[listingType] || 'venues'
        await addDoc(collection(db, col, listingId, 'reviews'), {
          listing_id: listingId,
          listing_type: listingType,
          user_id: userId,
          rating,
          content: '',
          created_at: serverTimestamp(),
        })
      }

      // Mark notification as reviewed
      await setDoc(doc(db, 'users', userId, 'notifications', notifId), { reviewed: true }, { merge: true })
      onSubmitted()
    } catch (err) {
      toast.error('Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-surface rounded-2xl border border-border p-6 w-full max-w-sm mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex justify-end mb-2">
          <button onClick={onClose} className="p-1 hover:bg-surface-tertiary rounded-lg cursor-pointer">
            <X size={16} className="text-text-muted" />
          </button>
        </div>

        <h3 className="text-lg font-semibold text-center mb-1">{title}</h3>
        <p className="text-sm text-text-secondary text-center mb-5">{subtitle}</p>

        {/* Star rating */}
        <div className="flex justify-center gap-2 mb-6">
          {[1, 2, 3, 4, 5].map(i => (
            <button key={i} onClick={() => setRating(i)} className="cursor-pointer">
              <Star
                size={36}
                className={i <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-text-muted'}
              />
            </button>
          ))}
        </div>

        <button
          onClick={handleSubmit}
          disabled={rating === 0 || submitting}
          className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 cursor-pointer disabled:opacity-40 flex items-center justify-center gap-2">
          {submitting ? <Loader2 size={18} className="animate-spin" /> : 'Submit Review'}
        </button>
      </div>
    </div>
  )
}