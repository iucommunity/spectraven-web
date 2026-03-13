import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { videoService, eventService } from '../../lib/services'
import { useAuth } from '../../contexts/AuthContext'
import { Film, Loader2, X, CalendarDays, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'

const CHUNK_SIZE = 1024 * 1024 // 1 MB

export default function UploadVideoPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const fileRef = useRef()
  const [videoFile, setVideoFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [form, setForm] = useState({
    description: '',
    allowComments: true,
    whoCanSee: 'everyone',
    eventId: '',
  })
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)

  // Event picker state
  const [events, setEvents] = useState([])
  const [eventsLoading, setEventsLoading] = useState(false)
  const [showEventPicker, setShowEventPicker] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)

  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  // Load user's events for attachment
  useEffect(() => {
    if (!user) return
    setEventsLoading(true)
    eventService.getMyEvents({ status: 'editable', pageSize: 50 })
      .then(res => setEvents(res.events))
      .catch(() => {})
      .finally(() => setEventsLoading(false))
  }, [user])

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setVideoFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleAttachEvent = (event) => {
    setSelectedEvent(event)
    u('eventId', event.id)
    setShowEventPicker(false)
  }

  const handleRemoveEvent = () => {
    setSelectedEvent(null)
    u('eventId', '')
  }

  // Chunked upload to Mux
  const uploadToMux = async (uploadUrl, file) => {
    const fileSize = file.size
    const totalChunks = Math.ceil(fileSize / CHUNK_SIZE)
    let chunkIndex = 0

    while (chunkIndex < totalChunks) {
      const start = chunkIndex * CHUNK_SIZE
      const end = Math.min(start + CHUNK_SIZE, fileSize)
      const chunk = file.slice(start, end)

      let attempts = 0
      const maxAttempts = 5

      while (attempts < maxAttempts) {
        try {
          const response = await fetch(uploadUrl, {
            method: 'PUT',
            headers: {
              'Content-Range': `bytes ${start}-${end - 1}/${fileSize}`,
              'Content-Length': String(end - start),
            },
            body: chunk,
          })

          const status = response.status
          if ([200, 201, 202, 204, 308].includes(status)) {
            break // chunk uploaded successfully
          } else if ([408, 502, 503, 504].includes(status)) {
            attempts++
            if (attempts >= maxAttempts) throw new Error('Upload failed after retries')
            await new Promise(r => setTimeout(r, 1000))
          } else {
            throw new Error(`Upload failed with status ${status}`)
          }
        } catch (err) {
          attempts++
          if (attempts >= maxAttempts) throw err
          await new Promise(r => setTimeout(r, 1000))
        }
      }

      chunkIndex++
      setProgress(Math.round((chunkIndex / totalChunks) * 100))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!videoFile) return toast.error('Select a video')
    if (!form.description.trim()) return toast.error('Add a description')

    setLoading(true)
    setProgress(0)
    try {
      // Step 1: Create video doc + get Mux upload URL
      const result = await videoService.createVideo({
        description: form.description,
        allowComments: form.allowComments,
        whoCanSee: form.whoCanSee,
        eventId: form.eventId || '',
        isLive: false,
      })

      if (!result.uploadUrl) {
        throw new Error('No upload URL received')
      }

      // Step 2: Chunked upload to Mux
      await uploadToMux(result.uploadUrl, videoFile)

      toast.success('Video uploaded! It will be processed shortly.')
      navigate('/videos')
    } catch (err) {
      console.error('Upload error:', err)
      toast.error(err.message || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20 focus:border-[#5669FF]"

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Upload Video</h1>

      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-8">
        {/* Video picker */}
        {!videoFile ? (
          <button onClick={() => fileRef.current?.click()}
            className="w-full h-64 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-3 text-text-secondary hover:border-[#5669FF] hover:text-[#5669FF] cursor-pointer transition-colors mb-6">
            <Film size={40} />
            <span className="text-sm font-medium">Click to select a video</span>
            <span className="text-xs">MP4, MOV, WebM</span>
          </button>
        ) : (
          <div className="relative mb-6">
            <video src={preview} controls className="w-full h-64 rounded-xl bg-black object-contain" />
            <button onClick={() => { setVideoFile(null); setPreview(null) }}
              className="absolute top-2 right-2 px-3 py-1 bg-red-500 text-white text-xs rounded-lg cursor-pointer">Remove</button>
          </div>
        )}
        <input ref={fileRef} type="file" accept="video/*" onChange={handleFile} className="hidden" />

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Description *</label>
            <textarea value={form.description} onChange={e => u('description', e.target.value)}
              rows={3} className={inputCls} placeholder="What's this video about?" />
          </div>

          {/* Event attachment */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Attach Event</label>
            {selectedEvent ? (
              <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg border border-[#5669FF]/30 bg-[#5669FF]/5">
                <CalendarDays size={18} className="text-[#5669FF] shrink-0" />
                <span className="text-sm text-text-primary truncate flex-1">{selectedEvent.title}</span>
                <button type="button" onClick={handleRemoveEvent}
                  className="p-1 hover:bg-surface-tertiary rounded cursor-pointer">
                  <X size={16} className="text-text-muted" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <button type="button" onClick={() => setShowEventPicker(!showEventPicker)}
                  className={`${inputCls} text-left flex items-center justify-between cursor-pointer`}>
                  <span className="text-text-muted text-sm">No event attached</span>
                  <ChevronDown size={16} className="text-text-muted" />
                </button>

                {showEventPicker && (
                  <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-surface border border-border rounded-lg shadow-xl max-h-60 overflow-y-auto">
                    {eventsLoading ? (
                      <div className="flex justify-center py-4">
                        <Loader2 size={20} className="animate-spin text-[#5669FF]" />
                      </div>
                    ) : events.length === 0 ? (
                      <p className="text-sm text-text-muted p-4 text-center">No events found</p>
                    ) : (
                      events.map(evt => (
                        <button key={evt.id} type="button"
                          onClick={() => handleAttachEvent(evt)}
                          className="w-full text-left px-4 py-3 hover:bg-surface-tertiary flex items-center gap-3 cursor-pointer border-b border-border last:border-0">
                          <CalendarDays size={16} className="text-[#5669FF] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-primary truncate">{evt.title}</p>
                            {evt.start && (
                              <p className="text-xs text-text-muted">
                                {new Date(evt.start).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Privacy */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Who can see this</label>
            <select value={form.whoCanSee} onChange={e => u('whoCanSee', e.target.value)} className={inputCls}>
              <option value="everyone">Everyone</option>
              <option value="followers">Followers</option>
              <option value="private">Private</option>
            </select>
          </div>

          {/* Allow comments */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.allowComments} onChange={e => u('allowComments', e.target.checked)} className="rounded" />
            <span className="text-sm text-text-secondary">Allow comments</span>
          </label>

          {/* Upload progress */}
          {loading && (
            <div>
              <div className="flex justify-between text-xs text-text-muted mb-1">
                <span>Uploading...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 bg-surface-tertiary rounded-full">
                <div className="h-full bg-gradient-to-r from-[#5669FF] to-[#9F03FF] rounded-full transition-all"
                  style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={18} className="animate-spin" /> Uploading...
              </span>
            ) : 'Post Video'}
          </button>
        </form>
      </div>
    </div>
  )
}