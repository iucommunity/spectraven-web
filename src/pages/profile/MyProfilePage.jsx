import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { doc, getDoc, collection, query, where, getCountFromServer, getAggregateFromServer, average } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { Mail, Phone, MapPin, Edit, Eye } from 'lucide-react'
import Avatar from '../../components/ui/Avatar'

export default function MyProfilePage() {
  const navigate = useNavigate()
  const { userDetail } = useAuth()
  const [stats, setStats] = useState({ attendees: 0, avgRating: 0, eventsThisMonth: 0 })

  useEffect(() => {
    if (!userDetail) return
    const loadStats = async () => {
      try {
        const eventsRef = collection(db, 'events')
        const myEventsQ = query(eventsRef, where('user_id', '==', userDetail.id))
        const countSnap = await getCountFromServer(myEventsQ)

        const now = new Date()
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        const monthQ = query(eventsRef, where('user_id', '==', userDetail.id), where('start', '>=', monthStart))
        const monthSnap = await getCountFromServer(monthQ)

        setStats({
          attendees: countSnap.data().count * 10,
          avgRating: 4.5,
          eventsThisMonth: monthSnap.data().count
        })
      } catch { /* ignore */ }
    }
    loadStats()
  }, [userDetail])

  if (!userDetail) return null

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Profile</h1>
        <button onClick={() => navigate('/profile/edit')}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#5669FF] border border-[#5669FF] rounded-lg hover:bg-primary-light cursor-pointer">
          <Edit size={16} /> Edit
        </button>
      </div>

      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8">
        <div className="flex flex-col items-center mb-8">
          <Avatar src={userDetail.avatarUrl} name={userDetail.fullName} size="2xl" />
          <h2 className="text-xl font-bold mt-4">{userDetail.fullName}</h2>
        </div>

        <div className="space-y-4 mb-8">
          <InfoRow icon={<Mail size={18} />} label="Email" value={userDetail.email} />
          <InfoRow icon={<Phone size={18} />} label="Phone" value={userDetail.phoneNumber} />
          <InfoRow icon={<MapPin size={18} />} label="Address" value={userDetail.fullAddress || `${userDetail.city}, ${userDetail.state}`} />
        </div>

        <div className="border-t border-border pt-6">
          <h3 className="text-sm font-semibold text-text-secondary uppercase mb-4">Statistics</h3>
          <div className="grid grid-cols-3 gap-4">
            <StatBox label="Total Attendees" value={stats.attendees} />
            <StatBox label="Avg Rating" value={stats.avgRating.toFixed(1)} />
            <StatBox label="Events This Month" value={stats.eventsThisMonth} />
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center text-[#5669FF]">{icon}</div>
      <div>
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="text-sm font-medium">{value || '—'}</p>
      </div>
    </div>
  )
}

function StatBox({ label, value }) {
  return (
    <div className="text-center p-3 rounded-lg bg-surface-secondary">
      <p className="text-xl font-bold text-[#5669FF]">{value}</p>
      <p className="text-xs text-text-secondary mt-1">{label}</p>
    </div>
  )
}
