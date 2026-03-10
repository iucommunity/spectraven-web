import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { authService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import toast from 'react-hot-toast'

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState(['','','','','',''])
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const refs = useRef([])

  const sendCode = async (e) => {
    e.preventDefault()
    if (!appHelper.isValidEmail(email)) return toast.error('Enter a valid email')
    setLoading(true)
    try { await authService.sendVerificationEmail(email); toast.success('Code sent!'); setStep(1) }
    catch (err) { toast.error(err.message || 'Failed') }
    finally { setLoading(false) }
  }

  const verifyCode = async () => {
    const v = code.join('')
    if (v.length < 6) return toast.error('Enter full code')
    setLoading(true)
    try { const r = await authService.verifyCode(v, email); r ? setStep(2) : toast.error('Invalid code') }
    catch (err) { toast.error(err.message || 'Failed') }
    finally { setLoading(false) }
  }

  const updatePw = async (e) => {
    e.preventDefault()
    if (!appHelper.checkPassword(pw)) return toast.error('Password: 8+ chars, upper, lower, number')
    if (pw !== confirm) return toast.error('Passwords don\'t match')
    setLoading(true)
    try { await authService.updatePassword(pw, email, code.join('')); toast.success('Password updated!'); window.location.href = '/auth/login' }
    catch (err) { toast.error(err.message || 'Failed') }
    finally { setLoading(false) }
  }

  const onCodeChange = (i, v) => { if (v.length > 1) v = v[0]; const c = [...code]; c[i] = v; setCode(c); if (v && i < 5) refs.current[i+1]?.focus() }

  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"
  const btnCls = "w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"

  return (
    <>
      <Link to="/auth/login" className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary mb-8"><ArrowLeft size={16}/>Back to sign in</Link>
      {step === 0 && (<><h2 className="text-2xl font-bold mb-1">Reset password</h2><p className="text-text-secondary mb-8">Enter your email for a verification code</p>
        <form onSubmit={sendCode} className="space-y-4"><div><label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label><input type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} className={inputCls}/></div>
        <button type="submit" disabled={loading} className={btnCls}>{loading ? 'Sending...' : 'Send Code'}</button></form></>)}
      {step === 1 && (<div className="text-center"><h2 className="text-2xl font-bold mb-2">Enter code</h2><p className="text-text-secondary mb-8">Sent to <strong>{email}</strong></p>
        <div className="flex justify-center gap-3 mb-6">{code.map((d,i) => (<input key={i} ref={el=>refs.current[i]=el} type="text" inputMode="numeric" maxLength={1} value={d} onChange={e=>onCodeChange(i,e.target.value)} onKeyDown={e=>{if(e.key==='Backspace'&&!code[i]&&i>0)refs.current[i-1]?.focus()}} className="w-12 h-14 text-center text-xl font-bold rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"/>))}</div>
        <button onClick={verifyCode} disabled={loading} className={btnCls}>{loading ? 'Verifying...' : 'Verify'}</button></div>)}
      {step === 2 && (<><h2 className="text-2xl font-bold mb-1">New password</h2><p className="text-text-secondary mb-8">Create a strong password</p>
        <form onSubmit={updatePw} className="space-y-4"><div><label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label><input type="password" value={pw} onChange={e=>setPw(e.target.value)} className={inputCls}/></div>
        <div><label className="block text-sm font-medium text-text-secondary mb-1.5">Confirm</label><input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} className={inputCls}/></div>
        <button type="submit" disabled={loading} className={btnCls}>{loading ? 'Updating...' : 'Update Password'}</button></form></>)}
    </>
  )
}
