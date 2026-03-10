import { useState, useEffect } from 'react'
import { eventService } from '../../lib/services'
import Modal from '../ui/Modal'
import { Loader2 } from 'lucide-react'

export default function EventSelectModal({ isOpen, onClose, onSelect, title = 'Select Event' }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isOpen) return
    const load = async () => {
      try {
        const result = await eventService.getMyEvents({ status: 'editable', pageSize: 50 })
        setEvents(result.events)
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }
    load()
  }, [isOpen])

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#5669FF]" size={24} /></div>
      ) : events.length === 0 ? (
        <p className="text-center text-text-secondary py-8">No editable events found</p>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {events.map(e => (
            <button key={e.id} onClick={() => { onSelect(e); onClose() }}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-surface-tertiary cursor-pointer text-left transition-colors">
              {e.imageUrls?.[0] ? (
                <img src={e.imageUrls[0]} alt="" className="w-12 h-12 rounded-lg object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-surface-tertiary" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{e.name}</p>
                <p className="text-xs text-text-secondary">{e.category}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}
