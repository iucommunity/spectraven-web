import { httpsCallable } from 'firebase/functions'
import {
  doc, getDoc, updateDoc, collection, query, where, orderBy, limit,
  startAfter, getDocs, onSnapshot, arrayUnion, serverTimestamp,
  addDoc, collectionGroup,
} from 'firebase/firestore'
import { db, functions } from '../firebase'
import { EventModel, GuestModel, ReviewModel } from '../models'
import { authService } from './authService'

export const eventService = {
  // Create event via Cloud Function
  async createEvent({ eventId, budget, name, category, description, imageUrls, start, end, tickets, maxTicketsPerUser, payType, visibility }) {
    const fn = httpsCallable(functions, 'createEvent')
    const params = {
      event_id: eventId,
      budget,
      name,
      category,
      description,
      image_urls: imageUrls,
      start: Math.floor(start.getTime() / 1000),
      end: Math.floor(end.getTime() / 1000),
      visibility,
      pay_type: payType || 'Free',
    }
    if (visibility === 'public' && payType && payType !== 'Free') {
      params.tickets = tickets.map(t => t.toMap())
      params.max_tickets_per_user = maxTicketsPerUser
    }
    const result = await fn(params)
    return result.data
  },

  // Get single event
  async getEvent(eventId) {
    const docSnap = await getDoc(doc(db, 'events', eventId))
    if (!docSnap.exists()) return null
    return EventModel.fromFirestore(docSnap)
  },

  // Listen to event changes in real-time
  onEventSnapshot(eventId, callback) {
    return onSnapshot(doc(db, 'events', eventId), (docSnap) => {
      if (docSnap.exists()) {
        callback(EventModel.fromFirestore(docSnap))
      }
    })
  },

  // Query my events
  async getMyEvents({ status = 'editable', lastDoc = null, pageSize = 10 }) {
    const uid = authService.me?.uid
    if (!uid) return { events: [], lastDoc: null }

    let q = query(
      collection(db, 'events'),
      where('user_id', '==', uid),
      where('status', '==', status),
      orderBy('start'),
      limit(pageSize)
    )
    if (lastDoc) {
      q = query(q, startAfter(lastDoc))
    }
    const snap = await getDocs(q)
    return {
      events: snap.docs.map(d => EventModel.fromFirestore(d)),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    }
  },

  // Query public events for explore
  async getPublicEvents({ lastDoc = null, pageSize = 10, category = null }) {
    const constraints = [
      where('status', '==', 'editable'),
      where('visibility', '==', 'public'),
      orderBy('start'),
      limit(pageSize),
    ]
    if (category) {
      constraints.push(where('category', '==', category))
    }
    if (lastDoc) {
      constraints.push(startAfter(lastDoc))
    }
    const q = query(collection(db, 'events'), ...constraints)
    const snap = await getDocs(q)
    return {
      events: snap.docs.map(d => EventModel.fromFirestore(d)),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    }
  },

  // Listen to my events in real-time
  onMyEventsSnapshot(status, callback) {
    const uid = authService.me?.uid
    if (!uid) return () => {}
    const q = query(
      collection(db, 'events'),
      where('user_id', '==', uid),
      where('status', '==', status),
      orderBy('start')
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => EventModel.fromFirestore(d)))
    })
  },

  // Update venue
  async updateVenue(isCustom, eventId, venueId) {
    const fn = httpsCallable(functions, 'updateVenueOfEvent')
    return (await fn({ eventId, venueId, isCustom })).data
  },

  // Update catering (direct Firestore)
  async updateCatering(eventId, cateringId, cateringIndex) {
    await updateDoc(doc(db, 'events', eventId), {
      catering_id: cateringId,
      catering_index: cateringIndex,
    })
  },

  // Update decoration (direct Firestore)
  async updateDecoration(eventId, decorationId, packIndex) {
    await updateDoc(doc(db, 'events', eventId), {
      decoration_id: decorationId,
      decoration_pack_index: packIndex,
    })
  },

  // Update event field directly
  async updateEventField(eventId, field, value) {
    await updateDoc(doc(db, 'events', eventId), { [field]: value })
  },

  // Tasks
  async addTask(eventId, task) {
    await updateDoc(doc(db, 'events', eventId), {
      tasks: arrayUnion(task.toMap()),
    })
  },

  async updateTasks(eventId, tasks) {
    await updateDoc(doc(db, 'events', eventId), {
      tasks: tasks.map(t => t.toMap()),
    })
  },

  // Expenses
  async addExpense(eventId, expense) {
    await updateDoc(doc(db, 'events', eventId), {
      expenses: arrayUnion(expense.toMap()),
    })
  },

  async updateExpenses(eventId, expenses) {
    await updateDoc(doc(db, 'events', eventId), {
      expenses: expenses.map(e => e.toMap()),
    })
  },

  // Collaborators
  async addCollaborator(eventId, collaborator) {
    await updateDoc(doc(db, 'events', eventId), {
      collaborators: arrayUnion(collaborator.toMap()),
    })
  },

  // Guests / Invitations
  async addGuest(eventId, contacts) {
    const fn = httpsCallable(functions, 'inviteGuest')
    return (await fn({
      eventId,
      contacts: contacts.map(c => c.toMap()),
    })).data
  },

  async getGuests(eventId) {
    const snap = await getDocs(collection(db, 'events', eventId, 'invitations'))
    return snap.docs.map(d => GuestModel.fromFirestore(d))
  },

  onGuestsSnapshot(eventId, callback) {
    return onSnapshot(collection(db, 'events', eventId, 'invitations'), (snap) => {
      callback(snap.docs.map(d => GuestModel.fromFirestore(d)))
    })
  },

  // Update date/time via Cloud Function
  async updateEventDateTime(eventId, start, end) {
    const fn = httpsCallable(functions, 'updateDateTime')
    return (await fn({
      eventId,
      start: Math.floor(start.getTime() / 1000),
      end: Math.floor(end.getTime() / 1000),
    })).data
  },

  // Reviews
  async addReview(eventId, content, rating) {
    const uid = authService.me?.uid
    await addDoc(collection(db, 'events', eventId, 'reviews'), {
      event_id: eventId,
      user_id: uid,
      content,
      rating,
      created_at: serverTimestamp(),
    })
  },

  async getReviews(eventId) {
    const snap = await getDocs(
      query(collection(db, 'events', eventId, 'reviews'), orderBy('created_at', 'desc'))
    )
    return snap.docs.map(d => ReviewModel.fromFirestore(d))
  },

  // Refund
  async refundTicket(ticketId) {
    const fn = httpsCallable(functions, 'refundTicket')
    return (await fn({ ticketId })).data
  },

  // Ticket sales aggregation with per-tier and fiat/USDC breakdown
  async getTicketSales(eventId, eventTickets = []) {
    const q = query(
      collectionGroup(db, 'tickets'),
      where('event_id', '==', eventId)
    )
    const snap = await getDocs(q)
    let totalSold = 0
    let totalFiat = 0
    let totalUSDC = 0
    const soldByTier = {}

    snap.docs.forEach(d => {
      const data = d.data()
      const qty = data.quantity || 0
      const ticketIdx = data.ticket_id || '0'
      totalSold += qty
      soldByTier[ticketIdx] = (soldByTier[ticketIdx] || 0) + qty

      if (data.is_fiat === false) {
        // USDC: multiply qty by ticket price
        const tierPrice = eventTickets[parseInt(ticketIdx)]?.price || 0
        totalUSDC += qty * tierPrice
      } else {
        // Fiat: use actual_amount (in cents)
        totalFiat += (data.actual_amount || 0) / 100
      }
    })

    return { totalSold, totalFiat, totalUSDC, soldByTier }
  },
}
