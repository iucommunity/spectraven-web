import {
  collection, query, orderBy, limit, startAfter, getDocs, doc, getDoc, where,
} from 'firebase/firestore'
import { db } from '../firebase'
import { VenueModel, CateringModel, DecorationModel } from '../models'

export const marketplaceService = {
  // --- Venues ---
  async getVenues({ lastDoc = null, pageSize = 10 }) {
    let q = query(collection(db, 'venues'), orderBy('title'), limit(pageSize))
    if (lastDoc) q = query(q, startAfter(lastDoc))
    const snap = await getDocs(q)
    return {
      items: snap.docs.map(d => VenueModel.fromFirestore(d)),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    }
  },

  async getVenueById(id) {
    const docSnap = await getDoc(doc(db, 'venues', id))
    if (!docSnap.exists()) return null
    return VenueModel.fromFirestore(docSnap)
  },

  // --- Caterings ---
  async getCaterings({ lastDoc = null, pageSize = 10 }) {
    let q = query(collection(db, 'caterings'), orderBy('title'), limit(pageSize))
    if (lastDoc) q = query(q, startAfter(lastDoc))
    const snap = await getDocs(q)
    return {
      items: snap.docs.map(d => CateringModel.fromFirestore(d)),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    }
  },

  async getCateringById(id) {
    const docSnap = await getDoc(doc(db, 'caterings', id))
    if (!docSnap.exists()) return null
    return CateringModel.fromFirestore(docSnap)
  },

  // --- Decorations ---
  async getDecorations({ lastDoc = null, pageSize = 10 }) {
    let q = query(collection(db, 'decorations'), orderBy('title'), limit(pageSize))
    if (lastDoc) q = query(q, startAfter(lastDoc))
    const snap = await getDocs(q)
    return {
      items: snap.docs.map(d => DecorationModel.fromFirestore(d)),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    }
  },

  async getDecorationById(id) {
    const docSnap = await getDoc(doc(db, 'decorations', id))
    if (!docSnap.exists()) return null
    return DecorationModel.fromFirestore(docSnap)
  },
}
