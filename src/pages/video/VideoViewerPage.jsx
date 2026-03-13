import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { videoService } from '../../lib/services'
import { VideoPost } from '../../lib/models'
import { appHelper } from '../../lib/helpers/appHelper'
import Avatar from '../../components/ui/Avatar'
import {
  Heart, MessageCircle, Send, Loader2, MapPin,
  ArrowLeft,
} from 'lucide-react'
import { doc, getDoc, collection, query, orderBy, onSnapshot } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import toast from 'react-hot-toast'

export default function VideoViewerPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const videoRef = useRef(null)

  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)

  // Comments
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Load video doc
  useEffect(() => {
    if (!id) return
    const loadVideo = async () => {
      try {
        const snap = await getDoc(doc(db, 'videos', id))
        if (snap.exists()) {
          const v = VideoPost.fromFirestore(snap)
          setPost(v)
          setLikeCount(v.totalLikes)
        }
      } catch (err) {
        console.error('Failed to load video:', err)
      } finally {
        setLoading(false)
      }
    }
    loadVideo()
  }, [id])

  // Check if user liked
  useEffect(() => {
    if (!id || !user) return
    getDoc(doc(db, 'videos', id, 'likes', user.uid))
      .then(snap => setLiked(snap.exists()))
      .catch(() => {})
  }, [id, user])

  // Load comments in real-time
  useEffect(() => {
    if (!id) return
    const q = query(
      collection(db, 'videos', id, 'comments'),
      orderBy('created_at', 'desc')
    )
    return onSnapshot(q, (snap) => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })
  }, [id])

  const handleLike = async () => {
    if (!user) return toast.error('Please sign in to like')
    try {
      await videoService.likeVideo(id)
      setLiked(prev => !prev)
      setLikeCount(prev => liked ? prev - 1 : prev + 1)
    } catch (err) {
      toast.error('Failed to like video')
    }
  }

  const handleComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim()) return
    if (!user) return toast.error('Please sign in to comment')
    setSubmitting(true)
    try {
      await videoService.addComment(id, commentText.trim())
      setCommentText('')
    } catch (err) {
      toast.error(err.message || 'Failed to post comment')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#5669FF]" size={32} />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="text-center py-20">
        <p className="text-text-secondary">Video not found</p>
        <button onClick={() => navigate('/videos')}
          className="mt-4 text-[#5669FF] hover:underline cursor-pointer">Back to videos</button>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Back button */}
      <button onClick={() => navigate('/videos')}
        className="flex items-center gap-2 text-text-secondary hover:text-text-primary mb-4 cursor-pointer">
        <ArrowLeft size={18} /> Back to videos
      </button>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: Video player + info */}
        <div className="flex-1 min-w-0">
          {/* Video player */}
          <div className="bg-black rounded-xl overflow-hidden aspect-video">
            <video
              ref={videoRef}
              src={post.streamUrl}
              className="w-full h-full object-contain"
              controls
              autoPlay
              playsInline
            />
          </div>

          {/* Video info */}
          <div className="mt-4">
            {/* Description */}
            {post.description && (
              <p className="text-text-primary text-base mb-3">{post.description}</p>
            )}

            {/* User + stats row */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={post.userName} src={post.userAvatarUrl} size="md" />
                <div>
                  <span className="font-semibold text-text-primary block">{post.userName}</span>
                  <span className="text-xs text-text-muted">
                    {post.createdAt ? appHelper.formatRelativeTime(post.createdAt) : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Like button */}
                <button onClick={handleLike}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
                    liked
                      ? 'bg-[#5669FF] text-white'
                      : 'bg-surface-tertiary text-text-secondary hover:text-text-primary'
                  }`}>
                  <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
                  <span>{likeCount}</span>
                </button>

                {/* Comment count */}
                <div className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-tertiary text-text-secondary text-sm">
                  <MessageCircle size={16} />
                  <span>{post.totalComments}</span>
                </div>

                {/* Event badge */}
                {post.eventId && (
                  <button onClick={() => navigate(`/events/${post.eventId}`)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5669FF]/10 text-[#5669FF] text-sm font-medium hover:bg-[#5669FF]/20 transition-colors cursor-pointer">
                    <MapPin size={14} />
                    View Event
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Comments panel */}
        <div className="w-full lg:w-[360px] shrink-0">
          <div className="bg-surface/80 backdrop-blur-md rounded-xl border border-border flex flex-col h-[500px] lg:h-[calc(56.25vw*0.7)] lg:max-h-[600px]">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="font-semibold text-text-primary">
                Comments ({comments.length})
              </h3>
            </div>

            {/* Comment list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {comments.length === 0 ? (
                <p className="text-sm text-text-muted text-center py-8">No comments yet</p>
              ) : (
                comments.map(c => (
                  <div key={c.id} className="flex gap-2.5">
                    <Avatar
                      name={[c.user?.first_name, c.user?.last_name].filter(Boolean).join(' ')}
                      src={c.user?.avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-text-primary">
                          {[c.user?.first_name, c.user?.last_name].filter(Boolean).join(' ') || 'User'}
                        </span>
                        <span className="text-[11px] text-text-muted">
                          {c.created_at?.seconds
                            ? appHelper.formatRelativeTime(new Date(c.created_at.seconds * 1000))
                            : ''}
                        </span>
                      </div>
                      <p className="text-sm text-text-secondary mt-0.5">{c.comment}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Comment input */}
            {post.allowComments && (
              <form onSubmit={handleComment} className="p-3 border-t border-border flex items-center gap-2">
                <input
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 px-3 py-2 text-sm bg-surface-tertiary border-none rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5669FF]/20"
                />
                <button type="submit" disabled={submitting || !commentText.trim()}
                  className="p-2 text-[#5669FF] hover:bg-[#5669FF]/10 rounded-lg disabled:opacity-40 cursor-pointer">
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}