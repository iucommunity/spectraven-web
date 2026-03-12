import { collection, query, where, orderBy, getDocs, doc, getDoc } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { db, functions } from '../firebase'
import { authService } from './authService'

export const ticketService = {
  async getMyTickets() {
    const uid = authService.me?.uid
    if (!uid) return []
    const q = query(
      collection(db, 'users', uid, 'tickets'),
      orderBy('created_at', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
  },

  async getTicketById(ticketId) {
    const uid = authService.me?.uid
    if (!uid) return null
    const docSnap = await getDoc(doc(db, 'users', uid, 'tickets', ticketId))
    if (!docSnap.exists()) return null
    return { id: docSnap.id, ...docSnap.data() }
  },

  async getTransactionHistory() {
    const uid = authService.me?.uid
    if (!uid) return []
    const q = query(
      collection(db, 'users', uid, 'transactions'),
      orderBy('created_at', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
  },

  async getTicketQR(ticketId) {
    const fn = httpsCallable(functions, 'getTicketQR')
    const result = await fn(ticketId)
    return result.data
  },

  async refundTicket(ticketId) {
    const fn = httpsCallable(functions, 'refundTicket')
    const result = await fn({ ticketId })
    return result.data
  },

  async reserveTicket(eventId, ticketId, quantity) {
    const fn = httpsCallable(functions, 'reserveTicket')
    await fn({ eventId, ticketId, quantity })
  },

  async releaseReservedTicket(eventId) {
    const fn = httpsCallable(functions, 'releaseReservedTicket')
    await fn({ eventId })
  },
}
