import { useState, useRef, useEffect } from 'react'
import { eventService, storageService, stripeService } from '../../lib/services'
import { EVENT_CATEGORIES, PAY_TYPES, VISIBILITY, ENV } from '../../lib/constants'
import { Ticket } from '../../lib/models'
import { useAuth } from '../../contexts/AuthContext'
import Modal from '../ui/Modal'
import {
  ImagePlus, X, Plus, Trash2, Loader2,
  CheckCircle, DollarSign, Wallet, Info,
  Calendar, Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { v4 as uuidv4 } from 'uuid'

/* ── Helpers ── */
// Round time up to next 5 minutes
function roundUp5(date) {
  const d = new Date(date)
  const mins = d.getMinutes()
  const next = Math.ceil((mins + 5) / 5) * 5
  d.setMinutes(next, 0, 0)
  return d
}

function toLocalDatetimeStr(date) {
  const d = new Date(date)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatDateTimeDisplay(date) {
  if (!date) return ''
  const d = new Date(date)
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  })
}

export default function CreateEventDialog({ isOpen, onClose }) {
  const { userDetail, refreshUser } = useAuth()
  const fileRef = useRef()

  // Form state
  const [loading, setLoading] = useState(false)
  const [images, setImages] = useState([])
  const [previews, setPreviews] = useState([])
  const [form, setForm] = useState({
    name: '', description: '', category: EVENT_CATEGORIES[0],
    start: '', end: '',
    budget: '', visibility: VISIBILITY.PRIVATE,
  })

  // Ticket state
  const [ptype, setPtype] = useState('Free') // Free | Paid
  const [tickets, setTickets] = useState([])
  const [ticketPrice, setTicketPrice] = useState('')
  const [ticketQty, setTicketQty] = useState('')
  const [ticketDesc, setTicketDesc] = useState('')
  const [maxTicketsPerUser, setMaxTicketsPerUser] = useState('')

  // Payment options state
  const [supportUSD, setSupportUSD] = useState(false)
  const [supportUSDC, setSupportUSDC] = useState(false)
  const [connectingStripe, setConnectingStripe] = useState(false)
  const [connectingWallet, setConnectingWallet] = useState(false)

  const onboardingFinished = userDetail?.onboardingFinished || false
  const walletConnected = !!userDetail?.walletAddress

  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  // ── Smart defaults: start = now + 5 min, end = start + 15 min ──
  useEffect(() => {
    if (isOpen && !form.start) {
      const start = roundUp5(new Date())
      const end = new Date(start.getTime() + 15 * 60000)
      setForm(f => ({ ...f, start: toLocalDatetimeStr(start), end: toLocalDatetimeStr(end) }))
    }
  }, [isOpen])

  // When start changes, auto-set end to 15 min later (if end is before or equal to new start)
  const handleStartChange = (val) => {
    u('start', val)
    if (val) {
      const startDate = new Date(val)
      const currentEnd = form.end ? new Date(form.end) : null
      if (!currentEnd || currentEnd <= startDate) {
        const newEnd = new Date(startDate.getTime() + 15 * 60000)
        u('end', toLocalDatetimeStr(newEnd))
      }
    }
  }

  // Determine pay type from selections
  const getPayType = () => {
    if (supportUSD && supportUSDC) return PAY_TYPES.BOTH
    if (supportUSD) return PAY_TYPES.PAID
    if (supportUSDC) return PAY_TYPES.CRYPTO
    return null
  }

  // ── Image handling ──
  const handleImages = (e) => {
    const files = Array.from(e.target.files).slice(0, 4 - images.length)
    setImages(prev => [...prev, ...files])
    setPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))])
  }

  const removeImage = (i) => {
    setImages(prev => prev.filter((_, idx) => idx !== i))
    setPreviews(prev => prev.filter((_, idx) => idx !== i))
  }

  // ── Stripe Connect ──
  const onConnectStripe = async () => {
    setConnectingStripe(true)
    try {
      const data = await stripeService.getOnboardingLink()
      if (data?.url) {
        window.open(data.url, '_blank', 'width=600,height=700') // eslint-disable-line
        const checkInterval = setInterval(async () => {
          try {
            const finished = await stripeService.checkAccountCreated()
            if (finished) {
              clearInterval(checkInterval)
              await refreshUser()
              setSupportUSD(true)
              toast.success('Stripe account connected!')
              setConnectingStripe(false)
            }
          } catch { /* keep polling */ }
        }, 3000)
        setTimeout(() => {
          clearInterval(checkInterval)
          setConnectingStripe(false)
        }, 300000)
      }
    } catch (err) {
      toast.error(err.message || 'Failed to start Stripe onboarding')
      setConnectingStripe(false)
    }
  }

  // ── Wallet Connect ──
  const onConnectWallet = async () => {
    setConnectingWallet(true)
    try {
      const { createAppKit } = await import('@reown/appkit')
      const { EthersAdapter } = await import('@reown/appkit-adapter-ethers')

      const appKit = createAppKit({
        adapters: [new EthersAdapter()],
        projectId: ENV.APPKIT_PROJECT_ID,
        metadata: {
          name: 'Spectraven',
          description: 'Event Platform',
          url: window.location.origin,
          icons: [],
        },
      })

      await appKit.open()

      appKit.subscribeState(async (state) => {
        if (state.selectedNetworkId && state.address) {
          const { doc, updateDoc } = await import('firebase/firestore')
          const { db } = await import('../../lib/firebase')
          const { authService } = await import('../../lib/services')
          const uid = authService.me?.uid
          if (uid) {
            await updateDoc(doc(db, 'users', uid), {
              wallet_address: state.address,
            })
            await refreshUser()
            setSupportUSDC(true)
            toast.success('Wallet connected!')
          }
          setConnectingWallet(false)
        }
      })
    } catch (err) {
      console.error('Wallet connection error:', err)
      toast.error('Failed to connect wallet')
      setConnectingWallet(false)
    }
  }

  // ── Add Ticket ──
  const addTicket = () => {
    const payType = getPayType()
    if (!payType) {
      return toast.error('Please select a payment option (USD or USDC) before adding tickets')
    }
    const p = parseFloat(ticketPrice), q = parseInt(ticketQty)
    if (!p || !q || p <= 0 || q <= 0) return toast.error('Enter valid price and quantity')
    setTickets(prev => [...prev, new Ticket({ price: p, quantity: q, description: ticketDesc })])
    setTicketPrice('')
    setTicketQty('')
    setTicketDesc('')
  }

  // ── Submit ──
  const handleSubmit = async () => {
    if (images.length === 0) return toast.error('Please upload at least one image')
    if (!form.name) return toast.error('Event name is required')
    if (!form.description) return toast.error('Description is required')
    if (!form.start) return toast.error('Start date/time is required')
    if (!form.end) return toast.error('End date/time is required')
    if (!form.budget) return toast.error('Budget is required')

    const start = new Date(form.start)
    const end = new Date(form.end)
    if (start < new Date()) return toast.error('Start date must be in the future')
    if (end <= start) return toast.error('End must be after start')

    let payType = PAY_TYPES.FREE
    if (form.visibility === VISIBILITY.PUBLIC) {
      if (ptype === 'Paid') {
        payType = getPayType()
        if (!payType) return toast.error('Select at least one payment option')
        if (tickets.length === 0) return toast.error('Add at least one ticket')
        if (!maxTicketsPerUser) return toast.error('Enter max tickets per user')
      }
    }

    setLoading(true)
    try {
      const eventId = uuidv4()
      const imageUrls = await storageService.uploadImages(images, `events/${eventId}`)

      await eventService.createEvent({
        eventId,
        budget: parseFloat(form.budget) || 0,
        name: form.name,
        category: form.category,
        description: form.description,
        imageUrls,
        start, end,
        tickets: ptype === 'Paid' ? tickets : [],
        maxTicketsPerUser: ptype === 'Paid' ? parseInt(maxTicketsPerUser) || null : null,
        payType,
        visibility: form.visibility,
      })

      toast.success('Event created!')
      onClose()
      setForm({ name: '', description: '', category: EVENT_CATEGORIES[0], start: '', end: '', budget: '', visibility: VISIBILITY.PRIVATE })
      setImages([]); setPreviews([]); setTickets([]); setPtype('Free')
      setSupportUSD(false); setSupportUSDC(false)
    } catch (err) {
      toast.error(err.message || 'Failed to create event')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = "w-full px-4 py-2.5 rounded-xl border border-border bg-surface/60 backdrop-blur-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]/50 text-sm transition-colors"
  const labelCls = "block text-[13px] font-medium text-text-secondary mb-1.5"

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Event" size="lg">
      <div className="space-y-5">

        {/* ── Cover Photos ── */}
        <div>
          <label className={labelCls}>Event Photos</label>
          {previews.length > 0 ? (
            <div className="relative aspect-[16/9] rounded-xl overflow-hidden mb-2 border border-border">
              <img src={previews[0]} alt="" className="w-full h-full object-cover" />
              <button onClick={() => removeImage(0)}
                className="absolute top-2 right-2 w-7 h-7 bg-red-500/80 text-white rounded-full flex items-center justify-center cursor-pointer hover:bg-red-500">
                <X size={14} />
              </button>
            </div>
          ) : (
            <button onClick={() => fileRef.current?.click()}
              className="w-full aspect-[16/9] rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-text-muted hover:border-[#5669FF] hover:text-[#5669FF] cursor-pointer transition-colors mb-2">
              <ImagePlus size={32} />
              <span className="text-sm">Add Cover Photos</span>
            </button>
          )}
          {previews.length > 1 && (
            <div className="grid grid-cols-3 gap-2 mb-2">
              {previews.slice(1).map((p, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                  <img src={p} alt="" className="w-full h-full object-cover" />
                  <button onClick={() => removeImage(i + 1)}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500/80 text-white rounded-full flex items-center justify-center cursor-pointer">
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {images.length > 0 && images.length < 4 && (
            <button onClick={() => fileRef.current?.click()}
              className="text-[13px] text-[#5669FF] font-medium hover:underline cursor-pointer">
              + Add more photos ({4 - images.length} remaining)
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleImages} className="hidden" />
        </div>

        {/* ── Event Details ── */}
        <div className="border-t border-border pt-5">
          <h3 className="text-base font-semibold text-text-primary mb-4">Event Details</h3>
          <div className="space-y-4">
            <div>
              <label className={labelCls}>Event Name *</label>
              <input value={form.name} onChange={e => u('name', e.target.value)} className={inputCls} placeholder="My awesome event" />
            </div>
            <div>
              <label className={labelCls}>Description *</label>
              <textarea value={form.description} onChange={e => u('description', e.target.value)} rows={3} className={inputCls} placeholder="Tell people about your event..." />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select value={form.category} onChange={e => u('category', e.target.value)} className={`${inputCls} appearance-none`}>
                {EVENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* ── Date/Time Pickers ── */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Start *</label>
                <div className="relative">
                  <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                  <input
                    type="datetime-local"
                    value={form.start}
                    onChange={e => handleStartChange(e.target.value)}
                    min={toLocalDatetimeStr(new Date())}
                    className={`${inputCls} pl-10`}
                  />
                </div>
                {form.start && (
                  <p className="text-[11px] text-text-muted mt-1 pl-1">{formatDateTimeDisplay(form.start)}</p>
                )}
              </div>
              <div>
                <label className={labelCls}>End *</label>
                <div className="relative">
                  <Clock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                  <input
                    type="datetime-local"
                    value={form.end}
                    onChange={e => u('end', e.target.value)}
                    min={form.start || toLocalDatetimeStr(new Date())}
                    className={`${inputCls} pl-10`}
                  />
                </div>
                {form.end && (
                  <p className="text-[11px] text-text-muted mt-1 pl-1">{formatDateTimeDisplay(form.end)}</p>
                )}
              </div>
            </div>

            <div>
              <label className={labelCls}>Budget ($)</label>
              <input type="number" value={form.budget} onChange={e => u('budget', e.target.value)} className={inputCls} placeholder="0.00" min="0" step="0.01" />
            </div>
            <div>
              <label className={labelCls}>Event Visibility</label>
              <select value={form.visibility} onChange={e => u('visibility', e.target.value)} className={`${inputCls} appearance-none`}>
                <option value={VISIBILITY.PRIVATE}>Private</option>
                <option value={VISIBILITY.PUBLIC}>Public</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── Ticket Configuration (Public events only) ── */}
        {form.visibility === VISIBILITY.PUBLIC && (
          <div className="border-t border-border pt-5">
            <h3 className="text-base font-semibold text-text-primary mb-4">Ticket Configuration</h3>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Ticket Type</label>
                <select value={ptype} onChange={e => setPtype(e.target.value)} className={`${inputCls} appearance-none`}>
                  <option value="Free">Free</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

              {ptype === 'Paid' && (
                <>
                  <div>
                    <label className={labelCls}>Maximum Tickets Per User</label>
                    <input type="number" value={maxTicketsPerUser} onChange={e => setMaxTicketsPerUser(e.target.value)} className={inputCls} placeholder="e.g. 5" min="1" />
                  </div>

                  {/* ── Payment Options ── */}
                  <div>
                    <label className={labelCls}>Supported Payment Options</label>
                    <div className="space-y-2.5">
                      {/* USD / Stripe Card */}
                      <div className={`rounded-xl border p-4 transition-all ${
                        supportUSD
                          ? 'border-[#5669FF]/50 bg-[#5669FF]/5'
                          : 'border-border bg-surface/40'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                              supportUSD ? 'bg-[#5669FF]/20' : 'bg-surface-tertiary'
                            }`}>
                              <DollarSign size={18} className={supportUSD ? 'text-[#5669FF]' : 'text-text-muted'} />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-text-primary">USD</p>
                              <p className="text-[11px] text-text-muted">Accept payments via Stripe</p>
                            </div>
                          </div>
                          {onboardingFinished ? (
                            <button
                              onClick={() => {
                                if (!supportUSDC && supportUSD) return
                                setSupportUSD(v => !v)
                              }}
                              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                                supportUSD ? 'bg-[#5669FF]' : 'bg-surface-tertiary border border-border'
                              }`}
                            >
                              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                                supportUSD ? 'translate-x-[22px]' : 'translate-x-0.5'
                              }`} />
                            </button>
                          ) : (
                            <button
                              onClick={onConnectStripe}
                              disabled={connectingStripe}
                              className="px-4 py-2 text-[13px] font-semibold bg-gradient-to-r from-[#5669FF] to-[#7B8AFF] text-white rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50 transition-opacity"
                            >
                              {connectingStripe ? (
                                <span className="flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" /> Connecting...</span>
                              ) : 'Connect Stripe'}
                            </button>
                          )}
                        </div>
                        {onboardingFinished && (
                          <div className="flex items-center gap-1.5 mt-2 ml-12">
                            <CheckCircle size={12} className="text-green-400" />
                            <span className="text-[11px] font-medium text-green-400">Stripe Connected</span>
                          </div>
                        )}
                      </div>

                      {/* USDC / Wallet Card */}
                      <div className={`rounded-xl border p-4 transition-all ${
                        supportUSDC
                          ? 'border-[#5669FF]/50 bg-[#5669FF]/5'
                          : 'border-border bg-surface/40'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                              supportUSDC ? 'bg-[#5669FF]/20' : 'bg-surface-tertiary'
                            }`}>
                              <Wallet size={18} className={supportUSDC ? 'text-[#5669FF]' : 'text-text-muted'} />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-text-primary">USDC</p>
                              <p className="text-[11px] text-text-muted">Accept crypto payments</p>
                            </div>
                          </div>
                          {walletConnected ? (
                            <button
                              onClick={() => {
                                if (!supportUSD && supportUSDC) return
                                setSupportUSDC(v => !v)
                              }}
                              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                                supportUSDC ? 'bg-[#5669FF]' : 'bg-surface-tertiary border border-border'
                              }`}
                            >
                              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                                supportUSDC ? 'translate-x-[22px]' : 'translate-x-0.5'
                              }`} />
                            </button>
                          ) : (
                            <button
                              onClick={onConnectWallet}
                              disabled={connectingWallet}
                              className="px-4 py-2 text-[13px] font-semibold bg-gradient-to-r from-[#5669FF] to-[#7B8AFF] text-white rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50 transition-opacity"
                            >
                              {connectingWallet ? (
                                <span className="flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" /> Connecting...</span>
                              ) : 'Connect Wallet'}
                            </button>
                          )}
                        </div>
                        {walletConnected && (
                          <div className="flex items-center gap-1.5 mt-2 ml-12">
                            <CheckCircle size={12} className="text-green-400" />
                            <span className="text-[11px] font-medium text-green-400">Wallet Connected</span>
                          </div>
                        )}
                      </div>
                    </div>
                    {!supportUSD && !supportUSDC && ptype === 'Paid' && (
                      <p className="flex items-center gap-1.5 mt-2.5 text-[12px] text-text-muted">
                        <Info size={12} /> Connect at least one payment method to add tickets
                      </p>
                    )}
                  </div>

                  {/* ── Add Ticket Tier ── */}
                  <div className="border border-border rounded-xl p-4 space-y-3 bg-surface/40">
                    <h4 className="text-sm font-semibold text-text-primary">Add Ticket Tier</h4>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <input type="number" placeholder="Price ($)" value={ticketPrice} onChange={e => setTicketPrice(e.target.value)} className={inputCls} min="0" step="0.01" />
                      </div>
                      <div className="flex-1">
                        <input type="number" placeholder="Quantity" value={ticketQty} onChange={e => setTicketQty(e.target.value)} className={inputCls} min="1" />
                      </div>
                      <button onClick={addTicket}
                        className="w-10 h-10 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl flex items-center justify-center cursor-pointer hover:opacity-90 shrink-0 shadow-md shadow-[#5669FF]/20">
                        <Plus size={18} />
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="What's included with this ticket? (optional)"
                      value={ticketDesc}
                      onChange={e => setTicketDesc(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  {/* ── Tickets List ── */}
                  {tickets.length > 0 && (
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {tickets.map((t, i) => (
                        <div key={i} className="flex items-start justify-between p-3 rounded-xl border border-border bg-surface/40">
                          <div>
                            <span className="text-sm font-medium text-text-primary">
                              #{i + 1}  {getPayType() === PAY_TYPES.CRYPTO ? `${t.price} USDC` : `$${t.price}`}  x  {t.quantity}
                            </span>
                            {t.description && (
                              <p className="text-[12px] text-text-muted mt-0.5">{t.description}</p>
                            )}
                          </div>
                          <button onClick={() => setTickets(prev => prev.filter((_, idx) => idx !== i))}
                            className="text-red-400 hover:text-red-500 cursor-pointer mt-0.5">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Submit ── */}
        <div className="border-t border-border pt-5">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity shadow-lg shadow-[#5669FF]/20"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={18} className="animate-spin" /> Creating...
              </span>
            ) : 'Create Event'}
          </button>
        </div>
      </div>
    </Modal>
  )
}