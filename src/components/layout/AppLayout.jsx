import { useState } from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import AnimatedBackground from '../ui/AnimatedBackground'

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-secondary">
        <div className="animate-spin w-8 h-8 border-3 border-[#5669FF] border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/auth/login" replace />
  }

  return (
    <div className="min-h-screen bg-surface-secondary">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - always visible on lg+, toggled on mobile */}
      <aside
        className={`fixed inset-y-0 left-0 w-[260px] z-40 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <Sidebar />
      </aside>

      {/* Main content */}
      <div className="lg:ml-[260px] relative min-h-screen">
        {/* Animated background with circles and triangles */}
        <div className="fixed inset-0 lg:left-[260px] overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
          <AnimatedBackground />
        </div>

        <TopBar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        <main className="p-6 relative" style={{ zIndex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
