import { NavLink, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  Calendar, Ticket, Mail, Store, Video,
  MessageCircle, Bell, Wallet, LogOut, Sparkles,
  BookmarkCheck,
} from 'lucide-react'
import { authService } from '../../lib/services'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../../lib/firebase'

const navItems = [
  { to: '/events', icon: Calendar, label: 'Events' },
  { to: '/tickets', icon: Ticket, label: 'Tickets' },
  { to: '/invitations', icon: Mail, label: 'Invitations' },
  { to: '/marketplace', icon: Store, label: 'Marketplace' },
  { to: '/booking', icon: BookmarkCheck, label: 'Booking' },
  { to: '/videos', icon: Video, label: 'Video Feed' },
  { to: '/chat', icon: MessageCircle, label: 'Inbox', badge: 'chat' },
  { to: '/billing', icon: Wallet, label: 'Billing' },
  { to: '/notifications', icon: Bell, label: 'Notifications', badge: 'notif' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const [unreadChat, setUnreadChat] = useState(0)
  const [unreadNotif, setUnreadNotif] = useState(0)

  useEffect(() => {
    try {
      const uid = authService.me?.uid
      if (!uid) return
      const unsub = onSnapshot(
        doc(db, 'realtime_data', uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data()
            setUnreadChat(data.unread_count || 0)
            setUnreadNotif(data.notification_count || 0)
          }
        },
        (err) => {
          console.warn('Sidebar realtime listener error:', err)
        }
      )
      return unsub
    } catch (e) {
      console.warn('Sidebar useEffect error:', e)
    }
  }, [])

  const handleLogout = async () => {
    await authService.signOut()
    navigate('/auth/login')
  }

  const getBadge = (type) => {
    if (type === 'chat' && unreadChat > 0) return unreadChat
    if (type === 'notif' && unreadNotif > 0) return unreadNotif
    return 0
  }

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[260px] bg-white border-r border-border flex flex-col z-40">
      {/* Logo */}
      <div className="px-6 pt-6 pb-5">
        <NavLink to="/events" className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-gradient-to-br from-[#5669FF] to-[#9F03FF] rounded-xl flex items-center justify-center">
            <Sparkles size={18} className="text-white" />
          </div>
          <span className="text-lg font-bold bg-gradient-to-r from-[#5669FF] to-[#9F03FF] bg-clip-text text-transparent">SpectraVen</span>
        </NavLink>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 overflow-y-auto">
        <div className="space-y-0.5">
          {navItems.map(item => {
            const badge = getBadge(item.badge)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                      : 'text-text-secondary hover:bg-sidebar-hover hover:text-text-primary'
                  }`
                }
              >
                <item.icon size={18} />
                <span className="flex-1">{item.label}</span>
                {badge > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 bg-[#E91E8C] text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* Bottom */}
      <div className="px-3 pb-4 pt-3 border-t border-border">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-text-secondary hover:bg-red-50 hover:text-danger transition-all w-full cursor-pointer"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
