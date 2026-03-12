import { useState, useEffect, useRef, useCallback } from 'react'
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { ticketService } from '../../lib/services'
import { useAuth } from '../../contexts/AuthContext'
import { appHelper } from '../../lib/helpers/appHelper'
import { QRCodeSVG } from 'qrcode.react'
import {
  Calendar, MapPin, Loader2, ChevronRight,
  ArrowLeftCircle, X, TicketIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function TicketsPage() {
  const { user } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTicket, setSelectedTicket] = useState(null)

  useEffect(() => {
    if (!user) return
    const ref = collection(db, 'users', user.uid, 'tickets')
    const q = query(ref, where('user_id', '==', user.uid), orderBy('created_at', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setTickets(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }, (err) => {
      console.error('Tickets fetch error:', err)
      setLoading(false)
    })
    return unsub
  }, [user])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Tickets</h1>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#5669FF]" size={32} />
        </div>
      ) : tickets.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No tickets yet</div>
      ) : (
        <div className="space-y-3">
          {tickets.map(t => (
            <TicketListItem key={t.id} ticket={t} onClick={() => setSelectedTicket(t)} />
          ))}
        </div>
      )}

      {/* Ticket Detail Modal */}
      {selectedTicket && (
        <TicketDetailView
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onRefunded={() => {
            setSelectedTicket(null)
          }}
        />
      )}
    </div>
  )
}

