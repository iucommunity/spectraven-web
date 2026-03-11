import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Sparkles, Loader2 } from 'lucide-react'
import AnimatedBackground from '../ui/AnimatedBackground'

export default function AuthLayout() {
  const { user, userDetail, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-secondary">
        <Loader2 className="animate-spin text-[#5669FF]" size={32} />
      </div>
    )
  }

  if (user && userDetail?.profileCompleted) {
    return <Navigate to="/events" replace />
  }

  return (
    <div className="min-h-screen flex relative">
      <AnimatedBackground />

      {/* Left side - branding (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20">
              <Sparkles size={28} className="text-white" />
            </div>
            <span className="text-3xl font-bold">SpectraVen</span>
          </div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Plan events that<br />leave a lasting<br />impression
          </h1>
          <p className="text-lg text-white/70 max-w-md">
            From intimate gatherings to grand celebrations, manage every detail of your events with our comprehensive platform.
          </p>
          <div className="mt-12 grid grid-cols-3 gap-6">
            <div>
              <p className="text-3xl font-bold">10K+</p>
              <p className="text-sm text-white/60">Events Created</p>
            </div>
            <div>
              <p className="text-3xl font-bold">500+</p>
              <p className="text-sm text-white/60">Vendors</p>
            </div>
            <div>
              <p className="text-3xl font-bold">50K+</p>
              <p className="text-sm text-white/60">Happy Users</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - form */}
      <div className="flex-1 flex items-center justify-center p-8 relative z-10">
        <div className="w-full max-w-md bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8">
          <Outlet />
        </div>
      </div>
    </div>
  )
}