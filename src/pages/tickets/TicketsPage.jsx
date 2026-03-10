import { useState, useEffect } from 'react'
import { ticketService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import Modal from '../../components/ui/Modal'
import { Calendar, MapPin, QrCode, Loader2 } from 'lucide-react'

export default function TicketsPage() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTicket, setSelectedTicket] = useState(null)

  useEffect(() => {
    ticketService.getMyTickets()
      .then(setTickets)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Tickets</h1>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : tickets.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No tickets yet</div>
      ) : (
        <div className="space-y-3">
          {tickets.map(t => (
            <div key={t.id} onClick={() => setSelectedTicket(t)}
              className="bg-surface/80 backdrop-blur-md rounded-xl border border-border p-4 flex items-center gap-4 cursor-pointer hover:shadow-sm transition-shadow">
              <div className="w-16 h-16 rounded-lg bg-surface-tertiary overflow-hidden shrink-0">
                {t.event_image ? <img src={t.event_image} alt="" className="w-full h-full object-cover" /> : null}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm truncate">{t.event_name || 'Event'}</h3>
                {t.event_date && (
                  <div className="flex items-center gap-1 text-xs text-text-secondary mt-1">
                    <Calendar size={12} /> {appHelper.formatDateTime(new Date(t.event_date.seconds * 1000))}
                  </div>
                )}
                {t.venue_name && (
                  <div className="flex items-center gap-1 text-xs text-text-secondary mt-0.5">
                    <MapPin size={12} /> {t.venue_name}
                  </div>
                )}
              </div>
              <div className="text-[#5669FF]"><QrCode size={24} /></div>
            </div>
          ))}
        </div>
      )}

      {/* QR Modal */}
      <Modal isOpen={!!selectedTicket} onClose={() => setSelectedTicket(null)} title="Ticket QR Code" size="sm">
        {selectedTicket && (
          <div className="text-center">
            <div className="w-48 h-48 mx-auto mb-4 bg-surface-secondary rounded-xl flex items-center justify-center">
              <QrCode size={120} className="text-text-primary" />
            </div>
            <p className="text-xs text-text-secondary mb-1">Ticket ID</p>
            <p className="text-sm font-mono font-medium break-all">{selectedTicket.id}</p>
            <h3 className="font-semibold mt-4">{selectedTicket.event_name}</h3>
            <p className="text-sm text-text-secondary mt-1">
              {selectedTicket.quantity || 1} ticket(s) &middot; ${selectedTicket.price || 0}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
