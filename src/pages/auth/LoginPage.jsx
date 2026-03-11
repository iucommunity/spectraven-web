import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles, Eye, EyeOff, Mail, Lock } from 'lucide-react'
import { authService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import toast from 'react-hot-toast'

const inputCls = "w-full pl-11 pr-4 py-3 rounded-xl border border-border bg-surface/60 backdrop-blur-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50 transition-colors"

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!appHelper.isValidEmail(email)) return toast.error('Enter a valid email')
    if (!password) return toast.error('Enter your password')
    setLoading(true)
    try {
      const user = await authService.signInWithEmailPassword(email, password)
      if (!user.emailVerified) {
        navigate('/auth/verify', { state: { email } })
        return
      }
      const d = authService.meDetail
      navigate(d?.profileCompleted ? '/events' : '/profile-complete')
    } catch (err) {
      const c = err.code || ''
      if (c.includes('user-not-found')) toast.error('No account with this email')
      else if (c.includes('wrong-password') || c.includes('invalid-credential')) toast.error('Incorrect password')
      else toast.error(err.message || 'Sign in failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSSO = async (fn) => {
    setLoading(true)
    try {
      await fn()
      const d = authService.meDetail
      navigate(d?.profileCompleted ? '/events' : '/profile-complete')
    } catch (err) {
      if (!err.code?.includes('popup-closed')) toast.error(err.message || 'Sign in failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Mobile logo */}
      <div className="lg:hidden flex items-center gap-2.5 mb-6">
        <div className="w-9 h-9 bg-gradient-to-br from-[#5669FF] to-[#9F03FF] rounded-lg flex items-center justify-center">
          <Sparkles size={20} className="text-white" />
        </div>
        <span className="text-xl font-bold text-text-primary">SpectraVen</span>
      </div>

      <h2 className="text-2xl font-bold text-text-primary mb-1">Welcome back</h2>
      <p className="text-text-secondary mb-8">Sign in to your account</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
          <div className="relative">
            <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label>
          <div className="relative">
            <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type={showPw ? 'text' : 'password'}
              placeholder="Enter password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className={`${inputCls} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary cursor-pointer transition-colors"
            >
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Remember + Forgot */}
        <div className="flex justify-between items-center text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="rounded border-border bg-surface/60 accent-[#5669FF]" />
            <span className="text-text-secondary">Remember me</span>
          </label>
          <Link to="/auth/forgot-password" className="text-[#5669FF] font-medium hover:text-[#7B8AFF] transition-colors">
            Forgot password?
          </Link>
        </div>

        {/* Sign In button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-[#5669FF]/20 transition-all"
        >
          {loading ? 'Signing in...' : 'SIGN IN'}
        </button>
      </form>

      {/* Divider */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-surface/80 backdrop-blur-sm px-3 text-text-muted">Or continue with</span>
        </div>
      </div>

      {/* SSO buttons */}
      <div className="grid grid-cols-3 gap-3">
        {[
          ['Google', () => authService.signInWithGoogle()],
          ['Apple', () => authService.signInWithApple()],
          ['Facebook', () => authService.signInWithFacebook()],
        ].map(([name, fn]) => (
          <button
            key={name}
            onClick={() => handleSSO(fn)}
            disabled={loading}
            className="px-4 py-2.5 border border-border rounded-xl text-sm font-medium text-text-secondary bg-surface/40 hover:bg-surface-tertiary hover:border-border-dark cursor-pointer disabled:opacity-50 transition-colors"
          >
            {name}
          </button>
        ))}
      </div>

      <p className="mt-8 text-center text-sm text-text-secondary">
        Don't have an account?{' '}
        <Link to="/auth/register" className="text-[#5669FF] font-semibold hover:text-[#7B8AFF] transition-colors">
          Sign up
        </Link>
      </p>
    </>
  )
}