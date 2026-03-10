import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { db } from '../../lib/firebase'
import { collection, query, orderBy, onSnapshot, writeBatch, doc, updateDoc, increment } from 'firebase/firestore'
import { appHelper } from '../../lib/helpers/appHelper'
import { Bell, Loader2 } from 'lucide-react'

export default function NotificationsPage() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    const ref = collection(db, 'users', user.uid, 'notifications')
    const q = query(ref, orderBy('created_at', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return () => {
      unsub()
      // Mark all as read on leave
      markAllRead()
    }
  }, [user])

  const markAllRead = async () => {
    if (!user) return
    try {
      const unread = notifications.filter(n => !n.read)
      if (unread.length === 0) return
      const batch = writeBatch(db)
      unread.forEach(n => {
        batch.update(doc(db, 'users', user.uid, 'notifications', n.id), { read: true })
      })
      batch.commit()
      // Decrement global count
      const rtRef = doc(db, 'realtime_data', user.uid)
      updateDoc(rtRef, { notification_count: increment(-unread.length) }).catch(() => {})
    } catch {}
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
          {notifications.map(n => (
            <div key={n.id} className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${
              n.read ? 'bg-surface border-border' : 'bg-primary-light border-[#5669FF]/20'
            }`}>
              {!n.read && <div className="w-2 h-2 rounded-full bg-[#5669FF] mt-2 shrink-0" />}
              <div className="flex-1">
                <p className="text-sm">{n.message || n.body || n.title}</p>
                <p className="text-xs text-text-secondary mt-1">
                  {n.created_at ? appHelper.formatRelativeTime(
                    n.created_at.toDate ? n.created_at.toDate() : new Date(n.created_at.seconds * 1000)
                  ) : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
