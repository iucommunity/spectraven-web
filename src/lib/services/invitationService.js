import {
  doc, updateDoc, collectionGroup, query, where, orderBy, getDocs, onSnapshot,
} from 'firebase/firestore'
import { db } from '../firebase'
import { authService } from './authService'
import { ATTENDING_STATUS } from '../constants'

export const invitationService = {
  // Update invitation status (accept/decline)
  async updateInvitationStatus(eventId, accept) {
    const uid = authService.me?.uid
    if (!uid) return

    await updateDoc(doc(db, 'events', eventId, 'invitations', uid), {
      attending_status: accept ? ATTENDING_STATUS.ATTENDING : ATTENDING_STATUS.NOT_ATTENDING,
    })
  },

  // Get received invitations (pending)
  async getReceivedInvitations() {
    const uid = authService.me?.uid
    if (!uid) return []

    const q = query(
      collectionGroup(db, 'invitations'),
      where('contact_id', '==', uid),
      where('attending_status', '==', ATTENDING_STATUS.PENDING),
      orderBy('created_at', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map(d => ({
      id: d.id,
      eventId: d.ref.parent.parent.id,
      ...d.data(),
    }))
  },

  // Get accepted invitations
  async getAcceptedInvitations() {
    const uid = authService.me?.uid
    if (!uid) return []

    const q = query(
      collectionGroup(db, 'invitations'),
      where('contact_id', '==', uid),
      where('attending_status', '==', ATTENDING_STATUS.ATTENDING),
      orderBy('created_at', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map(d => ({
      id: d.id,
      eventId: d.ref.parent.parent.id,
      ...d.data(),
    }))
  },

  // Listen to invitations real-time
  onReceivedInvitationsSnapshot(callback) {
    const uid = authService.me?.uid
    if (!uid) return () => {}

    const q = query(
      collectionGroup(db, 'invitations'),
      where('contact_id', '==', uid),
      where('attending_status', '==', ATTENDING_STATUS.PENDING),
      orderBy('created_at', 'desc')
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => ({
        id: d.id,
        eventId: d.ref.parent.parent.id,
        ...d.data(),
      })))
    })
  },
}
