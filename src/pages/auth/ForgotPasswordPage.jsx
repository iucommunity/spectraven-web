import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, Lock, ShieldCheck } from 'lucide-react'
import { authService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import toast from 'react-hot-toast'

const inputCls = "w-full pl-11 pr-4 py-3 rounded-xl border border-border bg-surface/60 backdrop-blur-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50 transition-colors"

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const refs = useRef([])

  const stepLabels = ['Enter Email', 'Verify Code', 'New Password']

  const sendCode = async (e) => {
    e.preventDefault()
    if (!appHelper.isValidEmail(email)) return toast.error('Enter a valid email')
    setLoading(true)
    try {
      await authService.sendVerificationEmail(email)
      toast.success('Code sent!')
      setStep(1)
    } catch (err) {
      toast.error(err.message || 'Failed to send code')
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = async () => {
    const v = code.join('')
    if (v.length < 6) return toast.error('Enter full 6-digit code')
    setLoading(true)
    try {
      const r = await authService.verifyCode(v, email)
      if (r) setStep(2)
      else toast.error('Invalid code')
    } catch (err) {
      toast.error(err.message || 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  const updatePw = async (e) => {
    e.preventDefault()
    if (!appHelper.checkPassword(pw)) return toast.error('Password: 8+ chars, upper, lower, number')
    if (pw !== confirm) return toast.error("Passwords don't match")
    setLoading(true)
    try {
      await authService.updatePassword(pw, email, code.join(''))
      toast.success('Password updated!')
      window.location.href = '/auth/login'
    } catch (err) {
      toast.error(err.message || 'Failed to update password')
    } finally {
      setLoading(false)
    }
  }

  const onCodeChange = (i, v) => {
    if (v.length > 1) v = v[v.length - 1]
    if (v && !/^\d$/.test(v)) return
    const c = [...code]
    c[i] = v
    setCode(c)
    if (v && i < 5) refs.current[i + 1]?.focus()
  }

  const onCodeKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !code[i] && i > 0) refs.current[i - 1]?.focus()
  }

  const onCodePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    const c = [...code]
    for (let i = 0; i < pasted.length; i++) c[i] = pasted[i]
    setCode(c)
    refs.current[Math.min(pasted.length, 5)]?.focus()
  }

  const handleResend = async () => {
    try {
      await authService.sendVerificationEmail(email)
      toast.success('Code resent!')
    } catch {
      toast.error('Failed to resend')
    }
  }

  const btnCls = "w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-[#5669FF]/20 transition-all"

  return (
    <>
      <Link
        to="/auth/login"
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary mb-6 transition-colors"
      >
        <ArrowLeft size={16} /> Back to sign in
      </Link>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {stepLabels.map((label, i) => (
          <div key={i} className="flex-1">
            <div className={`h-1 rounded-full transition-colors ${i <= step ? 'bg-gradient-to-r from-[#5669FF] to-[#9F03FF]' : 'bg-border'}`} />
            <p className={`text-[11px] mt-1.5 ${i <= step ? 'text-[#5669FF] font-medium' : 'text-text-muted'}`}>{label}</p>
          </div>
        ))}
      </div>

      {/* Step 0: Enter Email */}
      {step === 0 && (
        <>
          <h2 className="text-2xl font-bold text-text-primary mb-1">Reset password</h2>
          <p className="text-text-secondary mb-8">Enter your email for a verification code</p>
          <form onSubmit={sendCode} className="space-y-4">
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
            <button type="submit" disabled={loading} className={btnCls}>
              {loading ? 'Sending...' : 'Continue'}
            </button>
          </form>
        </>
      )}

      {/* Step 1: Verify Code */}
      {step === 1 && (
        <div className="text-center">
          <h2 className="text-2xl font-bold text-text-primary mb-2">Enter code</h2>
          <p className="text-text-secondary mb-8">
            Sent to <span className="font-semibold text-text-primary">{email}</span>
          </p>
          <div className="flex justify-center gap-2.5 mb-8" onPaste={onCodePaste}>
            {code.map((d, i) => (
              <input
                key={i}
                ref={el => refs.current[i] = el}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={e => onCodeChange(i, e.target.value)}
                onKeyDown={e => onCodeKeyDown(i, e)}
                className="w-12 h-14 text-center text-xl font-bold rounded-xl border border-border bg-surface/60 text-text-primary focus:outline-none focus:ring-2 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50 transition-colors"
              />
            ))}
          </div>
          <button onClick={verifyCode} disabled={loading} className={`${btnCls} mb-4`}>
            {loading ? 'Verifying...' : 'Verify'}
          </button>
          <p className="text-sm text-text-secondary">
            Didn't receive?{' '}
            <button onClick={handleResend} className="text-[#5669FF] font-semibold cursor-pointer hover:text-[#7B8AFF] transition-colors">
              Resend Code
            </button>
          </p>
        </div>
      )}

      {/* Step 2: New Password */}
      {step === 2 && (
        <>
          <h2 className="text-2xl font-bold text-text-primary mb-1">New password</h2>
          <p className="text-text-secondary mb-8">Create a strong password</p>
          <form onSubmit={updatePw} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="password"
                  placeholder="Min 8 chars, uppercase, lowercase, number"
                  value={pw}
                  onChange={e => setPw(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Confirm Password</label>
              <div className="relative">
                <ShieldCheck size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="password"
                  placeholder="Re-enter your password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className={btnCls}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </>
      )}
    </>
  )
}