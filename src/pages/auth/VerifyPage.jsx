import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { authService } from '../../lib/services'
import toast from 'react-hot-toast'

export default function VerifyPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = location.state?.email || ''
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const inputRefs = useRef([])

  useEffect(() => {
    if (email) {
      authService.sendVerificationEmail(email).catch(() => {})
    }
    inputRefs.current[0]?.focus()
  }, [email])

  const handleChange = (index, value) => {
    if (value.length > 1) value = value[0]
    const newCode = [...code]
    newCode[index] = value
    setCode(newCode)
    if (value && index < 5) inputRefs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handleVerify = async () => {
    const vcode = code.join('')
    if (vcode.length < 6) return toast.error('Please enter the full 6-digit code')

    setLoading(true)
    try {
      const result = await authService.verifyCode(vcode, email)
      if (result) {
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
    } catch (err) {
      toast.error('Failed to resend code')
    }
  }

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-2">Verify your email</h2>
      <p className="text-text-secondary mb-8">
        We've sent a 6-digit code to <strong>{email}</strong>
      </p>

      <div className="flex justify-center gap-3 mb-6">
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
            className="w-12 h-14 text-center text-xl font-bold rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"
          />
        ))}
      </div>

      <button onClick={handleVerify} disabled={loading}
        className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer mb-4">
        {loading ? 'Verifying...' : 'Verify'}
      </button>

      <p className="text-sm text-text-secondary">
        Didn't receive the code?{' '}
        <button onClick={handleResend} className="text-[#5669FF] font-medium cursor-pointer">Resend</button>
      </p>
    </div>
  )
}
