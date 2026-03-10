import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { invitationService, eventService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import { Calendar, MapPin, Check, X, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function InvitationsPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('received')
  const [received, setReceived] = useState([])
  const [accepted, setAccepted] = useState([])
  const [loading, setLoading] = useState(true)
  const [eventDetails, setEventDetails] = useState({})

  useEffect(() => {
    setLoading(true)
    const load = async () => {
      try {
        if (tab === 'received') {
          const inv = await invitationService.getReceivedInvitations()
          setReceived(inv)
          // Load event details
          const details = {}
          await Promise.all(inv.map(async (i) => {
            try {
              const e = await eventService.getEvent(i.eventId)
              if (e) details[i.eventId] = e
            } catch {}
          }))
          setEventDetails(d => ({ ...d, ...details }))
        } else {
          const inv = await invitationService.getAcceptedInvitations()
          setAccepted(inv)
          const details = {}
          await Promise.all(inv.map(async (i) => {
            try {
              const e = await eventService.getEvent(i.eventId)
              if (e) details[i.eventId] = e
            } catch {}
          }))
          setEventDetails(d => ({ ...d, ...details }))
        }
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [tab])

  const handleRespond = async (inv, accept) => {
    try {
      await invitationService.updateInvitationStatus(inv.eventId, accept)
      toast.success(accept ? 'Invitation accepted!' : 'Invitation declined')
      setReceived(prev => prev.filter(i => i.id !== inv.id))
    } catch (err) { toast.error(err.message || 'Failed') }
  }

  const items = tab === 'received' ? received : accepted

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Invitations</h1>

      <div className="flex gap-1 bg-surface-tertiary rounded-lg p-1 mb-6 w-fit">
        {['received', 'accepted'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer capitalize ${
              tab === t ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
            }`}>{t}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No {tab} invitations</div>
      ) : (
        <div className="space-y-3">
          {items.map(inv => {
            const event = eventDetails[inv.eventId]
            return (
              <div key={inv.id} className="bg-surface/80 backdrop-blur-md rounded-xl border border-border p-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg bg-surface-tertiary overflow-hidden shrink-0">
                  {event?.imageUrls?.[0] ? (
                    <img src={event.imageUrls[0]} alt="" className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{event?.name || 'Event'}</h3>
                  {event?.start && (
                    <div className="flex items-center gap-1 text-xs text-text-secondary mt-1">
                      <Calendar size={12} /> {appHelper.formatDateTime(event.start)}
                    </div>
                  )}
                  {event?.venueTitle && (
                    <div className="flex items-center gap-1 text-xs text-text-secondary mt-0.5">
                      <MapPin size={12} /> {event.venueTitle}
                    </div>
                  )}
                </div>
                {tab === 'received' && (
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleRespond(inv, true)}
                      className="w-9 h-9 bg-green-100 text-green-600 rounded-lg flex items-center justify-center hover:bg-green-200 cursor-pointer">
                      <Check size={18} />
                    </button>
                    <button onClick={() => handleRespond(inv, false)}
                      className="w-9 h-9 bg-red-100 text-red-600 rounded-lg flex items-center justify-center hover:bg-red-200 cursor-pointer">
                      <X size={18} />
                    </button>
                  </div>
                )}
                {tab === 'accepted' && (
                  <button onClick={() => navigate(`/events/browse/${inv.eventId}`)}
                    className="text-sm text-[#5669FF] font-medium hover:underline cursor-pointer shrink-0">View</button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
