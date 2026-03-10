import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getFunctions } from 'firebase/functions'

const firebaseConfig = {
  apiKey: 'AIzaSyC8SGz9BMs0qxecC8ONhKOaehPSvnI1F0I',
  authDomain: 'event-manager-466315.firebaseapp.com',
  projectId: 'event-manager-466315',
  storageBucket: 'event-manager-466315.firebasestorage.app',
  messagingSenderId: '1039792030799',
  appId: '1:1039792030799:web:35649dcfdd3f2fad53163a',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)
export const functions = getFunctions(app)

export default app
