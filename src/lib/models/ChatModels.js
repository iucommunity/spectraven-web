import { MESSAGE_TYPES } from '../constants'

export class ChatRoom {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.users = data.users || []
    this.usersInfo = (data.users_info || []).map(u => new ChatUserInfo(u))
    this.lastMessage = data.last_message ? new LastMessage(data.last_message) : null
  }

  getOtherUser(myId) {
    return this.usersInfo.find(u => u.id !== myId)
  }

  getMyInfo(myId) {
    return this.usersInfo.find(u => u.id === myId)
  }

  static fromFirestore(doc) {
    return new ChatRoom(doc.data(), doc.id)
  }
}

export class ChatUserInfo {
  constructor(data = {}) {
    this.id = data.id || ''
    this.firstName = data.first_name || ''
    this.lastName = data.last_name || ''
    this.avatarUrl = data.avatar_url || ''
    this.unreadCount = data.unread_count || 0
  }

  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim()
  }
}

export class LastMessage {
  constructor(data = {}) {
    this.message = data.message || ''
    this.createdAt = data.created_at ? new Date(data.created_at.seconds * 1000) : new Date()
    this.sentBy = data.sentBy || data.sent_by || ''
    this.messageType = data.message_type || MESSAGE_TYPES.TEXT
  }
}

export class Message {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.message = data.message || ''
    this.sentBy = data.sentBy || ''
    // Flutter stores as 'message_type', support both for compatibility
    this.messageType = data.message_type || data.messageType || MESSAGE_TYPES.TEXT
    this.reaction = data.reaction ? new Reaction(data.reaction) : null

    // Flutter stores as 'created_at', support both for compatibility
    const ts = data.created_at || data.createdAt
    if (ts?.seconds) {
      this.createdAt = new Date(ts.seconds * 1000)
    } else if (ts?.toDate) {
      this.createdAt = ts.toDate()
    } else if (ts instanceof Date) {
      this.createdAt = ts
    } else {
      this.createdAt = new Date()
    }
  }

  toJson() {
    return {
      message: this.message,
      sentBy: this.sentBy,
      message_type: this.messageType,
      created_at: this.createdAt,
    }
  }

  static fromFirestore(doc) {
    return new Message(doc.data(), doc.id)
  }
}

export class Reaction {
  constructor(data = {}) {
    // Flutter uses 'reactions' (array of emoji strings) + 'reactedUserIds'
    this.reactions = data.reactions || []
    this.reactedUserIds = data.reactedUserIds || []
  }

  toJson() {
    return { reactions: this.reactions, reactedUserIds: this.reactedUserIds }
  }
}
