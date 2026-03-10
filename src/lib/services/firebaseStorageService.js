import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage'
import { storage } from '../firebase'
import { v4 as uuidv4 } from 'uuid'

// Generate unique ID
function generateId() {
  return crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2)
}

export const storageService = {
  // Upload a single image and get URL
  async uploadImage(file, basePath, name = null) {
    const fileName = name || `${generateId()}.jpg`
    const storageRef = ref(storage, `${basePath}/${fileName}`)

    // Resize image on web using canvas
    const resizedBlob = await resizeImage(file, 600, 800)
    await uploadBytes(storageRef, resizedBlob)
    return getDownloadURL(storageRef)
  },

  // Upload multiple images
  async uploadImages(files, basePath) {
    const urls = []
    for (const file of files) {
      const url = await this.uploadImage(file, basePath)
      urls.push(url)
    }
    return urls
  },

  // Upload video with progress
  async uploadVideo(file, basePath, onProgress) {
    const fileName = `${generateId()}.mp4`
    const storageRef = ref(storage, `${basePath}/${fileName}`)
    const uploadTask = uploadBytesResumable(storageRef, file)

    return new Promise((resolve, reject) => {
      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          onProgress?.(progress)
        },
        reject,
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref)
          resolve(url)
        }
      )
    })
  },

  // Upload video thumbnail
  async uploadThumbnail(videoFile, basePath) {
    const thumbnailBlob = await generateVideoThumbnail(videoFile)
    if (!thumbnailBlob) return ''
    const fileName = `${generateId()}.png`
    const storageRef = ref(storage, `${basePath}/${fileName}`)
    await uploadBytes(storageRef, thumbnailBlob)
    return getDownloadURL(storageRef)
  },

  // Upload user avatar
  async uploadAvatar(file, userId) {
    const storageRef = ref(storage, `user_avatars/${userId}.png`)
    const resizedBlob = await resizeImage(file, 300, 300)
    await uploadBytes(storageRef, resizedBlob)
    return getDownloadURL(storageRef)
  },
}

// Resize image using Canvas API
function resizeImage(file, maxWidth, maxHeight) {
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      let { width, height } = img
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height)
        width = Math.floor(width * ratio)
        height = Math.floor(height * ratio)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url)
        resolve(blob)
      }, 'image/jpeg', 0.85)
    }
    img.src = url
  })
}

// Generate video thumbnail using Canvas
function generateVideoThumbnail(videoFile) {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    const url = URL.createObjectURL(videoFile)
    video.onloadeddata = () => {
      video.currentTime = 1
    }
    video.onseeked = () => {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url)
        resolve(blob)
      }, 'image/png')
    }
    video.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    video.src = url
  })
}
