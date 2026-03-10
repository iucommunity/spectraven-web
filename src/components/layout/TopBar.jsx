import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Bell, Menu, Settings } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import Avatar from '../ui/Avatar'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../../lib/firebase'

const breadcrumbMap = {
  '/events': ['Dashboard', 'Events'],
  '/events/create': ['Dashboard', 'Events', 'Create'],
  '/explore': ['Dashboard', 'Discover Events'],
  '/marketplace': ['Dashboard', 'Marketplace'],
  '/chat': ['Dashboard', 'Inbox'],
  '/videos': ['Dashboard', 'Video Feed'],
  '/invitations': ['Dashboard', 'Invitations'],
  '/tickets': ['Dashboard', 'My Tickets'],
  '/billing': ['Dashboard', 'Billing'],
  '/transactions': ['Dashboard', 'Transactions'],
  '/notifications': ['Dashboard', 'Notifications'],
  '/contacts': ['Dashboard', 'Contacts'],
  '/search': ['Dashboard', 'Find People'],
  '/profile': ['Dashboard', 'My Profile'],
  '/profile/edit': ['Dashboard', 'My Profile', 'Edit'],
}

function getBreadcrumb(pathname) {
  const exact = breadcrumbMap[pathname]
  if (exact) return exact
  if (pathname.startsWith('/events/browse/')) return ['Dashboard', 'Events', 'Event Details']
  if (pathname.startsWith('/events/')) return ['Dashboard', 'Events', 'Event Details']
  if (pathname.startsWith('/marketplace/venues/')) return ['Dashboard', 'Marketplace', 'Venue Details']
  if (pathname.startsWith('/marketplace/caterings/')) return ['Dashboard', 'Marketplace', 'Catering Details']
  if (pathname.startsWith('/marketplace/decorations/')) return ['Dashboard', 'Marketplace', 'Decoration Details']
  if (pathname.startsWith('/marketplace/')) return ['Dashboard', 'Marketplace']
  if (pathname.startsWith('/chat/')) return ['Dashboard', 'Inbox', 'Chat']
  if (pathname.startsWith('/users/')) return ['Dashboard', 'User Profile']
  return ['Dashboard']
}

export default function TopBar({ onMenuToggle }) {
  const { userDetail } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [unreadNotif, setUnreadNotif] = useState(0)

  const crumbs = getBreadcrumb(location.pathname)
  const pageTitle = crumbs[crumbs.length - 1]

  useEffect(() => {
    const uid = userDetail?.id
    if (!uid) return
    const unsub = onSnapshot(doc(db, 'realtime_data', uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data()
        setUnreadNotif(data.notification_count || 0)
      }
    })
    return unsub
  }, [userDetail?.id])

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-border">
      <div className="flex items-center justify-between h-[72px] px-6">
        {/* Left: breadcrumb + title */}
        <div className="flex items-center gap-4">
          <button onClick={onMenuToggle} className="lg:hidden p-2 rounded-xl hover:bg-surface-tertiary cursor-pointer">
            <Menu size={20} />
          </button>
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-text-muted mb-0.5">
              {crumbs.slice(0, -1).map((c, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <span className="hover:text-primary cursor-pointer">{c}</span>
                  <span className="text-border-dark">&rsaquo;</span>
                </span>
              ))}
              <span className="text-text-secondary font-medium">{pageTitle}</span>
            </div>
            <h1 className="text-[17px] font-bold text-text-primary">{pageTitle}</h1>
          </div>
        </div>

        {/* Right: actions */}
        <div className="flex items-center gap-2.5">
          <button onClick={() => navigate('/notifications')}
            className="relative w-10 h-10 rounded-xl bg-surface-tertiary hover:bg-border transition-colors flex items-center justify-center cursor-pointer">
            <Bell size={18} className="text-text-secondary" />
            {unreadNotif > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#E91E8C] text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                {unreadNotif > 9 ? '9+' : unreadNotif}
              </span>
            )}
          </button>
          <button onClick={() => navigate('/profile/edit')}
            className="w-10 h-10 rounded-xl bg-surface-tertiary hover:bg-border transition-colors flex items-center justify-center cursor-pointer">
            <Settings size={18} className="text-text-secondary" />
          </button>
          <div className="w-px h-8 bg-border mx-1" />
          <button onClick={() => navigate('/profile')}
            className="flex items-center gap-3 pl-2 pr-1 py-1 rounded-xl hover:bg-surface-tertiary transition-colors cursor-pointer">
            <div className="text-right hidden sm:block">
              <p className="text-[13px] font-semibold text-text-primary leading-tight">{userDetail?.fullName || 'User'}</p>
              <p className="text-[11px] text-text-muted">Admin</p>
            </div>
            <Avatar name={userDetail?.fullName} src={userDetail?.avatarUrl} size="md" />
          </button>
        </div>
      </div>
    </header>
  )
}
