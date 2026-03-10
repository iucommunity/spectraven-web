import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Sparkles } from 'lucide-react'

export default function AuthLayout() {
  const { user, userDetail, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFBFB]">
        <div className="animate-spin w-8 h-8 border-3 border-[#5669FF] border-t-transparent rounded-full" />
      </div>
    )
  }

  // If authenticated and profile complete, redirect to events
  if (user && userDetail?.profileCompleted) {
    return <Navigate to="/events" replace />
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#5669FF] to-[#9F03FF] relative overflow-hidden">
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-surface/20 rounded-xl flex items-center justify-center">
              <Sparkles size={28} className="text-white" />
            </div>
            <span className="text-3xl font-bold">SpectraVen</span>
          </div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Plan events that<br />leave a lasting<br />impression
          </h1>
          <p className="text-lg text-white/80 max-w-md">
            From intimate gatherings to grand celebrations, manage every detail of your events with our comprehensive platform.
          </p>
          <div className="mt-12 grid grid-cols-3 gap-6">
            <div>
              <p className="text-3xl font-bold">10K+</p>
              <p className="text-sm text-white/70">Events Created</p>
            </div>
            <div>
              <p className="text-3xl font-bold">500+</p>
              <p className="text-sm text-white/70">Vendors</p>
            </div>
            <div>
              <p className="text-3xl font-bold">50K+</p>
              <p className="text-sm text-white/70">Happy Users</p>
            </div>
          </div>
        </div>
        <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full bg-surface/5" />
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-surface/5" />
        <div className="absolute top-1/2 -left-10 w-60 h-60 rounded-full bg-surface/5" />
      </div>

      {/* Right side - form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-[#FBFBFB]">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
