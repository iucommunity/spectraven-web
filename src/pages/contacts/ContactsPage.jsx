import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { userService, eventService } from '../../lib/services'
import { db } from '../../lib/firebase'
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore'
import Avatar from '../../components/ui/Avatar'
import { Check, X, UserPlus, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ContactsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const selectMode = searchParams.get('select') === 'true'
  const eventId = searchParams.get('eventId')
  const { user } = useAuth()
  const [tab, setTab] = useState('contacts')
  const [contacts, setContacts] = useState([])
  const [received, setReceived] = useState([])
  const [sent, setSent] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedContacts, setSelectedContacts] = useState([])

  useEffect(() => {
    if (!user) return
    setLoading(true)

    if (tab === 'contacts') {
      const ref = collection(db, 'users', user.uid, 'contacts')
      const unsub = onSnapshot(ref, (snap) => {
        setContacts(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      })
      return unsub
    } else if (tab === 'received') {
      const ref = collection(db, 'contact_requests')
      const q = query(ref, where('to_id', '==', user.uid))
      const unsub = onSnapshot(q, (snap) => {
        setReceived(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      })
      return unsub
    } else {
      const ref = collection(db, 'contact_requests')
      const q = query(ref, where('from_id', '==', user.uid))
      const unsub = onSnapshot(q, (snap) => {
        setSent(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      })
      return unsub
    }
  }, [user, tab])

  const handleRequest = async (req, accept) => {
    try {
      await userService.processContactRequest(req.id, accept)
      toast.success(accept ? 'Contact added!' : 'Request declined')
    } catch (err) { toast.error(err.message || 'Failed') }
  }

  const toggleSelect = (contact) => {
    setSelectedContacts(prev =>
      prev.find(c => c.id === contact.id) ? prev.filter(c => c.id !== contact.id) : [...prev, contact]
    )
  }

  const handleInvite = async () => {
    if (!eventId || selectedContacts.length === 0) return
    try {
      await eventService.addGuest(eventId, selectedContacts)
      toast.success('Invitations sent!')
      navigate(`/events/${eventId}`)
    } catch (err) { toast.error(err.message || 'Failed') }
  }

  const items = tab === 'contacts' ? contacts : tab === 'received' ? received : sent

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{selectMode ? 'Select Contacts to Invite' : 'Contacts'}</h1>
        {!selectMode && (
          <button onClick={() => navigate('/search')}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#5669FF] text-white rounded-lg font-medium hover:bg-primary-hover cursor-pointer">
            <UserPlus size={18} /> Find People
          </button>
        )}
      </div>

      {!selectMode && (
        <div className="flex gap-1 bg-surface-tertiary rounded-lg p-1 mb-6 w-fit">
          {['contacts', 'received', 'sent'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer capitalize ${
                tab === t ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
              }`}>{t}</button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No {tab}</div>
      ) : (
        <div className="space-y-2">
          {items.map(item => {
            const name = `${item.first_name || ''} ${item.last_name || ''}`.trim() || item.from_name || 'Unknown'
            const avatar = item.avatar_url || item.from_avatar
            const isSelected = selectedContacts.find(c => c.id === item.id)

            return (
              <div key={item.id}
                onClick={() => selectMode && tab === 'contacts' ? toggleSelect(item) : null}
                className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                  isSelected ? 'border-[#5669FF] bg-primary-light' : 'border-border bg-surface'
                } ${selectMode ? 'cursor-pointer' : ''}`}>
                <Avatar name={name} src={avatar} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{name}</p>
                  {item.phone_number && <p className="text-xs text-text-secondary">{item.phone_number}</p>}
                </div>
                {tab === 'received' && !selectMode && (
                  <div className="flex gap-2">
                    <button onClick={() => handleRequest(item, true)}
                      className="w-8 h-8 bg-green-100 text-green-600 rounded-lg flex items-center justify-center hover:bg-green-200 cursor-pointer">
                      <Check size={16} />
                    </button>
                    <button onClick={() => handleRequest(item, false)}
                      className="w-8 h-8 bg-red-100 text-red-600 rounded-lg flex items-center justify-center hover:bg-red-200 cursor-pointer">
                      <X size={16} />
                    </button>
                  </div>
                )}
                {selectMode && isSelected && (
                  <div className="w-6 h-6 bg-[#5669FF] rounded-full flex items-center justify-center">
                    <Check size={14} className="text-white" />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {selectMode && selectedContacts.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2">
          <button onClick={handleInvite}
            className="px-8 py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-full font-medium shadow-lg hover:opacity-90 cursor-pointer">
            Invite {selectedContacts.length} Contact{selectedContacts.length > 1 ? 's' : ''}
          </button>
        </div>
      )}
    </div>
  )
}
