import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import { vendorService, storageService, stripeService } from '../../../lib/services'
import {
  ArrowLeft, ArrowRight, Loader2, Upload, X, Check,
  Building2, UtensilsCrossed, Palette, ExternalLink, Rocket,
} from 'lucide-react'
import toast from 'react-hot-toast'

const STEPS = ['Profile', 'Service', 'Pricing', 'Stripe', 'Go Live']

const CATEGORIES = [
  { key: 'venue', label: 'Venue', icon: Building2, color: '#5669FF' },
  { key: 'catering', label: 'Catering', icon: UtensilsCrossed, color: '#E91E8C' },
  { key: 'decoration', label: 'Decoration', icon: Palette, color: '#9F03FF' },
]

export default function VendorRegistrationPage() {
  const navigate = useNavigate()
  const { user, userDetail, refreshUser } = useAuth()
  const fileRef = useRef()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)

  // Step 1: Profile
  const [profile, setProfile] = useState({
    business_name: '',
    email: userDetail?.email || '',
    phone: userDetail?.phoneNumber || '',
    address: userDetail?.address || '',
    city: userDetail?.city || '',
    state: userDetail?.state || '',
    country: userDetail?.country || '',
    category: '',
  })

  // Step 2: Service
  const [service, setService] = useState({
    title: '',
    description: '',
    availability: '',
    website_url: '',
    instagram_url: '',
    tiktok_url: '',
  })
  const [images, setImages] = useState([]) // File objects
  const [imagePreviews, setImagePreviews] = useState([])

  // Step 3: Pricing
  const [pricing, setPricing] = useState({
    price_type: 'perEvent',
    price: '',
    capacity: '',
  })

  // Step 4: Stripe
  const [stripeStatus, setStripeStatus] = useState(userDetail?.onboardingFinished || false)

  const p = (k, v) => setProfile(f => ({ ...f, [k]: v }))
  const s = (k, v) => setService(f => ({ ...f, [k]: v }))

  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF] text-sm"

  // ── Step 1: Save Profile ──
  const handleSaveProfile = async () => {
    if (!profile.business_name || !profile.email || !profile.phone || !profile.category) {
      return toast.error('Please fill in all required fields')
    }
    setLoading(true)
    try {
      await vendorService.createVendorProfile(profile)
      setStep(1)
    } catch (err) {
      toast.error(err.message || 'Failed to save profile')
    } finally {
      setLoading(false)
    }
  }

  // ── Image handling ──
  const handleAddImages = (e) => {
    const files = Array.from(e.target.files || [])
    const total = images.length + files.length
    if (total > 10) return toast.error('Maximum 10 images')
    setImages(prev => [...prev, ...files])
    setImagePreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))])
  }

  const handleRemoveImage = (idx) => {
    setImages(prev => prev.filter((_, i) => i !== idx))
    setImagePreviews(prev => prev.filter((_, i) => i !== idx))
  }

  // ── Step 4: Stripe ──
  const handleStripeOnboard = async () => {
    setLoading(true)
    try {
      const url = await vendorService.getStripeOnboardingLink()
      if (url) {
        window.open(url, '_blank')
        toast.success('Complete Stripe onboarding in the new tab, then click "I\'ve Completed Onboarding"')
      }
    } catch (err) {
      toast.error(err.message || 'Failed to get onboarding link')
    } finally {
      setLoading(false)
    }
  }

  const handleCheckStripe = async () => {
    setLoading(true)
    try {
      const connected = await stripeService.checkAccountCreated()
      if (connected) {
        setStripeStatus(true)
        await refreshUser()
        toast.success('Stripe account verified!')
      } else {
        toast.error('Stripe onboarding not yet completed. Please finish in the Stripe tab.')
      }
    } catch (err) {
      toast.error('Could not verify Stripe status')
    } finally {
      setLoading(false)
    }
  }

  // ── Step 5: Go Live ──
  const handleGoLive = async () => {
    if (images.length < 1) return toast.error('Add at least 1 image')
    if (!service.title) return toast.error('Service title is required')
    if (!service.description) return toast.error('Description is required')
    if (!pricing.price || Number(pricing.price) <= 0) return toast.error('Set a valid price')

    setLoading(true)
    try {
      // Upload images
      const imageUrls = []
      for (const file of images) {
        const path = `vendors/${user.uid}/${Date.now()}_${file.name}`
        const url = await storageService.uploadFile(file, path)
        imageUrls.push(url)
      }

      // Create listing
      await vendorService.createVendorListing({
        title: service.title,
        description: service.description,
        image_urls: imageUrls,
        availability: service.availability || '',
        price_type: pricing.price_type,
        price: Number(pricing.price),
        capacity: pricing.capacity ? Number(pricing.capacity) : undefined,
        website_url: service.website_url || '',
        instagram_url: service.instagram_url || '',
        tiktok_url: service.tiktok_url || '',
        phone_number: profile.phone,
        email: profile.email,
        full_address: [profile.address, profile.city, profile.state, profile.country].filter(Boolean).join(', '),
        latitude: userDetail?.latitude || 0,
        longitude: userDetail?.longitude || 0,
      })

      await refreshUser()
      toast.success('Your service is now live!')
      navigate('/marketplace/vendor/dashboard')
    } catch (err) {
      toast.error(err.message || 'Failed to create listing')
    } finally {
      setLoading(false)
    }
  }

  // ── Validation per step ──
  const canNext = () => {
    if (step === 0) return profile.business_name && profile.email && profile.phone && profile.category
    if (step === 1) return service.title && service.description && images.length >= 1
    if (step === 2) return pricing.price && Number(pricing.price) > 0
    if (step === 3) return stripeStatus
    return true
  }

  const handleNext = () => {
    if (step === 0) return handleSaveProfile()
    if (step === 4) return handleGoLive()
    setStep(s => s + 1)
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <button onClick={() => step > 0 ? setStep(s => s - 1) : navigate('/marketplace')}
        className="flex items-center gap-2 text-text-secondary hover:text-text-primary mb-4 cursor-pointer text-sm">
        <ArrowLeft size={16} /> {step > 0 ? 'Back' : 'Marketplace'}
      </button>
      <h1 className="text-2xl font-bold mb-2">Vendor Registration</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
              i < step ? 'bg-green-500 text-white'
              : i === step ? 'bg-[#5669FF] text-white'
              : 'bg-surface-tertiary text-text-muted'
            }`}>
              {i < step ? <Check size={14} /> : i + 1}
            </div>
            <span className={`text-xs hidden sm:block ${i === step ? 'text-text-primary font-medium' : 'text-text-muted'}`}>{label}</span>
            {i < STEPS.length - 1 && <div className="w-6 h-px bg-border" />}
          </div>
        ))}
      </div>

      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6">
        {/* ── Step 1: Profile ── */}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg mb-1">Business Profile</h2>
            <p className="text-sm text-text-muted mb-4">Tell us about your business</p>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Business Name *</label>
              <input value={profile.business_name} onChange={e => p('business_name', e.target.value)} className={inputCls} placeholder="Your business name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Email *</label>
                <input value={profile.email} onChange={e => p('email', e.target.value)} className={inputCls} placeholder="email@example.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Phone *</label>
                <input value={profile.phone} onChange={e => p('phone', e.target.value)} className={inputCls} placeholder="+1 234 567 8900" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Address</label>
              <input value={profile.address} onChange={e => p('address', e.target.value)} className={inputCls} placeholder="Street address" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">City</label>
                <input value={profile.city} onChange={e => p('city', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">State</label>
                <input value={profile.state} onChange={e => p('state', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Country</label>
                <input value={profile.country} onChange={e => p('country', e.target.value)} className={inputCls} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Service Category *</label>
              <div className="grid grid-cols-3 gap-3">
                {CATEGORIES.map(c => (
                  <button key={c.key} type="button" onClick={() => p('category', c.key)}
                    className={`p-4 rounded-xl border text-center cursor-pointer transition-all ${
                      profile.category === c.key
                        ? 'border-[#5669FF] bg-[#5669FF]/5'
                        : 'border-border hover:border-[#5669FF]/30'
                    }`}>
                    <c.icon size={24} className="mx-auto mb-2" style={{ color: c.color }} />
                    <span className="text-sm font-medium">{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Service Details ── */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg mb-1">Service Details</h2>
            <p className="text-sm text-text-muted mb-4">Describe your service and add photos</p>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Service Title *</label>
              <input value={service.title} onChange={e => s('title', e.target.value)} className={inputCls} placeholder="e.g. Premium Wedding Catering" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Description * (max 300 chars)</label>
              <textarea value={service.description} onChange={e => s('description', e.target.value.slice(0, 300))}
                rows={3} className={inputCls} placeholder="Describe your service..." />
              <p className="text-xs text-text-muted mt-1">{service.description.length}/300</p>
            </div>

            {/* Images */}
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Photos * (1-10 images)</label>
              <div className="flex flex-wrap gap-3">
                {imagePreviews.map((src, i) => (
                  <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => handleRemoveImage(i)}
                      className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center cursor-pointer">
                      <X size={12} className="text-white" />
                    </button>
                  </div>
                ))}
                {images.length < 10 && (
                  <button onClick={() => fileRef.current?.click()}
                    className="w-20 h-20 rounded-lg border-2 border-dashed border-border flex items-center justify-center text-text-muted hover:border-[#5669FF] hover:text-[#5669FF] cursor-pointer transition-colors">
                    <Upload size={20} />
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleAddImages} className="hidden" />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Availability</label>
              <input value={service.availability} onChange={e => s('availability', e.target.value)} className={inputCls} placeholder="e.g. Mon-Fri 9am-5pm" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Website</label>
                <input value={service.website_url} onChange={e => s('website_url', e.target.value)} className={inputCls} placeholder="https://..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Instagram</label>
                <input value={service.instagram_url} onChange={e => s('instagram_url', e.target.value)} className={inputCls} placeholder="@handle" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">TikTok</label>
                <input value={service.tiktok_url} onChange={e => s('tiktok_url', e.target.value)} className={inputCls} placeholder="@handle" />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3: Pricing ── */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg mb-1">Pricing</h2>
            <p className="text-sm text-text-muted mb-4">Set your pricing model</p>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Pricing Model</label>
              <div className="flex gap-3">
                {['perEvent', 'perPerson'].map(t => (
                  <button key={t} type="button"
                    onClick={() => setPricing(p => ({ ...p, price_type: t }))}
                    className={`flex-1 py-3 rounded-xl border text-sm font-medium cursor-pointer transition-all ${
                      pricing.price_type === t
                        ? 'border-[#5669FF] bg-[#5669FF]/5 text-[#5669FF]'
                        : 'border-border text-text-secondary hover:border-[#5669FF]/30'
                    }`}>
                    {t === 'perEvent' ? 'Per Event' : 'Per Person'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Price ($) *</label>
              <input type="number" value={pricing.price}
                onChange={e => setPricing(p => ({ ...p, price: e.target.value }))}
                className={inputCls} placeholder="0.00" min="0" step="0.01" />
            </div>

            {pricing.price_type === 'perEvent' && (
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Max Capacity (guests)</label>
                <input type="number" value={pricing.capacity}
                  onChange={e => setPricing(p => ({ ...p, capacity: e.target.value }))}
                  className={inputCls} placeholder="e.g. 200" min="1" />
              </div>
            )}

            <div className="bg-[#5669FF]/5 border border-[#5669FF]/20 rounded-xl p-4 mt-4">
              <p className="text-sm text-text-secondary">
                <span className="font-semibold text-text-primary">Commission:</span> You keep 95% of each booking. The platform takes a 5% commission.
              </p>
              {pricing.price && Number(pricing.price) > 0 && (
                <p className="text-sm text-text-secondary mt-2">
                  For a ${Number(pricing.price).toFixed(2)} booking, you earn <span className="font-semibold text-green-600">${(Number(pricing.price) * 0.95).toFixed(2)}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* ── Step 4: Stripe Verification ── */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg mb-1">Stripe Verification</h2>
            <p className="text-sm text-text-muted mb-4">Connect your Stripe account to receive payments</p>

            {stripeStatus ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
                  <Check size={32} className="text-green-500" />
                </div>
                <p className="font-semibold text-lg text-text-primary">Stripe Connected</p>
                <p className="text-sm text-text-muted mt-1">Your account is verified and ready to receive payments</p>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-sm text-text-secondary mb-6">
                  You need a connected Stripe account to receive payouts for bookings.
                  Click below to start the Stripe onboarding process.
                </p>
                <button onClick={handleStripeOnboard} disabled={loading}
                  className="px-6 py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50 inline-flex items-center gap-2 mb-4">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <ExternalLink size={18} />}
                  Verify with Stripe
                </button>
                <br />
                <button onClick={handleCheckStripe} disabled={loading}
                  className="text-sm text-[#5669FF] hover:underline cursor-pointer disabled:opacity-50 mt-2">
                  I've Completed Onboarding — Check Status
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Step 5: Go Live ── */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg mb-1">Go Live</h2>
            <p className="text-sm text-text-muted mb-4">Review and publish your listing</p>

            {/* Preview card */}
            <div className="rounded-xl border border-border overflow-hidden">
              {imagePreviews[0] && (
                <img src={imagePreviews[0]} alt="" className="w-full h-48 object-cover" />
              )}
              <div className="p-4">
                <h3 className="font-bold text-base">{service.title}</h3>
                <p className="text-sm text-text-secondary mt-1 line-clamp-2">{service.description}</p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm font-semibold text-[#5669FF]">
                    ${Number(pricing.price).toFixed(2)} {pricing.price_type === 'perPerson' ? '/ person' : '/ event'}
                  </span>
                  <span className="text-xs text-text-muted capitalize">{profile.category}</span>
                </div>
              </div>
            </div>

            <div className="bg-[#5669FF]/5 border border-[#5669FF]/20 rounded-xl p-4">
              <p className="text-sm text-text-secondary">
                By going live, your service will be visible to all users on the marketplace. You keep <span className="font-semibold text-green-600">95%</span> of each booking.
              </p>
            </div>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
          {step > 0 ? (
            <button onClick={() => setStep(s => s - 1)}
              className="flex items-center gap-1 text-sm text-text-secondary hover:text-text-primary cursor-pointer">
              <ArrowLeft size={16} /> Back
            </button>
          ) : <div />}

          <button onClick={handleNext} disabled={loading || !canNext()}
            className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 cursor-pointer disabled:opacity-50 text-sm">
            {loading ? <Loader2 size={16} className="animate-spin" /> : null}
            {step === 4 ? (
              <><Rocket size={16} /> Go Live</>
            ) : (
              <>Next <ArrowRight size={16} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}