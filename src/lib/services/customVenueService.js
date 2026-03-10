import { httpsCallable } from 'firebase/functions'
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore'
import { db, functions } from '../firebase'
import { CustomVenueModel } from '../models'
import { authService } from './authService'

export const customVenueService = {
  async addCustomVenue({ title, address, address1, city, state, zipCode, latitude, longitude, fullAddress }) {
    const fn = httpsCallable(functions, 'addCustomVenue')
    const result = await fn({
      title,
      address,
      address1,
      city,
      state,
      zip_code: zipCode,
      latitude,
      longitude,
      full_address: fullAddress,
    })
    return result.data
  },

  async getMyCustomVenues() {
    const uid = authService.me?.uid
    if (!uid) return []
    const q = query(
      collection(db, 'custom_venues'),
      where('user_id', '==', uid),
      orderBy('created_at', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map(d => CustomVenueModel.fromFirestore(d))
  },
}
