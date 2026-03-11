import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { eventService, storageService } from '../../lib/services'
import { TaskModel, ExpenseModel } from '../../lib/models'
import { AttendeeAvatars } from './EventCard'
import ImageCarousel from '../common/ImageCarousel'
import Modal from '../ui/Modal'
import { appHelper } from '../../lib/helpers/appHelper'
import {
  Calendar, MapPin, Edit, Plus, Trash2, Check, X,
  ChevronDown, ChevronUp, DollarSign, ImagePlus,
  ClipboardList, Loader2, TicketIcon, Users,
  Video, VideoOff,
} from 'lucide-react'
import { collection, query, where, limit, getDocs } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import toast from 'react-hot-toast'

/* ─── Attendees Bottom Sheet ─── */
function AttendeesSheet({ isOpen, onClose, eventId }) {
  const [attendees, setAttendees] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isOpen || !eventId) return
    setLoading(true)
    const load = async () => {
      try {
        const q = query(
          collection(db, 'events', eventId, 'invitations'),
          where('attending_status', '==', 'Attending')
        )
        const snap = await getDocs(q)
        setAttendees(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }
    load()
  }, [isOpen, eventId])

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="All Attendees" size="sm">
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#5669FF]" size={24} /></div>
      ) : attendees.length === 0 ? (
        <p className="text-center text-text-muted text-sm py-8">No attendees yet</p>
      ) : (
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {attendees.map(a => (
            <div key={a.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-secondary">
              <div className="w-8 h-8 rounded-full bg-[#5669FF]/20 flex items-center justify-center text-xs font-bold text-[#5669FF]">
                {(a.first_name?.[0] || '?').toUpperCase()}
              </div>
              <span className="text-sm font-medium text-text-primary">{a.first_name} {a.last_name}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}

/* ─── Main Dialog ─── */
export default function MyEventDetailDialog({ isOpen, onClose, eventId }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [guests, setGuests] = useState([])
  const [hasVideo, setHasVideo] = useState(false)
  const [showAttendees, setShowAttendees] = useState(false)

  // Ticket sales
  const [ticketSales, setTicketSales] = useState(null)

  // Edit modals
  const [editModal, setEditModal] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [editValue2, setEditValue2] = useState('')
  const [saving, setSaving] = useState(false)

  // Collapsible sections
  const [showTasks, setShowTasks] = useState(true)
  const [showExpenses, setShowExpenses] = useState(true)

  // New task/expense inputs
  const [newTask, setNewTask] = useState('')
  const [newExpName, setNewExpName] = useState('')
  const [newExpAmt, setNewExpAmt] = useState('')

  useEffect(() => {
    if (!isOpen || !eventId) return
    setLoading(true)
    setHasVideo(false)
    setTicketSales(null)

    const unsub = eventService.onEventSnapshot(eventId, async (e) => {
      setEvent(e)
      setLoading(false)

      // Check for attached videos
      try {
        const vq = query(
          collection(db, 'videos'),
          where('event_id', '==', eventId),
          limit(1)
        )
        const snap = await getDocs(vq)
        setHasVideo(!snap.empty)
      } catch { /* ignore */ }

      // Load ticket sales for public paid events
      if (e?.isPublic && e?.isPaid) {
        try {
          const sales = await eventService.getTicketSales(eventId, e.tickets)
          setTicketSales(sales)
        } catch { /* ignore */ }
      }
    })
    return unsub
  }, [isOpen, eventId])

  // Guest listener for private events
  useEffect(() => {
    if (!isOpen || !eventId) return
    const unsub = eventService.onGuestsSnapshot(eventId, setGuests)
    return unsub
  }, [isOpen, eventId])

  const saveField = async (field, value) => {
    setSaving(true)
    try {
      await eventService.updateEventField(eventId, field, value)
      toast.success('Updated!')
      setEditModal(null)
    } catch (err) { toast.error(err.message || 'Failed') }
    finally { setSaving(false) }
  }

  const addTask = async () => {
    if (!newTask.trim()) return
    await eventService.addTask(eventId, new TaskModel({ name: newTask.trim(), is_done: false }))
    setNewTask('')
  }

  const toggleTask = async (idx) => {
    const updated = [...event.tasks]
    updated[idx] = new TaskModel({ name: updated[idx].name, is_done: !updated[idx].isDone })
    await eventService.updateTasks(eventId, updated)
  }

  const deleteTask = async (idx) => {
    const updated = event.tasks.filter((_, i) => i !== idx)
    await eventService.updateTasks(eventId, updated)
  }

  const addExpense = async () => {
    const amt = parseFloat(newExpAmt)
    if (!newExpName.trim() || !amt) return
    await eventService.addExpense(eventId, new ExpenseModel({ name: newExpName.trim(), amount: amt }))
    setNewExpName('')
    setNewExpAmt('')
  }

  const deleteExpense = async (idx) => {
    const updated = event.expenses.filter((_, i) => i !== idx)
    await eventService.updateExpenses(eventId, updated)
  }

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return
    try {
      const urls = await storageService.uploadImages(files, `events/${eventId}`)
      const newUrls = [...(event.imageUrls || []), ...urls].slice(0, 4)
      await eventService.updateEventField(eventId, 'image_urls', newUrls)
      toast.success('Images updated!')
    } catch { toast.error('Upload failed') }
  }

  if (!isOpen) return null

  const isOwner = event?.userId === user?.uid
  const editable = event?.isEditable && isOwner
  const inputCls = "flex-1 px-3 py-2 text-sm rounded-lg border border-border bg-surface/60 text-text-primary focus:outline-none focus:ring-1 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50"

  // Compute ticket totals
  const totalTickets = event?.tickets?.reduce((s, t) => s + t.quantity, 0) || 0

  // Guest stats
  const guestStats = {
    total: guests.length,
    attending: guests.filter(g => g.attendingStatus === 'Attending').length,
    pending: guests.filter(g => g.attendingStatus === 'Pending').length,
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/60" onClick={onClose} />
        <div className="relative bg-surface rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
          {/* Close button */}
          <button onClick={onClose}
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center cursor-pointer backdrop-blur-sm">
            <X size={16} />
          </button>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-[#5669FF]" size={32} />
            </div>
          ) : !event ? (
            <div className="text-center py-20 text-text-muted">Event not found</div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {/* Image — 1.7x taller + edit button */}
              <div className="relative">
                <ImageCarousel images={event.imageUrls} height="h-[380px]" />
                {editable && (
                  <label className="absolute bottom-3 right-3 px-3 py-1.5 bg-surface/90 rounded-xl text-[13px] font-medium cursor-pointer hover:bg-surface flex items-center gap-1.5 border border-border backdrop-blur-sm">
                    <ImagePlus size={14} /> Edit
                    <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                  </label>
                )}
              </div>

              <div className="p-6 space-y-5">
                {/* Event Title + edit */}
                <div className="flex items-start justify-between gap-3">
                  <h1 className="text-2xl font-bold text-text-primary leading-tight">{event.name}</h1>
                  {editable && (
                    <button onClick={() => { setEditModal('title'); setEditValue(event.name) }}
                      className="text-text-muted hover:text-[#5669FF] cursor-pointer shrink-0 mt-1">
                      <Edit size={16} />
                    </button>
                  )}
                </div>

                {/* Attendees widget with View All */}
                <AttendeeAvatars
                  recentAttendees={event.recentAttendees}
                  attendeeCount={event.attendeeCount}
                  avatarSize={30}
                  onViewAll={() => setShowAttendees(true)}
                />

                {/* Date/Time + edit */}
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#5669FF]/10 flex items-center justify-center shrink-0">
                    <Calendar size={18} className="text-[#5669FF]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-medium text-text-primary">
                      {event.start ? appHelper.formatDateTime(event.start) : 'No date'}
                    </p>
                    {event.end && (
                      <p className="text-[13px] text-text-muted mt-0.5">
                        Ends {appHelper.formatDateTime(event.end)}
                      </p>
                    )}
                  </div>
                  {editable && (
                    <button onClick={() => {
                      setEditModal('datetime')
                      setEditValue(event.start?.toISOString?.()?.slice(0, 16) || '')
                      setEditValue2(event.end?.toISOString?.()?.slice(0, 16) || '')
                    }} className="text-text-muted hover:text-[#5669FF] cursor-pointer shrink-0">
                      <Edit size={14} />
                    </button>
                  )}
                </div>

                {/* Venue + edit */}
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#5669FF]/10 flex items-center justify-center shrink-0">
                    <MapPin size={18} className="text-[#5669FF]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-medium text-text-primary">
                      {event.venueTitle || 'Venue Not Set'}
                    </p>
                    {event.fullAddress && event.fullAddress !== event.venueTitle && (
                      <p className="text-[13px] text-text-muted mt-0.5">{event.fullAddress}</p>
                    )}
                  </div>
                  {editable && (
                    <button onClick={() => navigate(`/marketplace/venues?eventId=${eventId}`)}
                      className="text-[13px] text-[#5669FF] font-medium hover:underline cursor-pointer shrink-0">
                      {event.venueId ? 'Change' : 'Set'}
                    </button>
                  )}
                </div>

                {/* Description + edit */}
                <div className="border-t border-border pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wide">About This Event</h3>
                    {editable && (
                      <button onClick={() => { setEditModal('desc'); setEditValue(event.description || '') }}
                        className="text-text-muted hover:text-[#5669FF] cursor-pointer"><Edit size={14} /></button>
                    )}
                  </div>
                  <p className="text-[15px] text-text-secondary whitespace-pre-wrap leading-relaxed">
                    {event.description || 'No description'}
                  </p>
                </div>

                {/* Attached Video */}
                <div className="flex items-center gap-2.5 py-2">
                  {hasVideo ? (
                    <>
                      <Video size={18} className="text-green-400" />
                      <span className="text-sm font-medium text-green-400">Attached Video</span>
                    </>
                  ) : (
                    <>
                      <VideoOff size={18} className="text-text-muted" />
                      <span className="text-sm text-text-muted">No video attached</span>
                    </>
                  )}
                </div>

                {/* ── Tasks ── */}
                {isOwner && editable && (
                  <div className="rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4">
                    <button onClick={() => setShowTasks(!showTasks)}
                      className="flex items-center justify-between w-full cursor-pointer">
                      <div className="flex items-center gap-2">
                        <ClipboardList size={16} className="text-[#5669FF]" />
                        <span className="text-[15px] font-semibold text-text-primary">Tasks</span>
                        <span className="text-xs text-text-muted">({event.completedTasks}/{event.tasks?.length || 0})</span>
                      </div>
                      {showTasks ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    {showTasks && (
                      <div className="mt-3 space-y-2">
                        {[...(event.tasks || [])].sort((a, b) => a.isDone - b.isDone).map((t, i) => {
                          const origIdx = event.tasks.indexOf(t)
                          return (
                            <div key={i} className="flex items-center gap-2.5 group">
                              <button onClick={() => toggleTask(origIdx)}
                                className={`w-5 h-5 rounded border-2 flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                                  t.isDone ? 'bg-[#26EF76] border-[#26EF76]' : 'border-border hover:border-[#5669FF]'
                                }`}>
                                {t.isDone && <Check size={12} className="text-white" />}
                              </button>
                              <span className={`text-sm flex-1 ${t.isDone ? 'line-through text-text-muted' : 'text-text-primary'}`}>{t.name}</span>
                              <button onClick={() => deleteTask(origIdx)}
                                className="opacity-0 group-hover:opacity-100 text-red-400 cursor-pointer transition-opacity"><Trash2 size={14} /></button>
                            </div>
                          )
                        })}
                        <div className="flex gap-2 mt-3">
                          <input value={newTask} onChange={e => setNewTask(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && addTask()}
                            placeholder="Add task..." className={inputCls} />
                          <button onClick={addTask}
                            className="px-3 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer hover:bg-[#4558E0] transition-colors">
                            <Plus size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Expenses ── */}
                {isOwner && (
                  <div className="rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4">
                    <button onClick={() => setShowExpenses(!showExpenses)}
                      className="flex items-center justify-between w-full cursor-pointer">
                      <div className="flex items-center gap-2">
                        <DollarSign size={16} className="text-[#5669FF]" />
                        <span className="text-[15px] font-semibold text-text-primary">Expenses</span>
                      </div>
                      {showExpenses ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    {showExpenses && (
                      <div className="mt-3">
                        {/* Progress bar */}
                        <div className="w-full h-2 bg-[#1E2B5E] rounded-full mb-2">
                          <div className="h-full bg-[#5669FF] rounded-full transition-all"
                            style={{ width: `${Math.min(event.budgetProgress, 100)}%` }} />
                        </div>
                        <div className="flex justify-between text-sm mb-4">
                          <span className="text-text-primary font-medium">${appHelper.formatDouble(event.totalExpenses)}</span>
                          <span className="text-text-muted">${appHelper.formatDouble(event.budget || 0)}</span>
                        </div>

                        {/* Expense items */}
                        <div className="space-y-2">
                          {event.expenses?.map((exp, i) => (
                            <div key={i} className="flex items-center justify-between group">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-[#5669FF]">${appHelper.formatDouble(exp.amount)}</span>
                                <span className="text-sm text-text-primary">{exp.name}</span>
                              </div>
                              {editable && (
                                <button onClick={() => deleteExpense(i)}
                                  className="opacity-0 group-hover:opacity-100 text-red-400 cursor-pointer transition-opacity"><Trash2 size={14} /></button>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Add expense */}
                        {editable && (
                          <div className="flex gap-2 mt-3">
                            <input value={newExpName} onChange={e => setNewExpName(e.target.value)}
                              placeholder="Expense name" className={inputCls} />
                            <div className="relative flex-none w-24">
                              <DollarSign size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
                              <input type="number" value={newExpAmt} onChange={e => setNewExpAmt(e.target.value)}
                                placeholder="0" className={`${inputCls} !flex-none w-full pl-7`} />
                            </div>
                            <button onClick={addExpense}
                              className="px-3 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer hover:bg-[#4558E0] transition-colors">
                              <Plus size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ── Ticket Sales (Public Events) ── */}
                {event.isPublic && event.isPaid && (
                  <div className="rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <TicketIcon size={16} className="text-[#5669FF]" />
                      <span className="text-[15px] font-semibold text-text-primary">Ticket Sales</span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-2 bg-[#1E2B5E] rounded-full mb-2">
                      <div className="h-full bg-[#5669FF] rounded-full transition-all"
                        style={{ width: `${totalTickets > 0 ? Math.min(((ticketSales?.totalSold || 0) / totalTickets) * 100, 100) : 0}%` }} />
                    </div>
                    <div className="flex justify-between text-sm mb-4">
                      <span className="text-text-primary font-medium">{ticketSales?.totalSold || 0} sold</span>
                      <span className="text-text-muted">{totalTickets} total</span>
                    </div>

                    {/* Per-tier breakdown */}
                    <div className="border-t border-white/[0.08] pt-3 space-y-2">
                      {event.tickets.map((t, i) => {
                        const sold = ticketSales?.soldByTier?.[i.toString()] || 0
                        return (
                          <div key={i} className="flex items-center justify-between text-sm">
                            <span className="text-text-primary">
                              {appHelper.priceToStringByType(t.price * 100, event.payType)}
                            </span>
                            <span className="text-text-muted">{sold} / {t.quantity}</span>
                          </div>
                        )
                      })}
                    </div>

                    {/* Revenue */}
                    <div className="border-t border-white/[0.08] pt-3 mt-3">
                      <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2">Revenue</h4>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-text-secondary">Fiat</span>
                          <span className="text-text-primary font-medium">${(ticketSales?.totalFiat || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-text-secondary">USDC</span>
                          <span className="text-text-primary font-medium">{(ticketSales?.totalUSDC || 0).toFixed(2)} USDC</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Free public event — no ticket sales ── */}
                {event.isPublic && !event.isPaid && (
                  <div className="rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4">
                    <div className="flex items-center gap-2">
                      <TicketIcon size={16} className="text-[#5669FF]" />
                      <span className="text-[15px] font-semibold text-text-primary">Ticket Sales</span>
                    </div>
                    <p className="text-sm text-text-muted mt-2">Free event — no tickets</p>
                  </div>
                )}

                {/* ── Invitations (Private Events) ── */}
                {!event.isPublic && (
                  <div className="rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Users size={16} className="text-[#5669FF]" />
                        <span className="text-[15px] font-semibold text-text-primary">Invitations</span>
                      </div>
                      {editable && (
                        <button
                          onClick={() => navigate(`/contacts?select=true&eventId=${eventId}`)}
                          className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-semibold text-[#5669FF] border border-[#5669FF]/30 hover:bg-[#5669FF]/5 cursor-pointer transition-colors"
                        >
                          Manage →
                        </button>
                      )}
                    </div>

                    {/* Stats pills */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-[#5669FF]/[0.08] border border-[#5669FF]/[0.15] p-3 text-center">
                        <p className="text-xl font-bold text-[#5669FF]">{guestStats.total}</p>
                        <p className="text-[11px] text-text-muted mt-0.5">Total</p>
                      </div>
                      <div className="rounded-xl bg-[#26EF76]/[0.08] border border-[#26EF76]/[0.15] p-3 text-center">
                        <p className="text-xl font-bold text-[#26EF76]">{guestStats.attending}</p>
                        <p className="text-[11px] text-text-muted mt-0.5">Attending</p>
                      </div>
                      <div className="rounded-xl bg-[#FFBB33]/[0.08] border border-[#FFBB33]/[0.15] p-3 text-center">
                        <p className="text-xl font-bold text-[#FFBB33]">{guestStats.pending}</p>
                        <p className="text-[11px] text-text-muted mt-0.5">Pending</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sub-modals */}
      <AttendeesSheet isOpen={showAttendees} onClose={() => setShowAttendees(false)} eventId={eventId} />

      {/* Edit Modals */}
      <Modal isOpen={editModal === 'title'} onClose={() => setEditModal(null)} title="Edit Title" size="sm">
        <input value={editValue} onChange={e => setEditValue(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg border border-border bg-surface/60 text-text-primary mb-4 focus:outline-none focus:ring-1 focus:ring-[#5669FF]/30" />
        <div className="flex gap-3">
          <button onClick={() => setEditModal(null)} className="flex-1 py-2 border border-border rounded-lg cursor-pointer text-text-secondary text-sm">Cancel</button>
          <button onClick={() => saveField('name', editValue)} disabled={saving}
            className="flex-1 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer disabled:opacity-50 text-sm">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={editModal === 'desc'} onClose={() => setEditModal(null)} title="Edit Description" size="sm">
        <textarea value={editValue} onChange={e => setEditValue(e.target.value)} rows={4}
          className="w-full px-4 py-2.5 rounded-lg border border-border bg-surface/60 text-text-primary mb-4 focus:outline-none focus:ring-1 focus:ring-[#5669FF]/30" />
        <div className="flex gap-3">
          <button onClick={() => setEditModal(null)} className="flex-1 py-2 border border-border rounded-lg cursor-pointer text-text-secondary text-sm">Cancel</button>
          <button onClick={() => saveField('description', editValue)} disabled={saving}
            className="flex-1 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer disabled:opacity-50 text-sm">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={editModal === 'datetime'} onClose={() => setEditModal(null)} title="Edit Date & Time" size="sm">
        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-[13px] text-text-muted mb-1">Start</label>
            <input type="datetime-local" value={editValue} onChange={e => setEditValue(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-surface/60 text-text-primary focus:outline-none focus:ring-1 focus:ring-[#5669FF]/30" />
          </div>
          <div>
            <label className="block text-[13px] text-text-muted mb-1">End</label>
            <input type="datetime-local" value={editValue2} onChange={e => setEditValue2(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-surface/60 text-text-primary focus:outline-none focus:ring-1 focus:ring-[#5669FF]/30" />
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setEditModal(null)} className="flex-1 py-2 border border-border rounded-lg cursor-pointer text-text-secondary text-sm">Cancel</button>
          <button onClick={() => {
            eventService.updateEventDateTime(eventId, new Date(editValue), new Date(editValue2))
              .then(() => { toast.success('Updated!'); setEditModal(null) })
              .catch(() => toast.error('Failed'))
          }} disabled={saving}
            className="flex-1 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer disabled:opacity-50 text-sm">Save</button>
        </div>
      </Modal>
    </>
  )
}