import { httpsCallable } from 'firebase/functions'
import {
  collection, query, orderBy, limit, where, onSnapshot,
  doc, getDoc,
} from 'firebase/firestore'
import { db, functions } from '../firebase'
import { VideoPost } from '../models'

export const videoService = {
  async createVideo({ description, allowComments, whoCanSee, allowedUsers, eventId, isLive }) {
    const fn = httpsCallable(functions, 'createVideo')
    const result = await fn({
      description,
      allowComments,
      whoCanSee,
      allowedUsers: allowedUsers || [],
      eventId: eventId || null,
      isLive: isLive || false,
    })
    return result.data
  },

  async stopLiveStreaming(videoId) {
    const fn = httpsCallable(functions, 'stopLiveStreaming')
    return (await fn({ videoId })).data
  },

  async addComment(videoId, comment) {
    const fn = httpsCallable(functions, 'addComment')
    return (await fn({ videoId, comment })).data
  },

  async likeVideo(videoId) {
    const fn = httpsCallable(functions, 'likeVideo')
    return (await fn({ videoId })).data
  },

  // Trending: public ready videos ordered by score (matches Flutter trending_video_page.dart)
  onTrendingSnapshot(callback, onError) {
    const q = query(
      collection(db, 'videos'),
      where('video_status', '==', 'ready'),
      where('who_can_see', '==', 'everyone'),
      orderBy('score', 'desc'),
      orderBy('created_at', 'desc'),
      limit(20),
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => VideoPost.fromFirestore(d)))
    }, (err) => {
      console.error('Trending videos error:', err)
      onError?.(err)
    })
  },

  // Following: fetch feed doc IDs then load videos (matches Flutter following_video_page.dart)
  onFollowingSnapshot(uid, callback, onError) {
    if (!uid) { callback([]); return () => {} }
    const feedRef = collection(db, 'users', uid, 'feeds')
    const q = query(feedRef, orderBy('created_at', 'desc'), limit(20))
    return onSnapshot(q, async (snap) => {
      if (snap.empty) { callback([]); return }
      // Load actual video docs from 'videos' collection
      const videos = []
      await Promise.all(snap.docs.map(async (feedDoc) => {
        const videoId = feedDoc.data().id || feedDoc.id
        try {
          const videoSnap = await getDoc(doc(db, 'videos', videoId))
          if (videoSnap.exists()) {
            const video = VideoPost.fromFirestore(videoSnap)
            if (video.videoStatus === 'ready') videos.push(video)
          }
        } catch { /* skip */ }
      }))
      // Sort by createdAt desc
      videos.sort((a, b) => b.createdAt - a.createdAt)
      callback(videos)
    }, (err) => {
      console.error('Following videos error:', err)
      onError?.(err)
    })
  },

  // My videos (matches Flutter my_video_page.dart)
  onMyVideosSnapshot(uid, callback, onError) {
    if (!uid) { callback([]); return () => {} }
    const q = query(
      collection(db, 'videos'),
      where('user.id', '==', uid),
      where('video_status', '==', 'ready'),
      orderBy('score', 'desc'),
      orderBy('created_at', 'desc'),
      limit(20),
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => VideoPost.fromFirestore(d)))
    }, (err) => {
      console.error('My videos error:', err)
      onError?.(err)
    })
  },
}