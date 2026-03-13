import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { videoService } from '../../lib/services'
import { useAuth } from '../../contexts/AuthContext'
import { appHelper } from '../../lib/helpers/appHelper'
import Avatar from '../../components/ui/Avatar'
import {
  Heart, MessageCircle, Upload, Loader2, Video,
  MapPin, Play, Pause,
} from 'lucide-react'

export default function VideoFeedPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [tab, setTab] = useState('trending')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Videos</h1>
        <button onClick={() => navigate('/videos/upload')}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 cursor-pointer">
          <Upload size={18} /> Upload
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-tertiary rounded-xl p-1 mb-6 w-fit">
        {[
          { key: 'trending', label: 'Trending' },
          { key: 'following', label: 'Following' },
          { key: 'my', label: 'My Videos' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
              tab === t.key
                ? 'bg-[#5669FF] text-white shadow-md shadow-[#5669FF]/25'
                : 'text-text-secondary hover:text-text-primary'
            }`}>{t.label}</button>
        ))}
      </div>

      {/* Content */}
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
        <div className="space-y-3">
          {posts.map(post => (
            <VideoListCard key={post.id} post={post} onClick={() => navigate(`/videos/${post.id}`)} />
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── YouTube-style horizontal video card ─── */
function VideoListCard({ post, onClick }) {
  const videoRef = useRef(null)
  const [hovering, setHovering] = useState(false)
  const [playing, setPlaying] = useState(false)
  const hoverTimer = useRef(null)

  const handleMouseEnter = () => {
    setHovering(true)
    // Start playing after a brief delay (like YouTube)
    hoverTimer.current = setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = 0
        videoRef.current.play().then(() => setPlaying(true)).catch(() => {})
      }
    }, 400)
  }

  const handleMouseLeave = () => {
    setHovering(false)
    setPlaying(false)
    clearTimeout(hoverTimer.current)
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.currentTime = 0
    }
  }

  const formatCount = (n) => {
    if (!n) return '0'
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
    return String(n)
  }

  return (
    <div className="bg-surface/80 backdrop-blur-md rounded-xl border border-border overflow-hidden hover:border-[#5669FF]/30 transition-all flex cursor-pointer" onClick={onClick}>
      {/* Left: Video thumbnail / preview */}
      <div
        className="relative shrink-0 w-[280px] sm:w-[320px] lg:w-[360px] bg-black cursor-pointer overflow-hidden"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Thumbnail image — hidden when playing */}
        {post.thumbnailUrl && !playing && (
          <img
            src={post.thumbnailUrl}
            alt=""
            className="w-full h-full object-cover"
          />
        )}

        {/* Video element — loads on hover, auto-plays */}
        <video
          ref={videoRef}
          src={post.streamUrl}
          className={`w-full h-full object-cover ${!playing ? 'opacity-0 absolute inset-0' : ''}`}
          loop
          muted
          playsInline
        />

        {/* Play icon overlay when not hovering */}
        {!hovering && !playing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-11 h-11 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center">
              <Play size={20} className="text-white ml-0.5" />
            </div>
          </div>
        )}

        {/* Live badge */}
        {post.isLive && (
          <div className="absolute top-2 left-2 px-2 py-0.5 bg-red-500 rounded text-[10px] font-bold text-white uppercase tracking-wider">
            Live
          </div>
        )}

        {/* Duration / aspect indicator for portrait videos */}
        {hovering && playing && (
          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white/80">
            <Pause size={10} className="inline" /> Preview
          </div>
        )}
      </div>

      {/* Right: Video info */}
      <div className="flex-1 p-4 flex flex-col min-w-0">
        {/* User row */}
        <div className="flex items-center gap-2.5 mb-2.5">
          <Avatar name={post.userName} src={post.userAvatarUrl} size="sm" />
          <div className="min-w-0">
            <span className="text-sm font-semibold text-text-primary truncate block">
              {post.userName}
            </span>
            <span className="text-[12px] text-text-muted">
              {post.createdAt ? appHelper.formatRelativeTime(post.createdAt) : ''}
            </span>
          </div>
        </div>

        {/* Description */}
        {post.description && (
          <p className="text-[13px] text-text-secondary line-clamp-3 mb-3 leading-relaxed">
            {post.description}
          </p>
        )}

        {/* Bottom row: stats + event badge */}
        <div className="mt-auto flex items-center gap-4 flex-wrap">
          {/* Likes */}
          <div className="flex items-center gap-1.5 text-text-secondary text-[13px]">
            <Heart size={14} />
            <span>{formatCount(post.totalLikes)}</span>
          </div>

          {/* Comments */}
          <div className="flex items-center gap-1.5 text-text-secondary text-[13px]">
            <MessageCircle size={14} />
            <span>{formatCount(post.totalComments)}</span>
          </div>

          {/* Event attached badge */}
          {post.eventId && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#5669FF]/10 text-[#5669FF] text-[12px] font-medium">
              <MapPin size={12} />
              Event
            </span>
          )}
        </div>
      </div>
    </div>
  )
}