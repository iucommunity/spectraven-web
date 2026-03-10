import { httpsCallable } from 'firebase/functions'
import { doc, getDoc } from 'firebase/firestore'
import { functions, db } from '../firebase'
import { authService } from './authService'

export const stripeService = {
  async createPaymentIntent(eventId, ticketId, quantity, docId) {
    const fn = httpsCallable(functions, 'createPaymentIntent')
    const result = await fn({ eventId, ticketId, quantity, newDocId: docId })
    return result.data
  },

  async getOnboardingLink() {
    const uid = authService.me?.uid
    const fn = httpsCallable(functions, 'getOnboardingLink')
    const result = await fn({ user_id: uid })
    return result.data
  },

  async getLoginLink() {
    const uid = authService.me?.uid
    const fn = httpsCallable(functions, 'getLoginLink')
    const result = await fn({ user_id: uid })
    return result.data
  },

  async checkAccountCreated() {
    const uid = authService.me?.uid
    if (!uid) return false
    const docSnap = await getDoc(doc(db, 'users', uid))
    if (!docSnap.exists()) return false
    return docSnap.data().onboarding_finished || false
  },

  async chargeTip(amount) {
    const fn = httpsCallable(functions, 'chargeTip')
    const result = await fn({ amount })
    return result.data
  },

  async refundTicket(ticketId) {
    const fn = httpsCallable(functions, 'refundTicket')
    const result = await fn({ ticketId })
    return result.data
  },
}
