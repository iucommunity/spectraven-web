import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { userService, chatService } from '../../lib/services'
import { db } from '../../lib/firebase'
import { collection, query, where, getCountFromServer, getDocs, orderBy, limit } from 'firebase/firestore'
import Avatar from '../../components/ui/Avatar'
import EventCard from '../../components/events/EventCard'
import { Mail, Phone, MapPin, MessageCircle, UserPlus, UserCheck, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function BrowseProfilePage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [events, setEvents] = useState([])
  const [stats, setStats] = useState({ eventCount: 0, avgRating: 0, followers: 0, following: 0 })
  const [isContact, setIsContact] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    if (!userId) return
    const load = async () => {
      try {
        const [u] = await Promise.all([userService.getUserById(userId)])
        setProfile(u)

        const eventsRef = collection(db, 'events')
        const pubQ = query(eventsRef, where('user_id', '==', userId), where('visibility', '==', 'public'), where('status', 'in', ['editable', 'finished']), orderBy('start', 'desc'), limit(5))
        const pubSnap = await getDocs(pubQ)
        setEvents(pubSnap.docs.map(d => ({ id: d.id, ...d.data(), start: d.data().start?.toDate?.() || new Date(d.data().start?.seconds * 1000) })))

        const countQ = query(eventsRef, where('user_id', '==', userId), where('visibility', '==', 'public'), where('status', 'in', ['editable', 'finished']))
        const countSnap = await getCountFromServer(countQ)
        setStats(s => ({ ...s, eventCount: countSnap.data().count }))

        // Check contact status
        if (user) {
          const contactsRef = collection(db, 'users', user.uid, 'contacts')
          const cSnap = await getDocs(query(contactsRef, where('id', '==', userId)))
          setIsContact(!cSnap.empty)

          const reqRef = collection(db, 'contact_requests')
          const reqSnap = await getDocs(query(reqRef, where('from_id', '==', user.uid), where('to_id', '==', userId)))
          setRequestSent(!reqSnap.empty)
        }
      } catch (err) {
        toast.error('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [userId, user])

  const handleMessage = async () => {
    setActionLoading(true)
    try {
      const room = await chatService.getOrCreateRoom(userId)
      if (room) navigate(`/chat/${room.id}`)
    } catch (err) {
      toast.error('Failed to start chat')
    } finally {
      setActionLoading(false)
    }
  }

  const handleContact = async () => {
    setActionLoading(true)
    try {
      await userService.sendContactRequest(userId)
      setRequestSent(true)
      toast.success('Contact request sent!')
    } catch (err) {
      toast.error(err.message || 'Failed')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
  if (!profile) return <div className="text-center py-20 text-text-secondary">User not found</div>

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8 mb-6">
        <div className="flex flex-col items-center mb-6">
          <Avatar src={profile.avatarUrl} name={profile.fullName} size="2xl" />
          <h2 className="text-xl font-bold mt-4">{profile.fullName}</h2>
        </div>

        <div className="flex justify-center gap-8 mb-6">
          <div className="text-center"><p className="font-bold">{stats.followers}</p><p className="text-xs text-text-secondary">Followers</p></div>
          <div className="w-px bg-border" />
          <div className="text-center"><p className="font-bold">{stats.following}</p><p className="text-xs text-text-secondary">Following</p></div>
          <div className="w-px bg-border" />
          <div className="text-center"><p className="font-bold">{stats.eventCount}</p><p className="text-xs text-text-secondary">Events</p></div>
        </div>

        <div className="flex gap-3 mb-8">
          {isContact ? (
            <button onClick={handleMessage} disabled={actionLoading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">
              <MessageCircle size={18} /> Message
            </button>
          ) : (
            <button onClick={handleContact} disabled={actionLoading || requestSent}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">
              {requestSent ? <><UserCheck size={18} /> Requested</> : <><UserPlus size={18} /> Add Contact</>}
            </button>
          )}
        </div>

        <div className="space-y-3">
          <InfoRow icon={<Mail size={18} />} value={profile.email} />
          <InfoRow icon={<Phone size={18} />} value={profile.phoneNumber} />
          <InfoRow icon={<MapPin size={18} />} value={profile.fullAddress || `${profile.city}, ${profile.state}`} />
        </div>
      </div>

      {events.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Recent Events</h3>
          <div className="grid grid-cols-2 gap-4">
            {events.map(e => <EventCard key={e.id} event={e} browsable />)}
          </div>
        </div>
      )}
    </div>
  )
}

function InfoRow({ icon, value }) {
  if (!value) return null
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-[#5669FF]">{icon}</span>
      <span className="text-text-secondary">{value}</span>
    </div>
  )
}
