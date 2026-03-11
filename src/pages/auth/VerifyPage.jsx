import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { authService } from '../../lib/services'
import toast from 'react-hot-toast'

export default function VerifyPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = location.state?.email || ''
  const [code, setCode] = useState(['', '', '', ''])
  const [loading, setLoading] = useState(false)
  const inputRefs = useRef([])
  const hasSentRef = useRef(false)

  useEffect(() => {
    if (email && !hasSentRef.current) {
      hasSentRef.current = true
      authService.sendVerificationEmail(email).catch(() => {})
    }
    inputRefs.current[0]?.focus()
  }, [email])

  const handleChange = (index, value) => {
    if (value.length > 1) value = value[value.length - 1]
    if (value && !/^\d$/.test(value)) return
    const newCode = [...code]
    newCode[index] = value
    setCode(newCode)
    if (value && index < 3) inputRefs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
    if (!pasted) return
    const newCode = [...code]
    for (let i = 0; i < pasted.length; i++) newCode[i] = pasted[i]
    setCode(newCode)
    const focusIdx = Math.min(pasted.length, 3)
    inputRefs.current[focusIdx]?.focus()
  }

  const handleVerify = async () => {
    const vcode = code.join('')
    if (vcode.length < 4) return toast.error('Please enter the full 4-digit code')
    setLoading(true)
    try {
      const result = await authService.verifyCode(vcode, email)
      if (result) {
        // Reload user and force-refresh ID token so emailVerified claim is updated
        // Matches Flutter: AuthService.me?.reload() + getIdToken(true)
        const currentUser = authService.me
        if (currentUser) {
          await currentUser.reload()
          await currentUser.getIdToken(true)
        }
        toast.success('Email verified!')
        navigate('/profile-complete')
      } else {
        toast.error('Invalid verification code')
      }
    } catch (err) {
      toast.error(err.message || 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    try {
      await authService.sendVerificationEmail(email)
      toast.success('Verification code resent!')
    } catch {
      toast.error('Failed to resend code')
    }
  }

  return (
    <div className="text-center">
      {/* Mail icon */}
      <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-[#5669FF] to-[#9F03FF] flex items-center justify-center mb-6 shadow-lg shadow-[#5669FF]/20">
        <Mail size={28} className="text-white" />
      </div>

      <h2 className="text-2xl font-bold text-text-primary mb-2">Check Your Email</h2>
      <p className="text-text-secondary mb-8">
        We've sent a verification code to<br />
        <span className="font-semibold text-text-primary">{email}</span>
      </p>

      {/* Code inputs */}
      <div className="flex justify-center gap-2.5 mb-8" onPaste={handlePaste}>
        {code.map((digit, i) => (
          <input
            key={i}
            ref={el => inputRefs.current[i] = el}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            className="w-12 h-14 text-center text-xl font-bold rounded-xl border border-border bg-surface/60 text-text-primary focus:outline-none focus:ring-2 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50 transition-colors"
          />
        ))}
      </div>

      <button
        onClick={handleVerify}
        disabled={loading}
        className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-[#5669FF]/20 transition-all mb-4"
      >
        {loading ? 'Verifying...' : 'Verify'}
      </button>

      <p className="text-sm text-text-secondary">
        Didn't receive the code?{' '}
        <button onClick={handleResend} className="text-[#5669FF] font-semibold hover:text-[#7B8AFF] cursor-pointer transition-colors">
          Resend
        </button>
      </p>
    </div>
  )
}