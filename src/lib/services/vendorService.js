import { httpsCallable } from 'firebase/functions'
import { doc, getDoc, collection, getDocs, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore'
import { db, functions } from '../firebase'
import { BookingModel } from '../models/BookingModel'
import { ServiceListingModel } from '../models/ServiceListingModel'
import { VendorProfileModel } from '../models/VendorProfileModel'

const CATEGORY_COLLECTION = {
  venue: 'venues',
  catering: 'caterings',
  decoration: 'decorations',
}

export const vendorService = {
  // ── Vendor Profile ──

  async getVendorProfile(uid) {
    const snap = await getDoc(doc(db, 'users', uid, 'vendor_profile', 'profile'))
    if (!snap.exists()) return null
    return VendorProfileModel.fromFirestore(snap)
  },

  async createVendorProfile(data) {
    const fn = httpsCallable(functions, 'createVendorProfile')
    return (await fn(data)).data
  },

  // ── Listings ──

  async createVendorListing(data) {
    const fn = httpsCallable(functions, 'createVendorListing')
    return (await fn(data)).data
  },

  async updateVendorListing(listingId, data) {
    const fn = httpsCallable(functions, 'updateVendorListing')
    return (await fn({ listing_id: listingId, ...data })).data
  },

  async deleteVendorListing(listingId) {
    const fn = httpsCallable(functions, 'deleteVendorListing')
    return (await fn({ listing_id: listingId })).data
  },

  async getMyListings(uid) {
    const servicesSnap = await getDocs(collection(db, 'users', uid, 'services'))
    const listings = []
    await Promise.all(servicesSnap.docs.map(async (sDoc) => {
      const { listing_id, listing_type } = sDoc.data()
      const col = CATEGORY_COLLECTION[listing_type]
      if (!col || !listing_id) return
      try {
        const listingSnap = await getDoc(doc(db, col, listing_id))
        if (listingSnap.exists()) {
          listings.push(ServiceListingModel.fromFirestore(listingSnap))
        }
      } catch { /* skip */ }
    }))
    return listings
  },

  // ── Bookings ──

  async createBooking(data) {
    const fn = httpsCallable(functions, 'createBooking')
    return (await fn(data)).data
  },

  async respondToBooking(bookingId, accept, message) {
    const fn = httpsCallable(functions, 'respondToBooking')
    return (await fn({ booking_id: bookingId, accept, message: message || '' })).data
  },

  async getBookingPaymentSheet(bookingId) {
    const fn = httpsCallable(functions, 'getBookingPaymentSheet')
    return (await fn({ booking_id: bookingId })).data
  },

  async completeBookingPayment(bookingId) {
    const fn = httpsCallable(functions, 'completeBookingPayment')
    return (await fn({ booking_id: bookingId })).data
  },

  // ── Booking Queries ──

  onVendorBookingsSnapshot(uid, callback, onError) {
    // Use same query pattern as Flutter: filter by status + orderBy created_at
    // This uses the existing composite index (vendor_id + status + created_at)
    const q = query(
      collection(db, 'bookings'),
      where('vendor_id', '==', uid),
      where('status', 'in', ['pending', 'confirmed', 'completed']),
      orderBy('created_at', 'desc'),
      limit(50)
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => BookingModel.fromFirestore(d)))
    }, onError)
  },

  onCustomerBookingsSnapshot(uid, callback) {
    const q = query(
      collection(db, 'bookings'),
      where('customer_id', '==', uid),
      orderBy('created_at', 'desc'),
      limit(50)
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => BookingModel.fromFirestore(d)))
    })
  },

  async getBookingById(bookingId) {
    const snap = await getDoc(doc(db, 'bookings', bookingId))
    if (!snap.exists()) return null
    return BookingModel.fromFirestore(snap)
  },

  // ── Stripe (Vendor) ──

  async getStripeOnboardingLink() {
    const fn = httpsCallable(functions, 'getOnboardingLink')
    return (await fn({})).data
  },

  async getStripeDashboardLink() {
    const fn = httpsCallable(functions, 'getLoginLink')
    return (await fn({})).data
  },

  // ── Earnings ──

  async getVendorEarnings(uid) {
    const bookingsSnap = await getDocs(query(
      collection(db, 'bookings'),
      where('vendor_id', '==', uid),
      where('status', '==', 'completed')
    ))
    let totalEarned = 0
    let incoming = 0
    bookingsSnap.docs.forEach(d => {
      const data = d.data()
      const payout = data.vendor_payout || 0
      if (data.payout_status === 'transferred') {
        totalEarned += payout
      } else {
        incoming += payout
      }
    })
    return { totalEarned, incoming }
  },
}