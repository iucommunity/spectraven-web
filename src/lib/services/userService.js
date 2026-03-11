import { httpsCallable } from 'firebase/functions'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, functions, storage } from '../firebase'
import { UserModel, ContactModel } from '../models'
import { authService } from './authService'
import { locationService } from './locationService'

export const userService = {
  async checkProfileCompleted() {
    const detail = await authService.loadUserDetail()
    return detail?.profileCompleted || false
  },

  async createProfile({ firstName, lastName, phoneNumber, address, address1, city, state, country, zipCode, fullAddress, latitude, longitude }) {
    const fn = httpsCallable(functions, 'createProfile')
    // Clean phone to E.164 format (digits only, with optional leading +)
    const cleanPhone = phoneNumber.replace(/[\s\-().]/g, '')
    // Clean zip to exactly 5 digits
    const cleanZip = zipCode.replace(/\D/g, '').slice(0, 5)
    // Build payload matching Zod .strict() schema — omit address1 if empty
    const payload = {
      first_name: firstName,
      last_name: lastName,
      phone_number: cleanPhone,
      address,
      city,
      state,
      country: country || 'US',
      zip_code: cleanZip,
      full_address: fullAddress,
      latitude: typeof latitude === 'number' ? latitude : 0,
      longitude: typeof longitude === 'number' ? longitude : 0,
    }
    if (address1) payload.address1 = address1
    const result = await fn(payload)
    await authService.loadUserDetail()
    return result.data
  },

  async updateUserProfile({ firstName, lastName, address, address1, city, state, zipCode, avatarFile, currentAvatarUrl }) {
    let avatarUrl = currentAvatarUrl || ''

    // Upload avatar if new file provided
    if (avatarFile) {
      const uid = authService.me.uid
      const storageRef = ref(storage, `user_avatars/${uid}.png`)
      await uploadBytes(storageRef, avatarFile)
      avatarUrl = await getDownloadURL(storageRef)
    }

    // Geocode address
    const fullAddr = [address, address1, city, state, zipCode].filter(Boolean).join(', ')
    let coords = { latitude: 0, longitude: 0, fullAddress: fullAddr }
    try {
      coords = await locationService.getCoordinates(fullAddr)
    } catch (e) {
      console.warn('Geocoding failed:', e)
    }

    const fn = httpsCallable(functions, 'updateProfile')
    const cleanZip = zipCode.replace(/\D/g, '').slice(0, 5)
    // Build payload matching Zod .strict() schema — omit address1 if empty
    const payload = {
      first_name: firstName,
      last_name: lastName,
      address,
      city,
      state,
      zip_code: cleanZip,
      full_address: coords.fullAddress || fullAddr,
      latitude: typeof coords.latitude === 'number' ? coords.latitude : 0,
      longitude: typeof coords.longitude === 'number' ? coords.longitude : 0,
      avatar_url: avatarUrl,
    }
    if (address1) payload.address1 = address1
    const result = await fn(payload)
    await authService.loadUserDetail()
    return result.data
  },

  async getUserById(userId) {
    const docSnap = await getDoc(doc(db, 'users', userId))
    if (!docSnap.exists()) return null
    return UserModel.fromFirestore(docSnap)
  },

  async getContacts() {
    const uid = authService.me?.uid
    if (!uid) return []
    const snap = await getDocs(collection(db, 'users', uid, 'contacts'))
    return snap.docs.map(d => ContactModel.fromFirestore(d))
  },

  async addContact(phone, username) {
    const fn = httpsCallable(functions, 'addContact')
    return (await fn({ phone, username })).data
  },

  async sendContactRequest(contactId) {
    const fn = httpsCallable(functions, 'sendContactRequest')
    return (await fn({ contact_id: contactId })).data
  },

  async processContactRequest(id, accept) {
    const fn = httpsCallable(functions, 'processContactRequest')
    return (await fn({ id, accept })).data
  },
}
