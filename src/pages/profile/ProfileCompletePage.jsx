import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { userService } from '../../lib/services'
import { locationService } from '../../lib/services'
import toast from 'react-hot-toast'

const US_STATES = [
  'Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','Florida','Georgia',
  'Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland',
  'Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey',
  'New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina',
  'South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'
]

export default function ProfileCompletePage() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    firstName: '', lastName: '', phoneNumber: '',
    address: '', address1: '', city: '', state: '', country: 'US', zipCode: ''
  })

  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const { firstName, lastName, phoneNumber, address, city, state, zipCode } = form
    if (!firstName || !lastName || !phoneNumber || !address || !city || !state || !zipCode) {
      return toast.error('Please fill in all required fields')
    }

    setLoading(true)
    try {
      const fullAddress = `${address}${form.address1 ? ', ' + form.address1 : ''}, ${city}, ${state} ${zipCode}`
      let latitude = 0, longitude = 0
      try {
        const coords = await locationService.getCoordinates(fullAddress)
        latitude = coords.latitude
        longitude = coords.longitude
      } catch { /* continue without coords */ }

      await userService.createProfile({
        firstName, lastName, phoneNumber,
        address, address1: form.address1, city, state,
        country: form.country, zipCode,
        fullAddress, latitude, longitude
      })
      await refreshUser()
      toast.success('Profile completed!')
      navigate('/events')
    } catch (err) {
      toast.error(err.message || 'Failed to save profile')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"
  const labelCls = "block text-sm font-medium text-text-secondary mb-1.5"

  return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-surface rounded-2xl shadow-sm border border-border p-8">
        <h2 className="text-2xl font-bold mb-1">Complete your profile</h2>
        <p className="text-text-secondary mb-8">Tell us a bit about yourself to get started</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>First Name *</label>
              <input value={form.firstName} onChange={e => u('firstName', e.target.value)} className={inputCls} placeholder="John" />
            </div>
            <div>
              <label className={labelCls}>Last Name *</label>
              <input value={form.lastName} onChange={e => u('lastName', e.target.value)} className={inputCls} placeholder="Doe" />
            </div>
          </div>

          <div>
            <label className={labelCls}>Phone Number *</label>
            <input type="tel" value={form.phoneNumber} onChange={e => u('phoneNumber', e.target.value)} className={inputCls} placeholder="+1 (555) 000-0000" />
          </div>

          <div>
            <label className={labelCls}>Street Address *</label>
            <input value={form.address} onChange={e => u('address', e.target.value)} className={inputCls} placeholder="123 Main St" />
          </div>

          <div>
            <label className={labelCls}>Address Line 2</label>
            <input value={form.address1} onChange={e => u('address1', e.target.value)} className={inputCls} placeholder="Apt, Suite, etc." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>State *</label>
              <select value={form.state} onChange={e => u('state', e.target.value)} className={inputCls}>
                <option value="">Select state</option>
                {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>City *</label>
              <input value={form.city} onChange={e => u('city', e.target.value)} className={inputCls} placeholder="City" />
            </div>
          </div>

          <div>
            <label className={labelCls}>Zip Code *</label>
            <input value={form.zipCode} onChange={e => u('zipCode', e.target.value)} className={inputCls} placeholder="10001" />
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer mt-2">
            {loading ? 'Saving...' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  )
}
