import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { videoService } from '../../lib/services'
import { useAuth } from '../../contexts/AuthContext'
import { appHelper } from '../../lib/helpers/appHelper'
import Avatar from '../../components/ui/Avatar'
import { Play, Heart, MessageCircle, Upload, Loader2 } from 'lucide-react'

export default function VideoFeedPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [tab, setTab] = useState('trending')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [playingId, setPlayingId] = useState(null)
  const videoRefs = useRef({})

  useEffect(() => {
    setLoading(true)
    setPosts([])

    if (tab === 'my') {
      videoService.getMyVideoPosts({ pageSize: 20 })
        .then(r => setPosts(r.posts))
        .catch(() => {})
        .finally(() => setLoading(false))
    } else {
      const unsub = videoService.onVideoFeedSnapshot((p) => {
        setPosts(p)
        setLoading(false)
      })
      return unsub
    }
  }, [tab])

  const togglePlay = (postId) => {
    const vid = videoRefs.current[postId]
    if (!vid) return
    if (playingId === postId) {
      vid.pause()
      setPlayingId(null)
    } else {
      // Pause current
      if (playingId && videoRefs.current[playingId]) videoRefs.current[playingId].pause()
      vid.play()
      setPlayingId(postId)
    }
  }

  const handleLike = async (postId) => {
    try { await videoService.likeVideo(postId) } catch { /* ignore */ }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Videos</h1>
        <button onClick={() => navigate('/videos/upload')}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 cursor-pointer">
          <Upload size={18} /> Upload
        </button>
      </div>

      <div className="flex gap-1 bg-surface-tertiary rounded-lg p-1 mb-6 w-fit">
        {['trending', 'following', 'my'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer capitalize ${
              tab === t ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
            }`}>{t}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No videos yet</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map(post => (
            <div key={post.id} className="bg-surface/80 backdrop-blur-md rounded-xl border border-border overflow-hidden">
              <div className="relative aspect-[9/16] max-h-80 bg-black cursor-pointer" onClick={() => togglePlay(post.id)}>
                {post.thumbnailUrl ? (
                  <img src={post.thumbnailUrl} alt="" className={`w-full h-full object-cover ${playingId === post.id ? 'hidden' : ''}`} />
                ) : null}
                <video ref={el => videoRefs.current[post.id] = el}
                  src={post.videoUrl} className={`w-full h-full object-cover ${playingId !== post.id ? 'hidden' : ''}`}
                  loop playsInline />
                {playingId !== post.id && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 bg-surface/30 backdrop-blur rounded-full flex items-center justify-center">
                      <Play size={24} className="text-white ml-1" />
                    </div>
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="text-sm line-clamp-2 mb-2">{post.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-text-secondary">
                    {post.createdAt ? appHelper.formatRelativeTime(post.createdAt) : ''}
                  </span>
                  <div className="flex items-center gap-3">
                    <button onClick={() => handleLike(post.id)} className="flex items-center gap-1 text-text-secondary hover:text-red-500 cursor-pointer">
                      <Heart size={16} />
                    </button>
                    <button className="flex items-center gap-1 text-text-secondary cursor-pointer">
                      <MessageCircle size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
