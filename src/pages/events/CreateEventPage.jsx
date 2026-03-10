import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { eventService, storageService } from '../../lib/services'
import { EVENT_CATEGORIES, PAY_TYPES, VISIBILITY } from '../../lib/constants'
import { Ticket } from '../../lib/models'
import { ImagePlus, X, Plus, Trash2, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { v4 as uuidv4 } from 'uuid'

export default function CreateEventPage() {
  const navigate = useNavigate()
  const fileRef = useRef()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [images, setImages] = useState([])
  const [previews, setPreviews] = useState([])
  const [form, setForm] = useState({
    name: '', description: '', category: EVENT_CATEGORIES[0],
    startDate: '', startTime: '', endDate: '', endTime: '',
    budget: '', visibility: VISIBILITY.PRIVATE,
    payType: PAY_TYPES.FREE, maxTicketsPerUser: ''
  })
  const [tickets, setTickets] = useState([])
  const [ticketPrice, setTicketPrice] = useState('')
  const [ticketQty, setTicketQty] = useState('')

  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleImages = (e) => {
    const files = Array.from(e.target.files).slice(0, 4 - images.length)
    setImages(prev => [...prev, ...files])
    setPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))])
  }

  const removeImage = (i) => {
    setImages(prev => prev.filter((_, idx) => idx !== i))
    setPreviews(prev => prev.filter((_, idx) => idx !== i))
  }

  const addTicket = () => {
    const p = parseFloat(ticketPrice), q = parseInt(ticketQty)
    if (!p || !q || p <= 0 || q <= 0) return toast.error('Enter valid price and quantity')
    setTickets(prev => [...prev, new Ticket(p, q)])
    setTicketPrice('')
    setTicketQty('')
  }

  const handleSubmit = async () => {
    if (!form.name) return toast.error('Event name is required')
    if (!form.startDate || !form.startTime) return toast.error('Start date/time is required')
    if (!form.endDate || !form.endTime) return toast.error('End date/time is required')
    if (images.length === 0) return toast.error('Add at least one image')
    if (form.visibility === VISIBILITY.PUBLIC && form.payType === PAY_TYPES.PAID && tickets.length === 0) {
      return toast.error('Add at least one ticket tier')
    }

    setLoading(true)
    try {
      const eventId = uuidv4()
      const imageUrls = await storageService.uploadImages(images, `events/${eventId}`)
      const start = new Date(`${form.startDate}T${form.startTime}`)
      const end = new Date(`${form.endDate}T${form.endTime}`)

      await eventService.createEvent({
        eventId,
        budget: parseFloat(form.budget) || 0,
        name: form.name,
        category: form.category,
        description: form.description,
        imageUrls,
        start, end,
        tickets: form.payType === PAY_TYPES.PAID ? tickets : [],
        maxTicketsPerUser: form.payType === PAY_TYPES.PAID ? parseInt(form.maxTicketsPerUser) || null : null,
        payType: form.visibility === VISIBILITY.PUBLIC ? form.payType : PAY_TYPES.FREE,
        visibility: form.visibility
      })

      toast.success('Event created!')
      navigate('/events')
    } catch (err) {
      toast.error(err.message || 'Failed to create event')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"
  const labelCls = "block text-sm font-medium text-text-secondary mb-1.5"

  const steps = ['Photos', 'Details', form.visibility === VISIBILITY.PUBLIC ? 'Tickets' : null].filter(Boolean)

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Create Event</h1>

      {/* Step indicators */}
      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <button onClick={() => setStep(i)}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium cursor-pointer ${
                i <= step ? 'bg-[#5669FF] text-white' : 'bg-surface-tertiary text-text-secondary'
              }`}>{i + 1}</button>
            <span className={`text-sm ${i <= step ? 'text-text-primary font-medium' : 'text-text-secondary'}`}>{s}</span>
            {i < steps.length - 1 && <div className="w-8 h-px bg-border" />}
          </div>
        ))}
      </div>

      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8">
        {/* Step 0: Photos */}
        {step === 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-4">Event Photos</h2>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {previews.map((p, i) => (
                <div key={i} className="relative h-40 rounded-xl overflow-hidden">
                  <img src={p} alt="" className="w-full h-full object-cover" />
                  <button onClick={() => removeImage(i)}
                    className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center cursor-pointer">
                    <X size={14} />
                  </button>
                </div>
              ))}
              {images.length < 4 && (
                <button onClick={() => fileRef.current?.click()}
                  className="h-40 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-text-secondary hover:border-[#5669FF] hover:text-[#5669FF] cursor-pointer transition-colors">
                  <ImagePlus size={24} />
                  <span className="text-xs">Add Photo</span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleImages} className="hidden" />
            <p className="text-xs text-text-secondary">Up to 4 photos. First photo is the cover.</p>
          </div>
        )}

        {/* Step 1: Details */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold mb-2">Event Details</h2>
            <div><label className={labelCls}>Event Name *</label><input value={form.name} onChange={e => u('name', e.target.value)} className={inputCls} placeholder="My awesome event" /></div>
            <div><label className={labelCls}>Description</label><textarea value={form.description} onChange={e => u('description', e.target.value)} rows={4} className={inputCls} placeholder="Tell people about your event..." /></div>
            <div><label className={labelCls}>Category</label>
              <select value={form.category} onChange={e => u('category', e.target.value)} className={inputCls}>
                {EVENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={labelCls}>Start Date *</label><input type="date" value={form.startDate} onChange={e => u('startDate', e.target.value)} className={inputCls} /></div>
              <div><label className={labelCls}>Start Time *</label><input type="time" value={form.startTime} onChange={e => u('startTime', e.target.value)} className={inputCls} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={labelCls}>End Date *</label><input type="date" value={form.endDate} onChange={e => u('endDate', e.target.value)} className={inputCls} /></div>
              <div><label className={labelCls}>End Time *</label><input type="time" value={form.endTime} onChange={e => u('endTime', e.target.value)} className={inputCls} /></div>
            </div>
            <div><label className={labelCls}>Budget ($)</label><input type="number" value={form.budget} onChange={e => u('budget', e.target.value)} className={inputCls} placeholder="0.00" /></div>
            <div><label className={labelCls}>Event Visibility</label>
              <select value={form.visibility} onChange={e => u('visibility', e.target.value)} className={inputCls}>
                <option value={VISIBILITY.PRIVATE}>Private</option>
                <option value={VISIBILITY.PUBLIC}>Public</option>
              </select>
            </div>
          </div>
        )}

        {/* Step 2: Tickets (public only) */}
        {step === 2 && form.visibility === VISIBILITY.PUBLIC && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold mb-2">Ticket Configuration</h2>
            <div><label className={labelCls}>Ticket Type</label>
              <select value={form.payType} onChange={e => u('payType', e.target.value)} className={inputCls}>
                <option value={PAY_TYPES.FREE}>Free</option>
                <option value={PAY_TYPES.PAID}>Paid (USD)</option>
              </select>
            </div>
            {form.payType === PAY_TYPES.PAID && (
              <>
                <div><label className={labelCls}>Max Tickets Per User</label>
                  <input type="number" value={form.maxTicketsPerUser} onChange={e => u('maxTicketsPerUser', e.target.value)} className={inputCls} placeholder="e.g. 5" />
                </div>
                <div className="border border-border rounded-lg p-4">
                  <h3 className="text-sm font-medium mb-3">Add Ticket Tier</h3>
                  <div className="flex gap-3">
                    <input type="number" placeholder="Price ($)" value={ticketPrice} onChange={e => setTicketPrice(e.target.value)} className={`${inputCls} flex-1`} />
                    <input type="number" placeholder="Quantity" value={ticketQty} onChange={e => setTicketQty(e.target.value)} className={`${inputCls} flex-1`} />
                    <button onClick={addTicket} className="px-4 py-2 bg-[#5669FF] text-white rounded-lg hover:bg-primary-hover cursor-pointer"><Plus size={18} /></button>
                  </div>
                </div>
                {tickets.length > 0 && (
                  <div className="space-y-2">
                    {tickets.map((t, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-surface-secondary rounded-lg">
                        <span className="text-sm font-medium">${t.price} x {t.quantity} tickets</span>
                        <button onClick={() => setTickets(prev => prev.filter((_, idx) => idx !== i))}
                          className="text-danger hover:text-red-700 cursor-pointer"><Trash2 size={16} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3 mt-8">
          {step > 0 && (
            <button onClick={() => setStep(s => s - 1)}
              className="flex-1 py-3 border border-border rounded-lg font-medium hover:bg-surface-tertiary cursor-pointer">Back</button>
          )}
          {step < steps.length - 1 ? (
            <button onClick={() => setStep(s => s + 1)}
              className="flex-1 py-3 bg-[#5669FF] text-white rounded-lg font-medium hover:bg-primary-hover cursor-pointer">Next</button>
          ) : (
            <button onClick={handleSubmit} disabled={loading}
              className="flex-1 py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">
              {loading ? <span className="flex items-center justify-center gap-2"><Loader2 size={18} className="animate-spin" /> Creating...</span> : 'Create Event'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
