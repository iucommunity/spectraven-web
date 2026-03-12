import { useState, useEffect } from 'react'
import { collectionGroup, query, where, orderBy, onSnapshot } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { invitationService } from '../../lib/services'
import { useAuth } from '../../contexts/AuthContext'
import { appHelper } from '../../lib/helpers/appHelper'
import { ATTENDING_STATUS } from '../../lib/constants'
import {
  Calendar, MapPin, Check, X, Loader2, TicketIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function InvitationsPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState('received')
  const [received, setReceived] = useState([])
  const [accepted, setAccepted] = useState([])
  const [loading, setLoading] = useState(true)

  /* ── Real-time listeners matching Flutter's collectionGroup queries ── */
  useEffect(() => {
    if (!user) return
    setLoading(true)

    if (tab === 'received') {
      const q = query(
        collectionGroup(db, 'invitations'),
        where('contact_id', '==', user.uid),
        where('attending_status', '==', ATTENDING_STATUS.PENDING),
        orderBy('created_at', 'desc'),
      )
      const unsub = onSnapshot(q, (snap) => {
        setReceived(snap.docs.map(d => ({
          id: d.id,
          eventId: d.ref.parent.parent.id,
          ...d.data(),
        })))
        setLoading(false)
      }, (err) => {
        console.error('Received invitations error:', err)
        setLoading(false)
      })
      return unsub
    } else {
      const q = query(
        collectionGroup(db, 'invitations'),
        where('contact_id', '==', user.uid),
        where('attending_status', '==', ATTENDING_STATUS.ATTENDING),
        orderBy('created_at', 'desc'),
      )
      const unsub = onSnapshot(q, (snap) => {
        setAccepted(snap.docs.map(d => ({
          id: d.id,
          eventId: d.ref.parent.parent.id,
          ...d.data(),
        })))
        setLoading(false)
      }, (err) => {
        console.error('Accepted invitations error:', err)
        setLoading(false)
      })
      return unsub
    }
  }, [user, tab])

  const handleRespond = async (inv, accept) => {
    try {
      await invitationService.updateInvitationStatus(inv.eventId, accept)
      toast.success(accept ? 'Invitation accepted!' : 'Invitation declined')
    } catch (err) {
      toast.error(err.message || 'Failed to respond')
    }
  }

  const items = tab === 'received' ? received : accepted

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Invitations</h1>

      {/* Tab Switcher */}
      <div className="flex gap-1 bg-surface-tertiary rounded-xl p-1 mb-6 w-fit">
        {[
          { key: 'received', label: 'Received' },
          { key: 'accepted', label: 'Accepted' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
              tab === t.key
                ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                : 'text-text-secondary hover:text-text-primary'
            }`}>{t.label}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#5669FF]" size={32} />
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-text-secondary">
          <TicketIcon size={48} className="text-text-muted mb-4" />
          <p className="text-base">No {tab} invitations</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(inv => (
            <InvitationCard
              key={inv.id}
              invitation={inv}
              tab={tab}
              onAccept={() => handleRespond(inv, true)}
              onDecline={() => handleRespond(inv, false)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Invitation Card (matches Flutter invitation_card.dart) ─── */
function InvitationCard({ invitation, tab, onAccept, onDecline }) {
  const [responding, setResponding] = useState(null)
  const event = invitation.event || {}
  const eventName = event.name || 'Event'
  const imageUrl = event.image_url || ''
  const venueTitle = event.venue_title || ''
  const status = event.status

  const startTs = event.start
  const startDate = startTs?.toDate?.()
    || (startTs?.seconds ? new Date(startTs.seconds * 1000) : null)
  const isCancelled = status === 'cancelled'
  const isPast = startDate && startDate < new Date()

  const handleAction = async (action) => {
    setResponding(action)
    try {
      if (action === 'accept') await onAccept()
      else await onDecline()
    } finally {
      setResponding(null)
    }
  }

  return (
    <div className="bg-surface/80 backdrop-blur-md rounded-xl border border-border p-4 transition-all hover:border-[#5669FF]/30">
      {/* Top row: image + details + badge */}
      <div className="flex gap-4">
        {/* Event Image — 80x80 matching Flutter */}
        <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0">
          {imageUrl ? (
            <img src={imageUrl} alt={eventName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-surface-tertiary flex items-center justify-center">
              <Calendar size={24} className="text-text-muted" />
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-base text-text-primary line-clamp-2 leading-snug">
              {eventName}
            </h3>
            {/* Status Badge — matches Flutter's pill: 15% alpha bg, rounded-xs */}
            {tab === 'accepted' && (
              <span className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-[12px] font-medium ${
                isCancelled
                  ? 'bg-red-500/15 text-red-400'
                  : isPast
                    ? 'bg-white/10 text-text-secondary'
                    : 'bg-green-500/15 text-green-400'
              }`}>
                {isCancelled ? 'Cancelled' : isPast ? 'Attended' : 'Attending'}
              </span>
            )}
          </div>

          {/* Date */}
          {startDate && (
            <div className="flex items-center gap-1.5 text-[13px] text-text-secondary mt-2">
              <Calendar size={13} className="shrink-0 text-text-muted" />
              <span>{appHelper.formatDateTime(startDate)}</span>
            </div>
          )}

          {/* Venue */}
          {venueTitle && (
            <div className="flex items-center gap-1.5 text-[13px] text-text-secondary mt-1">
              <MapPin size={13} className="shrink-0 text-text-muted" />
              <span className="line-clamp-1">{venueTitle}</span>
            </div>
          )}
        </div>
      </div>

      {/* Cancelled alert box — matches Flutter's error alert with icon */}
      {isCancelled && (
        <div className="mt-3 flex items-center gap-2 px-3 py-2.5 rounded-lg bg-red-500/8 border border-red-500/20">
          <X size={16} className="shrink-0 text-red-400" />
          <span className="text-[13px] text-red-400">This event has been cancelled</span>
        </div>
      )}

      {/* Accept / Decline — Flutter ActionButton style: filled primary vs outlined primary */}
      {tab === 'received' && !isCancelled && (
        <div className="flex gap-3 mt-4">
          {/* Decline — outlined: transparent bg, primary border, primary text */}
          <button
            onClick={() => handleAction('decline')}
            disabled={responding !== null}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 px-4 rounded-lg border border-[#5669FF] text-[#5669FF] text-sm font-semibold transition-all cursor-pointer hover:bg-[#5669FF]/10 disabled:opacity-50"
          >
            {responding === 'decline' ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <X size={18} />
            )}
            Decline
          </button>
          {/* Accept — filled: primary bg, white text */}
          <button
            onClick={() => handleAction('accept')}
            disabled={responding !== null}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 px-4 rounded-lg bg-[#5669FF] text-white text-sm font-semibold transition-all cursor-pointer hover:bg-[#4a5ce6] disabled:opacity-50"
          >
            {responding === 'accept' ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Check size={18} />
            )}
            Accept
          </button>
        </div>
      )}
    </div>
  )
}