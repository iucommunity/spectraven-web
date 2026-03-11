import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles, Mail, Lock, ShieldCheck } from 'lucide-react'
import { authService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import toast from 'react-hot-toast'

const inputCls = "w-full pl-11 pr-4 py-3 rounded-xl border border-border bg-surface/60 backdrop-blur-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50 transition-colors"

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', confirm: '' })
  const [loading, setLoading] = useState(false)
  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!appHelper.isValidEmail(form.email)) return toast.error('Enter a valid email')
    if (!appHelper.checkPassword(form.password)) return toast.error('Password: 8+ chars, uppercase, lowercase, number')
    if (form.password !== form.confirm) return toast.error('Passwords do not match')
    setLoading(true)
    try {
      await authService.signUp(form.email, form.password)
      toast.success('Account created!')
      navigate('/auth/verify', { state: { email: form.email } })
    } catch (err) {
      const c = err.code || ''
      if (c.includes('email-already-in-use')) toast.error('Email already in use')
      else if (c.includes('invalid-email')) toast.error('Invalid email')
      else if (c.includes('weak-password')) toast.error('Password is too weak')
      else toast.error(err.message || 'Registration failed')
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

      <h2 className="text-2xl font-bold text-text-primary mb-1">Create an account</h2>
      <p className="text-text-secondary mb-8">Start planning your next event</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
          <div className="relative">
            <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => u('email', e.target.value)}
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
              type="password"
              placeholder="Min 8 chars, uppercase, lowercase, number"
              value={form.password}
              onChange={e => u('password', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Confirm Password</label>
          <div className="relative">
            <ShieldCheck size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="password"
              placeholder="Re-enter your password"
              value={form.confirm}
              onChange={e => u('confirm', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {/* Create Account button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-[#5669FF]/20 transition-all"
        >
          {loading ? 'Creating...' : 'CREATE ACCOUNT'}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-text-secondary">
        Already have an account?{' '}
        <Link to="/auth/login" className="text-[#5669FF] font-semibold hover:text-[#7B8AFF] transition-colors">
          Sign in
        </Link>
      </p>
    </>
  )
}