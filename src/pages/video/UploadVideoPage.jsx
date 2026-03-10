import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { videoService } from '../../lib/services'
import { Upload, Film, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function UploadVideoPage() {
  const navigate = useNavigate()
  const fileRef = useRef()
  const [videoFile, setVideoFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [form, setForm] = useState({
    description: '', allowComments: true, whoCanSee: 'everyone'
  })
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)

  const u = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setVideoFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!videoFile) return toast.error('Select a video')
    if (!form.description.trim()) return toast.error('Add a description')

    setLoading(true)
    try {
      // Create video doc first
      const result = await videoService.createVideo({
        description: form.description,
        allowComments: form.allowComments,
        whoCanSee: form.whoCanSee
      })

      // Upload video + thumbnail
      await videoService.postVideo(videoFile, form.description)

      toast.success('Video uploaded!')
      navigate('/videos')
    } catch (err) {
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
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Description *</label>
            <textarea value={form.description} onChange={e => u('description', e.target.value)}
              rows={3} className={inputCls} placeholder="What's this video about?" />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Who can see this</label>
            <select value={form.whoCanSee} onChange={e => u('whoCanSee', e.target.value)} className={inputCls}>
              <option value="everyone">Everyone</option>
              <option value="followers">Followers</option>
              <option value="private">Private</option>
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.allowComments} onChange={e => u('allowComments', e.target.checked)} className="rounded" />
            <span className="text-sm text-text-secondary">Allow comments</span>
          </label>

          {loading && (
            <div className="w-full h-2 bg-surface-tertiary rounded-full">
              <div className="h-full bg-gradient-to-r from-[#5669FF] to-[#9F03FF] rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer">
            {loading ? <span className="flex items-center justify-center gap-2"><Loader2 size={18} className="animate-spin" /> Uploading...</span> : 'Upload Video'}
          </button>
        </form>
      </div>
    </div>
  )
}
