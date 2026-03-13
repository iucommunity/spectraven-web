import {
  doc, collection, query, where, orderBy, onSnapshot,
  runTransaction, setDoc, serverTimestamp, increment,
  getDocs, updateDoc, addDoc, limit, startAfter,
} from 'firebase/firestore'
import { db } from '../firebase'
import { ChatRoom, Message } from '../models'
import { authService } from './authService'

export const chatService = {
  // Listen to chat rooms for current user
  onChatRoomsSnapshot(callback) {
    const uid = authService.me?.uid
    if (!uid) return () => {}
    const q = query(
      collection(db, 'chatrooms'),
      where('users', 'array-contains', uid),
      orderBy('last_message.created_at', 'desc')
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => ChatRoom.fromFirestore(d)))
    })
  },

  // Listen to messages in a chatroom
  onMessagesSnapshot(roomId, callback) {
    const q = query(
      collection(db, 'chatrooms', roomId, 'messages'),
      orderBy('created_at', 'asc')
    )
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => Message.fromFirestore(d)))
    })
  },

  // Add message with Firestore transaction (matching Flutter logic exactly)
  async addMessage(roomId, contactId, message) {
    const uid = authService.me?.uid
    if (!uid) return

    await runTransaction(db, async (transaction) => {
      const roomRef = doc(db, 'chatrooms', roomId)
      const roomSnap = await transaction.get(roomRef)

      if (roomSnap.exists()) {
        const data = roomSnap.data()
        const usersInfo = [...(data.users_info || [])]

        // Increment unread for recipient
        const contactIdx = usersInfo.findIndex(u => u.id === contactId)
        if (contactIdx >= 0) {
          usersInfo[contactIdx] = {
            ...usersInfo[contactIdx],
            unread_count: (usersInfo[contactIdx].unread_count || 0) + 1,
          }
        }

        // Update chatroom
        transaction.update(roomRef, {
          users_info: usersInfo,
          last_message: {
            message: message.message,
            created_at: serverTimestamp(),
            sentBy: uid,
            message_type: message.messageType,
          },
        })
      }

      // Add message to subcollection (field names match Flutter's Message.toJson())
      const msgRef = doc(collection(db, 'chatrooms', roomId, 'messages'))
      transaction.set(msgRef, {
        message: message.message,
        sentBy: uid,
        message_type: message.messageType,
        created_at: serverTimestamp(),
      })

      // Increment global unread count for contact
      const realtimeRef = doc(db, 'realtime_data', contactId)
      transaction.set(realtimeRef, {
        unread_count: increment(1),
      }, { merge: true })
    })
  },

  // Clear unread count with transaction (matching Flutter logic)
  async clearUnread(roomId) {
    const uid = authService.me?.uid
    if (!uid) return

    await runTransaction(db, async (transaction) => {
      const roomRef = doc(db, 'chatrooms', roomId)
      const roomSnap = await transaction.get(roomRef)

      if (!roomSnap.exists()) return

      const data = roomSnap.data()
      const usersInfo = [...(data.users_info || [])]
      const myIdx = usersInfo.findIndex(u => u.id === uid)

      if (myIdx < 0) return

      const currentUnread = usersInfo[myIdx].unread_count || 0
      usersInfo[myIdx] = { ...usersInfo[myIdx], unread_count: 0 }

      transaction.update(roomRef, { users_info: usersInfo })

      // Decrement global unread count
      if (currentUnread > 0) {
        const realtimeRef = doc(db, 'realtime_data', uid)
        transaction.set(realtimeRef, {
          unread_count: increment(-currentUnread),
        }, { merge: true })
      }
    })
  },

  // Update reaction on a message (matching Flutter's Reaction model)
  async updateReaction(roomId, messageId, reactions, reactedUserIds) {
    await updateDoc(
      doc(db, 'chatrooms', roomId, 'messages', messageId),
      { reaction: { reactions, reactedUserIds } }
    )
  },

  // Get or create a chat room between two users
  async getOrCreateRoom(contactId) {
    const uid = authService.me?.uid
    if (!uid) return null

    // Find existing room using array-contains (works regardless of array order)
    const q = query(
      collection(db, 'chatrooms'),
      where('users', 'array-contains', uid)
    )
    const snap = await getDocs(q)
    const existing = snap.docs.find(d => {
      const users = d.data().users || []
      return users.includes(contactId)
    })

    if (existing) {
      return ChatRoom.fromFirestore(existing)
    }

    // Create new room (matching Flutter cloud function pattern)
    const meDetail = authService.meDetail
    const { userService } = await import('./userService')
    const contact = await userService.getUserById(contactId)

    const roomRef = doc(collection(db, 'chatrooms'))
    const users = [uid, contactId]
    await setDoc(roomRef, {
      users,
      users_info: [
        {
          id: uid,
          first_name: meDetail?.firstName || '',
          last_name: meDetail?.lastName || '',
          avatar_url: meDetail?.avatarUrl || '',
          unread_count: 0,
        },
        {
          id: contactId,
          first_name: contact?.firstName || '',
          last_name: contact?.lastName || '',
          avatar_url: contact?.avatarUrl || '',
          unread_count: 0,
        },
      ],
      last_message: { created_at: serverTimestamp() },
    })

    return new ChatRoom({
      users,
      users_info: [
        { id: uid, first_name: meDetail?.firstName, last_name: meDetail?.lastName, avatar_url: meDetail?.avatarUrl, unread_count: 0 },
        { id: contactId, first_name: contact?.firstName, last_name: contact?.lastName, avatar_url: contact?.avatarUrl, unread_count: 0 },
      ],
    }, roomRef.id)
  },

  // Listen to global unread count
  onUnreadCountSnapshot(callback) {
    const uid = authService.me?.uid
    if (!uid) return () => {}
    return onSnapshot(doc(db, 'realtime_data', uid), (snap) => {
      callback(snap.exists() ? snap.data().unread_count || 0 : 0)
    })
  },
}
