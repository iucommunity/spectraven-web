import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { userService, locationService } from '../../lib/services'
import { User, MapPin, Phone, Home, Hash } from 'lucide-react'
import AnimatedBackground from '../../components/ui/AnimatedBackground'
import toast from 'react-hot-toast'

const US_STATES = [
  'Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','Florida','Georgia',
  'Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland',
  'Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey',
  'New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina',
  'South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'
]

const inputCls = "w-full px-4 py-3 rounded-xl border border-border bg-surface/60 backdrop-blur-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50 transition-colors"
const labelCls = "block text-sm font-medium text-text-secondary mb-1.5"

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

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <AnimatedBackground />

      <div className="w-full max-w-lg bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8 relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-[#5669FF] to-[#9F03FF] flex items-center justify-center mb-4 shadow-lg shadow-[#5669FF]/20">
            <User size={28} className="text-white" />
          </div>
          <h2 className="text-2xl font-bold text-text-primary">Complete your profile</h2>
          <p className="text-text-secondary mt-1">Tell us a bit about yourself to get started</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>First Name <span className="text-red-400">*</span></label>
              <input value={form.firstName} onChange={e => u('firstName', e.target.value)} className={inputCls} placeholder="John" />
            </div>
            <div>
              <label className={labelCls}>Last Name <span className="text-red-400">*</span></label>
              <input value={form.lastName} onChange={e => u('lastName', e.target.value)} className={inputCls} placeholder="Doe" />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className={labelCls}>Phone Number <span className="text-red-400">*</span></label>
            <div className="relative">
              <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="tel"
                value={form.phoneNumber}
                onChange={e => u('phoneNumber', e.target.value)}
                className={`${inputCls} pl-10`}
                placeholder="+1 (555) 000-0000"
              />
            </div>
          </div>

          {/* Street Address */}
          <div>
            <label className={labelCls}>Street Address <span className="text-red-400">*</span></label>
            <div className="relative">
              <Home size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                value={form.address}
                onChange={e => u('address', e.target.value)}
                className={`${inputCls} pl-10`}
                placeholder="123 Main St"
              />
            </div>
          </div>

          {/* Address Line 2 */}
          <div>
            <label className={labelCls}>Address Line 2</label>
            <input
              value={form.address1}
              onChange={e => u('address1', e.target.value)}
              className={inputCls}
              placeholder="Apt, Suite, etc. (optional)"
            />
          </div>

          {/* State + City */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>State <span className="text-red-400">*</span></label>
              <div className="relative">
                <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <select
                  value={form.state}
                  onChange={e => u('state', e.target.value)}
                  className={`${inputCls} pl-10 appearance-none`}
                >
                  <option value="">Select state</option>
                  {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>City <span className="text-red-400">*</span></label>
              <input value={form.city} onChange={e => u('city', e.target.value)} className={inputCls} placeholder="City" />
            </div>
          </div>

          {/* Zip Code */}
          <div>
            <label className={labelCls}>Zip Code <span className="text-red-400">*</span></label>
            <div className="relative">
              <Hash size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                value={form.zipCode}
                onChange={e => u('zipCode', e.target.value)}
                className={`${inputCls} pl-10`}
                placeholder="10001"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-[#5669FF]/20 transition-all mt-2"
          >
            {loading ? 'Saving...' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  )
}