/* ─── Ticket List Item (matches Flutter view_tickets.dart) ─── */
function TicketListItem({ ticket, onClick }) {
  const event = ticket.event || {}
  const imageUrl = event.image_url || ''
  const name = event.name || 'Event'
  const start = event.start
  const venueTitle = event.venue_title || ''

  const startDate = start?.toDate?.()
    || (start?.seconds ? new Date(start.seconds * 1000) : null)

  return (
    <div onClick={onClick}
      className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-4 flex items-center gap-4 cursor-pointer hover:border-[#5669FF]/30 transition-all">
      {/* Thumbnail */}
      <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-surface-tertiary flex items-center justify-center">
            <TicketIcon size={24} className="text-text-muted" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-base text-text-primary line-clamp-2">{name}</h3>
        {startDate && (
          <div className="flex items-center gap-1.5 text-[13px] text-text-secondary mt-1.5">
            <Calendar size={14} className="shrink-0" />
            <span className="line-clamp-1">{appHelper.formatDateTime(startDate)}</span>
          </div>
        )}
        {venueTitle && (
          <div className="flex items-center gap-1.5 text-[13px] text-text-secondary mt-0.5">
            <MapPin size={14} className="shrink-0" />
            <span className="line-clamp-1">{venueTitle}</span>
          </div>
        )}
      </div>

      <ChevronRight size={18} className="text-text-muted shrink-0" />
    </div>
  )
}

/* ─── Ticket Detail View (matches Flutter explore_ticket_qr.dart) ─── */
function TicketDetailView({ ticket, onClose, onRefunded }) {
  const [qrData, setQrData] = useState('')
  const [qrLoading, setQrLoading] = useState(true)
  const [refunding, setRefunding] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const timerRef = useRef(null)

  const event = ticket.event || {}
  const name = event.name || 'Event'
  const start = event.start
  const venueTitle = event.venue_title || 'Not Set'
  const isFiat = ticket.is_fiat !== false
  const used = ticket.used === true

  const startDate = start?.toDate?.()
    || (start?.seconds ? new Date(start.seconds * 1000) : null)

  const priceDisplay = isFiat
    ? `$${(ticket.price || 0).toFixed(2)}`
    : `${ticket.price || 0} USDC`

  // Load QR code and auto-refresh every 30s (matches Flutter's Timer.periodic)
  const loadQR = useCallback(async () => {
    try {
      const data = await ticketService.getTicketQR(ticket.id)
      setQrData(data || '')
    } catch { /* ignore */ }
    finally { setQrLoading(false) }
  }, [ticket.id])

  useEffect(() => {
    loadQR()
    timerRef.current = setInterval(loadQR, 30000)
    return () => clearInterval(timerRef.current)
  }, [loadQR])

  const handleRefund = async () => {
    setRefunding(true)
    try {
      await ticketService.refundTicket(ticket.id)
      toast.success('Refund initiated successfully!')
      onRefunded()
    } catch (err) {
      toast.error(err.message || 'Failed to refund')
    } finally {
      setRefunding(false)
      setShowConfirm(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70" onClick={onClose} />
      <div className="relative z-10 max-w-[380px] w-full">
        {/* Header buttons */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Your Ticket</h2>
          <div className="flex items-center gap-2">
            {/* Refund button — only for unused fiat tickets */}
            {isFiat && !used && (
              <button onClick={() => setShowConfirm(true)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer text-white/80 hover:text-white transition-colors"
                title="Request Refund">
                <ArrowLeftCircle size={18} />
              </button>
            )}
            <button onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer text-white/80 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Ticket Card — gradient with QR, dotted divider, info */}
        <div className="relative">
          <div className="bg-gradient-to-br from-[#5669FF] to-[#9F03FF] rounded-3xl shadow-2xl shadow-[#5669FF]/30 overflow-hidden">
            {/* QR Code section */}
            <div className="px-8 pt-8 pb-5 flex justify-center">
              {qrLoading ? (
                <div className="w-[200px] h-[200px] flex items-center justify-center">
                  <Loader2 className="animate-spin text-white/60" size={32} />
                </div>
              ) : qrData ? (
                <div className="bg-white p-3 rounded-xl">
                  <QRCodeSVG value={qrData} size={180} />
                </div>
              ) : (
                <div className="w-[200px] h-[200px] bg-white/10 rounded-xl flex items-center justify-center">
                  <TicketIcon size={48} className="text-white/40" />
                </div>
              )}
            </div>

            {/* Dotted divider with cutout circles */}
            <div className="relative h-6">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#0f0f23]" />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-6 h-6 rounded-full bg-[#0f0f23]" />
              <div className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-white/30" />
            </div>

            {/* Ticket Info section */}
            <div className="px-8 pt-2 pb-8">
              <h3 className="text-[22px] font-bold text-white leading-tight mb-5">{name}</h3>

              {/* 3-column row: Date, Time, Price */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <InfoCol label="Date" value={startDate ? appHelper.formatDate(startDate) : '—'} />
                <InfoCol label="Time" value={startDate ? appHelper.formatTime(startDate) : '—'} />
                <InfoCol label="Price" value={priceDisplay} />
              </div>

              {/* Location */}
              <InfoCol label="Location" value={venueTitle} />

              {/* Quantity */}
              <div className="mt-4">
                <InfoCol label="Number of people" value={String(ticket.quantity || 1)} />
              </div>

              {/* Used badge */}
              {used && (
                <div className="mt-4 py-2 px-4 bg-white/10 rounded-lg text-center">
                  <span className="text-sm font-semibold text-white/80">Ticket Used</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Refund confirmation dialog */}
        {showConfirm && (
          <div className="absolute inset-0 z-20 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50 rounded-3xl" onClick={() => setShowConfirm(false)} />
            <div className="relative bg-[#1a1a2e] rounded-2xl p-6 max-w-[300px] w-full border border-white/10">
              <h4 className="text-lg font-semibold text-white mb-2">Refund Ticket</h4>
              <p className="text-sm text-white/60 mb-5">Are you sure you want a refund? This action cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={() => setShowConfirm(false)}
                  className="flex-1 py-2.5 border border-white/20 rounded-xl text-sm font-medium text-white/80 cursor-pointer hover:bg-white/5">
                  Cancel
                </button>
                <button onClick={handleRefund} disabled={refunding}
                  className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-1.5">
                  {refunding ? <><Loader2 size={14} className="animate-spin" /> Refunding...</> : 'Confirm Refund'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Info Column (label + value) ─── */
function InfoCol({ label, value }) {
  return (
    <div>
      <p className="text-[11px] text-white/60 mb-0.5">{label}</p>
      <p className="text-[13px] font-semibold text-white">{value}</p>
    </div>
  )
}