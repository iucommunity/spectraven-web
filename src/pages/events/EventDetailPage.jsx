import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { eventService, storageService } from '../../lib/services'
import { TaskModel, ExpenseModel } from '../../lib/models'
import ImageCarousel from '../../components/common/ImageCarousel'
import Modal from '../../components/ui/Modal'
import Avatar from '../../components/ui/Avatar'
import { appHelper } from '../../lib/helpers/appHelper'
import {
  Calendar, MapPin, Edit, Plus, Trash2, Check, X, ChevronDown, ChevronUp,
  Users, DollarSign, ClipboardList, ImagePlus, Loader2, TicketIcon
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function EventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [guests, setGuests] = useState([])

  // Edit modals
  const [editModal, setEditModal] = useState(null) // 'title','desc','datetime'
  const [editValue, setEditValue] = useState('')
  const [editValue2, setEditValue2] = useState('')
  const [saving, setSaving] = useState(false)

  // Task/Expense
  const [showTasks, setShowTasks] = useState(true)
  const [showExpenses, setShowExpenses] = useState(true)
  const [newTask, setNewTask] = useState('')
  const [newExpName, setNewExpName] = useState('')
  const [newExpAmt, setNewExpAmt] = useState('')

  // Venue modal
  const [showVenueModal, setShowVenueModal] = useState(false)

  useEffect(() => {
    if (!id) return
    const unsub = eventService.onEventSnapshot(id, (e) => {
      setEvent(e)
      setLoading(false)
    })
    return unsub
  }, [id])

  useEffect(() => {
    if (!id) return
    const unsub = eventService.onGuestsSnapshot(id, setGuests)
    return unsub
  }, [id])

  const saveField = async (field, value) => {
    setSaving(true)
    try {
      await eventService.updateEventField(id, field, value)
      toast.success('Updated!')
      setEditModal(null)
    } catch (err) { toast.error(err.message || 'Failed') }
    finally { setSaving(false) }
  }

  const addTask = async () => {
    if (!newTask.trim()) return
    await eventService.addTask(id, new TaskModel(newTask.trim(), false))
    setNewTask('')
  }

  const toggleTask = async (idx) => {
    const updated = [...event.tasks]
    updated[idx] = new TaskModel(updated[idx].name, !updated[idx].isDone)
    await eventService.updateTasks(id, updated)
  }

  const deleteTask = async (idx) => {
    const updated = event.tasks.filter((_, i) => i !== idx)
    await eventService.updateTasks(id, updated)
  }

  const addExpense = async () => {
    const amt = parseFloat(newExpAmt)
    if (!newExpName.trim() || !amt) return
    await eventService.addExpense(id, new ExpenseModel(newExpName.trim(), amt))
    setNewExpName('')
    setNewExpAmt('')
  }

  const deleteExpense = async (idx) => {
    const updated = event.expenses.filter((_, i) => i !== idx)
    await eventService.updateExpenses(id, updated)
  }

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return
    try {
      const urls = await storageService.uploadImages(files, `events/${id}`)
      const newUrls = [...(event.imageUrls || []), ...urls].slice(0, 4)
      await eventService.updateEventField(id, 'image_urls', newUrls)
      toast.success('Images updated!')
    } catch (err) { toast.error('Upload failed') }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
  if (!event) return <div className="text-center py-20 text-text-secondary">Event not found</div>

  const isOwner = event.userId === user?.uid
  const editable = event.isEditable && isOwner

  return (
    <div className="max-w-3xl mx-auto">
      {/* Images */}
      <div className="relative mb-6">
        <ImageCarousel images={event.imageUrls} height="h-72" />
        {editable && (
          <label className="absolute bottom-3 right-3 px-3 py-1.5 bg-surface/90 rounded-lg text-sm font-medium cursor-pointer hover:bg-surface flex items-center gap-1.5">
            <ImagePlus size={16} /> Edit Photos
            <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
          </label>
        )}
      </div>

      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        {/* Title */}
        <div className="flex items-start justify-between mb-4">
          <h1 className="text-2xl font-bold">{event.name}</h1>
          {editable && (
            <button onClick={() => { setEditModal('title'); setEditValue(event.name) }}
              className="text-text-secondary hover:text-[#5669FF] cursor-pointer"><Edit size={18} /></button>
          )}
        </div>

        {/* Date/Time */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center"><Calendar size={18} className="text-[#5669FF]" /></div>
          <div>
            <p className="text-sm font-medium">{event.start ? appHelper.formatDateTime(event.start) : 'No date'}</p>
            <p className="text-xs text-text-secondary">{event.end ? `Ends ${appHelper.formatDateTime(event.end)}` : ''}</p>
          </div>
          {editable && (
            <button onClick={() => { setEditModal('datetime'); setEditValue(event.start?.toISOString?.()?.slice(0, 16) || ''); setEditValue2(event.end?.toISOString?.()?.slice(0, 16) || '') }}
              className="ml-auto text-text-secondary hover:text-[#5669FF] cursor-pointer"><Edit size={16} /></button>
          )}
        </div>

        {/* Venue */}
        <div className="flex items-center gap-2 mb-4">
          <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center"><MapPin size={18} className="text-[#5669FF]" /></div>
          <p className="text-sm">{event.venueTitle || event.fullAddress || 'No venue set'}</p>
          {editable && (
            <button onClick={() => navigate(`/marketplace/venues?eventId=${id}`)}
              className="ml-auto text-xs text-[#5669FF] font-medium hover:underline cursor-pointer">
              {event.venueId ? 'Change' : 'Set Venue'}
            </button>
          )}
        </div>

        {/* Description */}
        <div className="border-t border-border pt-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-text-secondary uppercase">About</h3>
            {editable && (
              <button onClick={() => { setEditModal('desc'); setEditValue(event.description || '') }}
                className="text-text-secondary hover:text-[#5669FF] cursor-pointer"><Edit size={16} /></button>
            )}
          </div>
          <p className="text-sm text-text-secondary whitespace-pre-wrap">{event.description || 'No description'}</p>
        </div>
      </div>

      {/* Tasks */}
      {isOwner && (
        <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
          <button onClick={() => setShowTasks(!showTasks)} className="flex items-center justify-between w-full cursor-pointer">
            <div className="flex items-center gap-2">
              <ClipboardList size={18} className="text-[#5669FF]" />
              <h3 className="font-semibold">Tasks</h3>
              <span className="text-xs text-text-secondary">({event.completedTasks}/{event.tasks?.length || 0})</span>
            </div>
            {showTasks ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          {showTasks && (
            <div className="mt-4 space-y-2">
              {event.tasks?.map((t, i) => (
                <div key={i} className="flex items-center gap-3 group">
                  <button onClick={() => toggleTask(i)}
                    className={`w-5 h-5 rounded border flex items-center justify-center cursor-pointer ${t.isDone ? 'bg-[#26EF76] border-[#26EF76]' : 'border-border'}`}>
                    {t.isDone && <Check size={12} className="text-white" />}
                  </button>
                  <span className={`text-sm flex-1 ${t.isDone ? 'line-through text-text-muted' : ''}`}>{t.name}</span>
                  <button onClick={() => deleteTask(i)} className="opacity-0 group-hover:opacity-100 text-danger cursor-pointer"><Trash2 size={14} /></button>
                </div>
              ))}
              {editable && (
                <div className="flex gap-2 mt-3">
                  <input value={newTask} onChange={e => setNewTask(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTask()}
                    placeholder="Add task..." className="flex-1 px-3 py-2 text-sm rounded-lg border border-border focus:outline-none focus:border-[#5669FF]" />
                  <button onClick={addTask} className="px-3 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer"><Plus size={16} /></button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Budget & Expenses */}
      {isOwner && (
        <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
          <button onClick={() => setShowExpenses(!showExpenses)} className="flex items-center justify-between w-full cursor-pointer">
            <div className="flex items-center gap-2">
              <DollarSign size={18} className="text-[#5669FF]" />
              <h3 className="font-semibold">Budget & Expenses</h3>
            </div>
            {showExpenses ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          {showExpenses && (
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-text-secondary">Budget</span>
                <span className="font-medium">{appHelper.formatCurrency(event.budget || 0)}</span>
              </div>
              <div className="flex justify-between text-sm mb-3">
                <span className="text-text-secondary">Total Spent</span>
                <span className="font-medium">{appHelper.formatCurrency(event.totalExpenses)}</span>
              </div>
              <div className="w-full h-2 bg-surface-tertiary rounded-full mb-4">
                <div className="h-full bg-gradient-to-r from-[#5669FF] to-[#9F03FF] rounded-full transition-all"
                  style={{ width: `${Math.min(event.budgetProgress * 100, 100)}%` }} />
              </div>
              <div className="space-y-2">
                {event.expenses?.map((e, i) => (
                  <div key={i} className="flex items-center justify-between group">
                    <span className="text-sm">{e.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{appHelper.formatCurrency(e.amount)}</span>
                      {editable && <button onClick={() => deleteExpense(i)} className="opacity-0 group-hover:opacity-100 text-danger cursor-pointer"><Trash2 size={14} /></button>}
                    </div>
                  </div>
                ))}
              </div>
              {editable && (
                <div className="flex gap-2 mt-3">
                  <input value={newExpName} onChange={e => setNewExpName(e.target.value)} placeholder="Expense name"
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-border focus:outline-none focus:border-[#5669FF]" />
                  <input type="number" value={newExpAmt} onChange={e => setNewExpAmt(e.target.value)} placeholder="$0"
                    className="w-24 px-3 py-2 text-sm rounded-lg border border-border focus:outline-none focus:border-[#5669FF]" />
                  <button onClick={addExpense} className="px-3 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer"><Plus size={16} /></button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Guests (Private) or Ticket Sales (Public) */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        {event.isPublic ? (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <TicketIcon size={18} className="text-[#5669FF]" />
              <h3 className="font-semibold">Ticket Sales</h3>
            </div>
            {event.tickets?.map((t, i) => (
              <div key={i} className="flex justify-between items-center p-3 bg-surface-secondary rounded-lg mb-2">
                <span className="text-sm">${t.price} ticket</span>
                <span className="text-sm text-text-secondary">{t.quantity} available</span>
              </div>
            ))}
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-[#5669FF]" />
                <h3 className="font-semibold">Guests ({guests.length})</h3>
              </div>
              {editable && (
                <button onClick={() => navigate(`/contacts?select=true&eventId=${id}`)}
                  className="text-sm text-[#5669FF] font-medium hover:underline cursor-pointer">Invite</button>
              )}
            </div>
            {guests.length === 0 ? (
              <p className="text-sm text-text-secondary">No guests invited yet</p>
            ) : (
              <div className="space-y-2">
                {guests.map(g => (
                  <div key={g.id} className="flex items-center gap-3 p-2">
                    <Avatar name={g.fullName} src={g.avatarUrl} size="sm" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{g.fullName}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      g.attendingStatus === 'Attending' ? 'bg-green-100 text-green-700' :
                      g.attendingStatus === 'Not Attending' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{g.attendingStatus}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Modals */}
      <Modal isOpen={editModal === 'title'} onClose={() => setEditModal(null)} title="Edit Title">
        <input value={editValue} onChange={e => setEditValue(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg border border-border mb-4 focus:outline-none focus:border-[#5669FF]" />
        <div className="flex gap-3">
          <button onClick={() => setEditModal(null)} className="flex-1 py-2 border border-border rounded-lg cursor-pointer">Cancel</button>
          <button onClick={() => saveField('name', editValue)} disabled={saving}
            className="flex-1 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={editModal === 'desc'} onClose={() => setEditModal(null)} title="Edit Description">
        <textarea value={editValue} onChange={e => setEditValue(e.target.value)} rows={5}
          className="w-full px-4 py-2.5 rounded-lg border border-border mb-4 focus:outline-none focus:border-[#5669FF]" />
        <div className="flex gap-3">
          <button onClick={() => setEditModal(null)} className="flex-1 py-2 border border-border rounded-lg cursor-pointer">Cancel</button>
          <button onClick={() => saveField('description', editValue)} disabled={saving}
            className="flex-1 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={editModal === 'datetime'} onClose={() => setEditModal(null)} title="Edit Date & Time">
        <div className="space-y-3 mb-4">
          <div><label className="block text-sm text-text-secondary mb-1">Start</label>
            <input type="datetime-local" value={editValue} onChange={e => setEditValue(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-border focus:outline-none focus:border-[#5669FF]" /></div>
          <div><label className="block text-sm text-text-secondary mb-1">End</label>
            <input type="datetime-local" value={editValue2} onChange={e => setEditValue2(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-border focus:outline-none focus:border-[#5669FF]" /></div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setEditModal(null)} className="flex-1 py-2 border border-border rounded-lg cursor-pointer">Cancel</button>
          <button onClick={() => { eventService.updateEventDateTime(id, new Date(editValue), new Date(editValue2)).then(() => { toast.success('Updated!'); setEditModal(null) }).catch(() => toast.error('Failed')) }}
            disabled={saving} className="flex-1 py-2 bg-[#5669FF] text-white rounded-lg cursor-pointer disabled:opacity-50">Save</button>
        </div>
      </Modal>
    </div>
  )
}
