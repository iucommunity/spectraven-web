import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
} from 'firebase/auth'
import { httpsCallable } from 'firebase/functions'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, functions } from '../firebase'
import { UserModel } from '../models'

// Cache current user detail
let _meDetail = null

export const authService = {
  get me() {
    return auth.currentUser
  },

  get meDetail() {
    return _meDetail
  },

  set meDetail(val) {
    _meDetail = val
  },

  onAuthStateChanged(callback) {
    return onAuthStateChanged(auth, callback)
  },

  async signInWithEmailPassword(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    await this.loadUserDetail()
    return cred.user
  },

  async signUp(email, password) {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    return cred.user
  },

  async signInWithGoogle() {
    const provider = new GoogleAuthProvider()
    const cred = await signInWithPopup(auth, provider)
    await this.loadUserDetail()
    return cred.user
  },

  async signInWithFacebook() {
    const provider = new FacebookAuthProvider()
    const cred = await signInWithPopup(auth, provider)
    await this.loadUserDetail()
    return cred.user
  },

  async signInWithApple() {
    const provider = new OAuthProvider('apple.com')
    provider.addScope('email')
    provider.addScope('name')
    const cred = await signInWithPopup(auth, provider)
    await this.loadUserDetail()
    return cred.user
  },

  async signOut() {
    _meDetail = null
    await firebaseSignOut(auth)
  },

  async sendVerificationEmail(email) {
    const fn = httpsCallable(functions, 'sendVerificationEmail')
    const result = await fn({ email })
    return result.data
  },

  async verifyCode(vcode, email) {
    const fn = httpsCallable(functions, 'verifyCode')
    const result = await fn({ vcode, email })
    return result.data
  },

  async updatePassword(password, email, vcode) {
    const fn = httpsCallable(functions, 'updatePassword')
    const result = await fn({ email, password, vcode })
    return result.data
  },

  async loadUserDetail() {
    const user = auth.currentUser
    if (!user) return null
    const docSnap = await getDoc(doc(db, 'users', user.uid))
    if (docSnap.exists()) {
      _meDetail = UserModel.fromFirestore(docSnap)
    }
    return _meDetail
  },

  async checkEmailVerified() {
    const user = auth.currentUser
    if (!user) return false
    await user.reload()
    return user.emailVerified
  },
}
