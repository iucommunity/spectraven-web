import { httpsCallable } from 'firebase/functions'
import {
  collection, query, orderBy, limit, startAfter, getDocs, where, onSnapshot,
  doc, addDoc, serverTimestamp,
} from 'firebase/firestore'
import { db, functions } from '../firebase'
import { VideoPost } from '../models'
import { authService } from './authService'
import { storageService } from './firebaseStorageService'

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

  async postVideo(videoFile, description) {
    const uid = authService.me?.uid
    if (!uid) throw new Error('Not authenticated')

    // Upload video and thumbnail
    const videoUrl = await storageService.uploadVideo(videoFile, `videos`)
    const thumbnailUrl = await storageService.uploadThumbnail(videoFile, `videos`)

    // Create post document
    await addDoc(collection(db, 'posts'), {
      user_id: uid,
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl,
      description,
      created_at: serverTimestamp(),
    })

    return { videoUrl, thumbnailUrl }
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

  // Get all video posts
  async getVideoPosts({ lastDoc = null, pageSize = 10 }) {
    let q = query(collection(db, 'posts'), orderBy('created_at', 'desc'), limit(pageSize))
    if (lastDoc) q = query(q, startAfter(lastDoc))
    const snap = await getDocs(q)
    return {
      posts: snap.docs.map(d => VideoPost.fromFirestore(d)),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    }
  },

  // Get my video posts
  async getMyVideoPosts({ lastDoc = null, pageSize = 10 }) {
    const uid = authService.me?.uid
    let q = query(
      collection(db, 'posts'),
      where('user_id', '==', uid),
      orderBy('created_at', 'desc'),
      limit(pageSize)
    )
    if (lastDoc) q = query(q, startAfter(lastDoc))
    const snap = await getDocs(q)
    return {
      posts: snap.docs.map(d => VideoPost.fromFirestore(d)),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    }
  },

  // Real-time video feed
  onVideoFeedSnapshot(callback) {
    const q = query(collection(db, 'posts'), orderBy('created_at', 'desc'), limit(20))
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => VideoPost.fromFirestore(d)))
    })
  },
}
