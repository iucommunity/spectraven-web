import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { userService } from '../../lib/services'
import Avatar from '../../components/ui/Avatar'
import toast from 'react-hot-toast'
import { Camera } from 'lucide-react'

const US_STATES = [
  'Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','Florida','Georgia',
  'Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland',
  'Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey',
  'New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina',
  'South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'
]

export default function EditProfilePage() {
  const navigate = useNavigate()
  const { userDetail, refreshUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [form, setForm] = useState({
    firstName: userDetail?.firstName || '',
    lastName: userDetail?.lastName || '',
    address: userDetail?.address || '',
    address1: userDetail?.address1 || '',
    city: userDetail?.city || '',
    state: userDetail?.state || '',
    zipCode: userDetail?.zipCode || '',
  })

  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.firstName || !form.lastName || !form.address || !form.city || !form.state || !form.zipCode) {
      return toast.error('Please fill in all required fields')
    }
    setLoading(true)
    try {
      await userService.updateUserProfile({
        ...form,
        avatarFile,
        currentAvatarUrl: userDetail?.avatarUrl
      })
      await refreshUser()
      toast.success('Profile updated!')
      navigate('/profile')
    } catch (err) {
      toast.error(err.message || 'Update failed')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"
  const labelCls = "block text-sm font-medium text-text-secondary mb-1.5"

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Edit Profile</h1>
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="relative">
            <Avatar src={avatarPreview || userDetail?.avatarUrl} name={userDetail?.fullName} size="2xl" />
            <label className="absolute bottom-0 right-0 w-8 h-8 bg-[#5669FF] rounded-full flex items-center justify-center cursor-pointer hover:bg-primary-hover">
              <Camera size={16} className="text-white" />
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className={labelCls}>First Name <span className="text-red-400">*</span></label><input value={form.firstName} onChange={e => u('firstName', e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Last Name <span className="text-red-400">*</span></label><input value={form.lastName} onChange={e => u('lastName', e.target.value)} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Street Address <span className="text-red-400">*</span></label><input value={form.address} onChange={e => u('address', e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Address Line 2</label><input value={form.address1} onChange={e => u('address1', e.target.value)} className={inputCls} placeholder="Optional" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>State <span className="text-red-400">*</span></label>
              <select value={form.state} onChange={e => u('state', e.target.value)} className={inputCls}>
                <option value="">Select</option>
                {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>City <span className="text-red-400">*</span></label><input value={form.city} onChange={e => u('city', e.target.value)} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Zip Code <span className="text-red-400">*</span></label><input value={form.zipCode} onChange={e => u('zipCode', e.target.value)} className={inputCls} /></div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/profile')}
              className="flex-1 py-3 border border-border rounded-lg font-medium hover:bg-surface-tertiary cursor-pointer">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
