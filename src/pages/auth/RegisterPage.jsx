import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { authService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import toast from 'react-hot-toast'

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
      else toast.error(err.message || 'Registration failed')
    } finally { setLoading(false) }
  }

  return (
    <>
      <div className="lg:hidden flex items-center gap-2.5 mb-8"><div className="w-9 h-9 bg-gradient-to-br from-[#5669FF] to-[#9F03FF] rounded-lg flex items-center justify-center"><Sparkles size={20} className="text-white"/></div><span className="text-xl font-bold">SpectraVen</span></div>
      <h2 className="text-2xl font-bold mb-1">Create an account</h2>
      <p className="text-text-secondary mb-8">Start planning your next event</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label><input type="email" placeholder="you@example.com" value={form.email} onChange={e=>u('email',e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"/></div>
        <div><label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label><input type="password" placeholder="Min 8 chars, uppercase, lowercase, number" value={form.password} onChange={e=>u('password',e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"/></div>
        <div><label className="block text-sm font-medium text-text-secondary mb-1.5">Confirm Password</label><input type="password" placeholder="Confirm" value={form.confirm} onChange={e=>u('confirm',e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"/></div>
        <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">{loading ? 'Creating...' : 'Create Account'}</button>
      </form>
      <p className="mt-8 text-center text-sm text-text-secondary">Already have an account? <Link to="/auth/login" className="text-[#5669FF] font-medium">Sign in</Link></p>
    </>
  )
}
