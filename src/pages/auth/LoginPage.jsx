import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles, Eye, EyeOff } from 'lucide-react'
import { authService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import toast from 'react-hot-toast'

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
      if (!user.emailVerified) { navigate('/auth/verify', { state: { email } }); return }
      const d = authService.meDetail
      navigate(d?.profileCompleted ? '/events' : '/profile-complete')
    } catch (err) {
      const c = err.code || ''
      if (c.includes('user-not-found')) toast.error('No account with this email')
      else if (c.includes('wrong-password') || c.includes('invalid-credential')) toast.error('Incorrect password')
      else toast.error(err.message || 'Sign in failed')
    } finally { setLoading(false) }
  }

  const handleSSO = async (fn) => {
    setLoading(true)
    try { await fn(); const d = authService.meDetail; navigate(d?.profileCompleted ? '/events' : '/profile-complete') }
    catch (err) { if (!err.code?.includes('popup-closed')) toast.error(err.message || 'Sign in failed') }
    finally { setLoading(false) }
  }

  return (
    <>
      <div className="lg:hidden flex items-center gap-2.5 mb-8">
        <div className="w-9 h-9 bg-gradient-to-br from-[#5669FF] to-[#9F03FF] rounded-lg flex items-center justify-center"><Sparkles size={20} className="text-white" /></div>
        <span className="text-xl font-bold">SpectraVen</span>
      </div>
      <h2 className="text-2xl font-bold mb-1">Welcome back</h2>
      <p className="text-text-secondary mb-8">Sign in to your account</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
          <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]" /></div>
        <div><label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label>
          <div className="relative"><input type={showPw ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF] pr-10" />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted cursor-pointer">{showPw ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></div>
        <div className="flex justify-between text-sm">
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="rounded" /><span className="text-text-secondary">Remember me</span></label>
          <Link to="/auth/forgot-password" className="text-[#5669FF] font-medium">Forgot password?</Link>
        </div>
        <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">{loading ? 'Signing in...' : 'Sign In'}</button>
      </form>
      <div className="mt-6">
        <div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border"/></div><div className="relative flex justify-center text-xs uppercase"><span className="bg-[#FBFBFB] px-3 text-text-muted">Or continue with</span></div></div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[['Google', () => authService.signInWithGoogle()], ['Apple', () => authService.signInWithApple()], ['Facebook', () => authService.signInWithFacebook()]].map(([n, fn]) => (
            <button key={n} onClick={() => handleSSO(fn)} disabled={loading} className="px-4 py-2.5 border border-border rounded-lg text-sm font-medium text-text-secondary hover:bg-surface-tertiary cursor-pointer disabled:opacity-50">{n}</button>
          ))}
        </div>
      </div>
      <p className="mt-8 text-center text-sm text-text-secondary">Don't have an account? <Link to="/auth/register" className="text-[#5669FF] font-medium">Sign up</Link></p>
    </>
  )
}
