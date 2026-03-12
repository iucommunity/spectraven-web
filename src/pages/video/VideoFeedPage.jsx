import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { videoService } from '../../lib/services'
import { useAuth } from '../../contexts/AuthContext'
import { appHelper } from '../../lib/helpers/appHelper'
import Avatar from '../../components/ui/Avatar'
import { Play, Heart, MessageCircle, Upload, Loader2, Video } from 'lucide-react'

export default function VideoFeedPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [tab, setTab] = useState('trending')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [playingId, setPlayingId] = useState(null)
  const videoRefs = useRef({})

  useEffect(() => {
    setLoading(true)
    setPosts([])
    setError(null)

    const onError = (err) => {
      setError(err.message || 'Failed to load videos')
      setLoading(false)
    }

    let unsub
    if (tab === 'trending') {
      unsub = videoService.onTrendingSnapshot((p) => {
        setPosts(p)
        setLoading(false)
      }, onError)
    } else if (tab === 'following') {
      unsub = videoService.onFollowingSnapshot(user?.uid, (p) => {
        setPosts(p)
        setLoading(false)
      }, onError)
    } else {
      unsub = videoService.onMyVideosSnapshot(user?.uid, (p) => {
        setPosts(p)
        setLoading(false)
      }, onError)
    }

    return () => unsub?.()
  }, [tab, user])

  const togglePlay = (postId) => {
    const vid = videoRefs.current[postId]
    if (!vid) return
    if (playingId === postId) {
      vid.pause()
      setPlayingId(null)
    } else {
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

      <div className="flex gap-1 bg-surface-tertiary rounded-xl p-1 mb-6 w-fit">
        {['trending', 'following', 'my'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer capitalize ${
              tab === t
                ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                : 'text-text-secondary hover:text-text-primary'
            }`}>{t === 'my' ? 'My Videos' : t}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#5669FF]" size={32} />
        </div>
      ) : error ? (
        <div className="text-center py-20 text-red-400">{error}</div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-text-secondary">
          <Video size={48} className="text-text-muted mb-4" />
          <p className="text-base">No videos yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map(post => (
            <VideoCard
              key={post.id}
              post={post}
              playing={playingId === post.id}
              onTogglePlay={() => togglePlay(post.id)}
              onLike={() => handleLike(post.id)}
              videoRef={el => videoRefs.current[post.id] = el}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Video Card ─── */
function VideoCard({ post, playing, onTogglePlay, onLike, videoRef }) {
  return (
    <div className="bg-surface/80 backdrop-blur-md rounded-xl border border-border overflow-hidden">
      {/* Video / Thumbnail */}
      <div className="relative aspect-[9/16] max-h-80 bg-black cursor-pointer" onClick={onTogglePlay}>
        {!playing && post.thumbnailUrl && (
          <img src={post.thumbnailUrl} alt="" className="w-full h-full object-cover" />
        )}
        <video
          ref={videoRef}
          src={post.streamUrl}
          className={`w-full h-full object-cover ${!playing ? 'hidden' : ''}`}
          loop
          playsInline
        />
        {!playing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 bg-black/40 backdrop-blur rounded-full flex items-center justify-center">
              <Play size={24} className="text-white ml-1" />
            </div>
          </div>
        )}
        {/* Live badge */}
        {post.isLive && (
          <div className="absolute top-3 left-3 px-2.5 py-1 bg-red-500 rounded-md text-[11px] font-bold text-white uppercase">
            Live
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        {/* User row */}
        <div className="flex items-center gap-2 mb-2">
          <Avatar name={post.userName} src={post.userAvatarUrl} size="sm" />
          <span className="text-sm font-medium text-text-primary truncate">{post.userName}</span>
        </div>

        {post.description && (
          <p className="text-sm text-text-secondary line-clamp-2 mb-2">{post.description}</p>
        )}

        <div className="flex items-center justify-between">
          <span className="text-xs text-text-muted">
            {post.createdAt ? appHelper.formatRelativeTime(post.createdAt) : ''}
          </span>
          <div className="flex items-center gap-3">
            <button onClick={onLike} className="flex items-center gap-1 text-text-secondary hover:text-red-500 cursor-pointer text-xs">
              <Heart size={14} /> {post.totalLikes || ''}
            </button>
            <span className="flex items-center gap-1 text-text-secondary text-xs">
              <MessageCircle size={14} /> {post.totalComments || ''}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}