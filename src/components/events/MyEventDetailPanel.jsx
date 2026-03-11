import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { eventService, storageService } from '../../lib/services'
import { TaskModel, ExpenseModel } from '../../lib/models'
import ImageCarousel from '../common/ImageCarousel'
import Avatar from '../ui/Avatar'
import Modal from '../ui/Modal'
import { appHelper } from '../../lib/helpers/appHelper'
import {
  Calendar, MapPin, Edit, Plus, Trash2, Check, X,
  ChevronDown, ChevronUp, Users, DollarSign,
  ClipboardList, ImagePlus, Loader2, TicketIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function MyEventDetailPanel({ eventId, onClose }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [guests, setGuests] = useState([])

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
    if (!eventId) return
    setLoading(true)
    const unsub = eventService.onEventSnapshot(eventId, (e) => {
      setEvent(e)
      setLoading(false)
    })
    return unsub
  }, [eventId])

  useEffect(() => {
    if (!eventId) return
    const unsub = eventService.onGuestsSnapshot(eventId, setGuests)
    return unsub
  }, [eventId])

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

  if (!eventId) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-sm">
        <p>Select an event to view details</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="animate-spin text-[#5669FF]" size={24} />
      </div>
    )
  }

  if (!event) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-sm">
        Event not found
      </div>
    )
  }

  const isOwner = event.userId === user?.uid
  const editable = event.isEditable && isOwner
  const inputCls = "flex-1 px-3 py-1.5 text-[13px] rounded-lg border border-border bg-surface/60 text-text-primary focus:outline-none focus:ring-1 focus:ring-[#5669FF]/30 focus:border-[#5669FF]/50"

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <h3 className="text-sm font-semibold text-text-primary">Event Details</h3>
        {onClose && (
          <button onClick={onClose} className="text-text-muted hover:text-text-primary cursor-pointer">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        {/* Image carousel + edit */}
        <div className="relative">
          <ImageCarousel images={event.imageUrls} height="h-40" />
          {editable && (
            <label className="absolute bottom-2 right-2 px-2 py-1 bg-surface/90 rounded-lg text-[11px] font-medium cursor-pointer hover:bg-surface flex items-center gap-1 border border-border">
              <ImagePlus size={12} /> Edit
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
            </label>
          )}
        </div>

        <div className="p-4 space-y-4">
          {/* Title */}
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-lg font-bold text-text-primary leading-tight">{event.name}</h2>
            {editable && (
              <button onClick={() => { setEditModal('title'); setEditValue(event.name) }}
                className="text-text-muted hover:text-[#5669FF] cursor-pointer shrink-0 mt-0.5">
                <Edit size={14} />
              </button>
            )}
          </div>

          {/* Attendees */}
          {event.attendeeCount > 0 && (
            <div className="flex items-center gap-2">
              <Users size={14} className="text-[#5669FF]" />
              <span className="text-xs text-text-secondary">{event.attendeeCount} attending</span>
            </div>
          )}

          {/* Date/Time */}
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#5669FF]/10 flex items-center justify-center shrink-0 mt-0.5">
              <Calendar size={14} className="text-[#5669FF]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-text-primary">
                {event.start ? appHelper.formatDateTime(event.start) : 'No date'}
              </p>
              {event.end && (
                <p className="text-[11px] text-text-muted">Ends {appHelper.formatDateTime(event.end)}</p>
              )}
            </div>
            {editable && (
              <button onClick={() => {
                setEditModal('datetime')
                setEditValue(event.start?.toISOString?.()?.slice(0, 16) || '')
                setEditValue2(event.end?.toISOString?.()?.slice(0, 16) || '')
              }} className="text-text-muted hover:text-[#5669FF] cursor-pointer shrink-0">
                <Edit size={12} />
              </button>
            )}
          </div>

          {/* Venue */}
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#5669FF]/10 flex items-center justify-center shrink-0 mt-0.5">
              <MapPin size={14} className="text-[#5669FF]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-text-primary">
                {event.venueTitle || 'Venue Not Set'}
              </p>
              {event.fullAddress && (
                <p className="text-[11px] text-text-muted">{event.fullAddress}</p>
              )}
            </div>
            {editable && (
              <button onClick={() => navigate(`/marketplace/venues?eventId=${eventId}`)}
                className="text-[11px] text-[#5669FF] font-medium hover:underline cursor-pointer shrink-0">
                {event.venueId ? 'Change' : 'Set'}
              </button>
            )}
          </div>

          {/* Description */}
          <div className="border-t border-border pt-3">
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wide">About</h4>
              {editable && (
                <button onClick={() => { setEditModal('desc'); setEditValue(event.description || '') }}
                  className="text-text-muted hover:text-[#5669FF] cursor-pointer"><Edit size={12} /></button>
              )}
            </div>
            <p className="text-[13px] text-text-secondary whitespace-pre-wrap leading-relaxed">
              {event.description || 'No description'}
            </p>
          </div>

          {/* Tasks */}
          {isOwner && editable && (
            <div className="border-t border-border pt-3">
              <button onClick={() => setShowTasks(!showTasks)}
                className="flex items-center justify-between w-full cursor-pointer">
                <div className="flex items-center gap-1.5">
                  <ClipboardList size={14} className="text-[#5669FF]" />
                  <span className="text-[13px] font-semibold text-text-primary">Tasks</span>
                  <span className="text-[10px] text-text-muted">({event.completedTasks}/{event.tasks?.length || 0})</span>
                </div>
                {showTasks ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              {showTasks && (
                <div className="mt-2.5 space-y-1.5">
                  {event.tasks?.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 group">
                      <button onClick={() => toggleTask(i)}
                        className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer shrink-0 ${
                          t.isDone ? 'bg-[#26EF76] border-[#26EF76]' : 'border-border'
                        }`}>
                        {t.isDone && <Check size={10} className="text-white" />}
                      </button>
                      <span className={`text-[12px] flex-1 ${t.isDone ? 'line-through text-text-muted' : 'text-text-primary'}`}>{t.name}</span>
                      <button onClick={() => deleteTask(i)}
                        className="opacity-0 group-hover:opacity-100 text-red-400 cursor-pointer"><Trash2 size={12} /></button>
                    </div>
                  ))}
                  <div className="flex gap-1.5 mt-2">
                    <input value={newTask} onChange={e => setNewTask(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && addTask()}
                      placeholder="Add task..." className={inputCls} />
                    <button onClick={addTask}
                      className="px-2 py-1.5 bg-[#5669FF] text-white rounded-lg cursor-pointer"><Plus size={14} /></button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Budget & Expenses */}
          {isOwner && (
            <div className="border-t border-border pt-3">
              <button onClick={() => setShowExpenses(!showExpenses)}
                className="flex items-center justify-between w-full cursor-pointer">
                <div className="flex items-center gap-1.5">
                  <DollarSign size={14} className="text-[#5669FF]" />
                  <span className="text-[13px] font-semibold text-text-primary">Budget & Expenses</span>
                </div>
                {showExpenses ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              {showExpenses && (
                <div className="mt-2.5">
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="text-text-muted">Budget</span>
                    <span className="font-medium text-text-primary">{appHelper.formatCurrency(event.budget || 0)}</span>
                  </div>
                  <div className="flex justify-between text-[12px] mb-2">
                    <span className="text-text-muted">Total Spent</span>
                    <span className="font-medium text-text-primary">{appHelper.formatCurrency(event.totalExpenses)}</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-tertiary rounded-full mb-3">
                    <div className="h-full bg-gradient-to-r from-[#5669FF] to-[#9F03FF] rounded-full transition-all"
                      style={{ width: `${Math.min(event.budgetProgress * 100, 100)}%` }} />
                  </div>
                  <div className="space-y-1.5">
                    {event.expenses?.map((e, i) => (
                      <div key={i} className="flex items-center justify-between group">
                        <span className="text-[12px] text-text-primary">{e.name}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-medium text-text-primary">{appHelper.formatCurrency(e.amount)}</span>
                          {editable && (
                            <button onClick={() => deleteExpense(i)}
                              className="opacity-0 group-hover:opacity-100 text-red-400 cursor-pointer"><Trash2 size={12} /></button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {editable && (
                    <div className="flex gap-1.5 mt-2">
                      <input value={newExpName} onChange={e => setNewExpName(e.target.value)}
                        placeholder="Expense name" className={inputCls} />
                      <input type="number" value={newExpAmt} onChange={e => setNewExpAmt(e.target.value)}
                        placeholder="$0" className={`${inputCls} !flex-none w-16`} />
                      <button onClick={addExpense}
                        className="px-2 py-1.5 bg-[#5669FF] text-white rounded-lg cursor-pointer"><Plus size={14} /></button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Guests (Private) or Ticket Sales (Public) */}
          <div className="border-t border-border pt-3">
            {event.isPublic ? (
              <div>
                <div className="flex items-center gap-1.5 mb-2.5">
                  <TicketIcon size={14} className="text-[#5669FF]" />
                  <span className="text-[13px] font-semibold text-text-primary">Ticket Sales</span>
                </div>
                {event.tickets?.length > 0 ? event.tickets.map((t, i) => (
                  <div key={i} className="flex justify-between items-center p-2 bg-surface-secondary rounded-lg mb-1.5 text-[12px]">
                    <span className="text-text-primary">${t.price} ticket</span>
                    <span className="text-text-muted">{t.quantity} available</span>
                  </div>
                )) : (
                  <p className="text-[12px] text-text-muted">Free event — no tickets</p>
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Users size={14} className="text-[#5669FF]" />
                    <span className="text-[13px] font-semibold text-text-primary">Guests ({guests.length})</span>
                  </div>
                  {editable && (
                    <button onClick={() => navigate(`/contacts?select=true&eventId=${eventId}`)}
                      className="text-[11px] text-[#5669FF] font-medium hover:underline cursor-pointer">Invite</button>
                  )}
                </div>
                {guests.length === 0 ? (
                  <p className="text-[12px] text-text-muted">No guests invited yet</p>
                ) : (
                  <div className="space-y-1.5">
                    {guests.map(g => (
                      <div key={g.id} className="flex items-center gap-2 p-1.5">
                        <Avatar name={g.fullName} src={g.avatarUrl} size="sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-medium text-text-primary truncate">{g.fullName}</p>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                          g.attendingStatus === 'Attending' ? 'bg-green-500/15 text-green-400' :
                          g.attendingStatus === 'Not Attending' ? 'bg-red-500/15 text-red-400' :
                          'bg-yellow-500/15 text-yellow-400'
                        }`}>{g.attendingStatus}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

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
            <label className="block text-[12px] text-text-muted mb-1">Start</label>
            <input type="datetime-local" value={editValue} onChange={e => setEditValue(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-surface/60 text-text-primary focus:outline-none focus:ring-1 focus:ring-[#5669FF]/30" />
          </div>
          <div>
            <label className="block text-[12px] text-text-muted mb-1">End</label>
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
    </div>
  )
}