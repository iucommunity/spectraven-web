export { UserModel } from './UserModel'
export { EventModel, Ticket, TaskModel, ExpenseModel, Collaborator } from './EventModel'
export { VenueModel, CateringModel, DecorationModel } from './VenueModel'
export { ChatRoom, ChatUserInfo, LastMessage, Message, Reaction } from './ChatModels'

export class ReviewModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.eventId = data.event_id || ''
    this.userId = data.user_id || ''
    this.rating = data.rating || 0
    this.content = data.content || ''
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  toMap() {
    return {
      event_id: this.eventId,
      user_id: this.userId,
      rating: this.rating,
      content: this.content,
    }
  }

  static fromFirestore(doc) {
    return new ReviewModel(doc.data(), doc.id)
  }
}

export class ContactModel {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.firstName = data.first_name || ''
    this.lastName = data.last_name || ''
    this.avatarUrl = data.avatar_url || ''
  }

  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim()
  }

  toMap() {
    return {
      id: this.id,
      first_name: this.firstName,
      last_name: this.lastName,
      avatar_url: this.avatarUrl,
    }
  }

  static fromFirestore(doc) {
    return new ContactModel(doc.data(), doc.id)
  }
}

export class GuestModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.firstName = data.first_name || ''
    this.lastName = data.last_name || ''
    this.attendingStatus = data.attending_status || 'Pending'
    this.avatarUrl = data.avatar_url || ''
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim()
  }

  static fromFirestore(doc) {
    return new GuestModel(doc.data(), doc.id)
  }
}

export class VideoPost {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.userId = data.user_id || ''
    this.videoUrl = data.video_url || ''
    this.thumbnailUrl = data.thumbnail_url || ''
    this.description = data.description || ''
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  static fromFirestore(doc) {
    return new VideoPost(doc.data(), doc.id)
  }
}

export class CustomVenueModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.userId = data.user_id || ''
    this.title = data.title || ''
    this.address = data.address || ''
    this.address1 = data.address1 || ''
    this.city = data.city || ''
    this.state = data.state || ''
    this.zipcode = data.zip_code || data.zipcode || ''
    this.latitude = data.latitude || 0
    this.longitude = data.longitude || 0
    this.fullAddress = data.fully_address || data.full_address || ''
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  static fromFirestore(doc) {
    return new CustomVenueModel(doc.data(), doc.id)
  }
}

export class TransactionModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.type = data.type || '' // purchase, refund, fund
    this.eventName = data.event_name || ''
    this.quantity = data.quantity || 0
    this.price = data.price || 0
    this.fiatAmount = data.fiat_amount || 0
    this.usdcAmount = data.usdc_amount || 0
    this.currency = data.currency || 'USD'
    this.status = data.status || ''
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  static fromFirestore(doc) {
    return new TransactionModel(doc.data(), doc.id)
  }
}
