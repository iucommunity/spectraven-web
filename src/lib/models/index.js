export { UserModel } from './UserModel'
export { EventModel, Ticket, RecentAttendee, TaskModel, ExpenseModel, Collaborator } from './EventModel'
export { VenueModel, CateringModel, DecorationModel } from './VenueModel'
export { ChatRoom, ChatUserInfo, LastMessage, Message, Reaction } from './ChatModels'
export { VendorProfileModel } from './VendorProfileModel'
export { ServiceListingModel } from './ServiceListingModel'
export { BookingModel } from './BookingModel'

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

// Matches Flutter InvitationModel (guest_model.dart)
export class GuestModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.firstName = data.first_name || ''
    this.lastName = data.last_name || ''
    this.avatarUrl = data.avatar_url || ''
    this.attendingStatus = data.attending_status || 'Pending'
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim()
  }

  toMap() {
    return {
      first_name: this.firstName,
      last_name: this.lastName,
      attending_status: this.attendingStatus,
    }
  }

  static fromFirestore(doc) {
    return new GuestModel(doc.data(), doc.id)
  }
}

export class VideoPost {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.description = data.description || ''
    this.eventId = data.event_id || ''
    this.playbackId = data.playback_id || ''
    this.videoStatus = data.video_status || ''
    this.whoCanSee = data.who_can_see || 'everyone'
    this.assetId = data.asset_id || ''
    this.allowComments = data.allow_comments ?? true
    this.allowedUsers = data.allowed_users || []
    this.totalLikes = data.total_likes || 0
    this.totalComments = data.total_comments || 0
    this.isLive = data.is_live || false
    this.livePlaybackId = data.live_playback_id || ''
    this.score = data.score || 0
    this.thumbUrl = data.thumb_url || ''
    this.user = data.user || {}
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : data.created_at instanceof Date ? data.created_at : new Date()
  }

  get streamUrl() {
    if (this.isLive && this.livePlaybackId) {
      return `https://stream.mux.com/${this.livePlaybackId}.m3u8`
    }
    if (this.playbackId) {
      return `https://stream.mux.com/${this.playbackId}.m3u8`
    }
    return ''
  }

  get thumbnailUrl() {
    if (this.thumbUrl) return this.thumbUrl
    if (this.playbackId) {
      return `https://image.mux.com/${this.playbackId}/thumbnail.png?time=1`
    }
    return ''
  }

  get userName() {
    const u = this.user
    return [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Unknown'
  }

  get userAvatarUrl() {
    return this.user.avatar_url || ''
  }

  get userId() {
    return this.user?.id || ''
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
    this.type = data.type || ''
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

// Matches Flutter TalentModel (talent_model.dart)
export class TalentModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.type = data.type || '' // DJ, Live Band, Comedian, Magician, Dancer, MC/Host
    this.name = data.name || ''
    this.profileImageUrl = data.profile_image_url || []
    this.description = data.description || ''
    this.specialties = data.specialties || []
    this.eventTypes = data.event_types || []
    this.hourlyRate = data.hourly_rate != null ? Number(data.hourly_rate) : 0
    this.eventlyRate = data.evently_rate != null ? Number(data.evently_rate) : 0
    this.averageRating = data.average_rating != null ? Number(data.average_rating) : 0
    this.reviewAmount = data.review_amount || 0
    this.phoneNumber = data.phone_number || ''
    this.email = data.email || ''
    this.address = data.address || ''
    this.address1 = data.address1 || ''
    this.city = data.city || ''
    this.state = data.state || ''
    this.zipCode = data.zip_code || ''
    this.equipments = data.equipment || []
    this.hasLightingSetup = data.has_lighting_setup || false
    this.yearsOfExperience = data.years_of_experience || 0
    this.socialMediaLinks = data.social_media_links || []
    this.availableDates = data.available_dates || []
    // Type-specific fields
    this.groupSize = data.group_size || null
    this.comedyStyle = data.comedy_style || null
    this.danceStyle = data.dance_style || null
    this.hostingStyle = data.hosting_style || null
  }

  toMap() {
    return {
      type: this.type,
      name: this.name,
      profile_image_url: this.profileImageUrl,
      description: this.description,
      specialties: this.specialties,
      event_types: this.eventTypes,
      hourly_rate: this.hourlyRate,
      evently_rate: this.eventlyRate,
      average_rating: this.averageRating,
      review_amount: this.reviewAmount,
      phone_number: this.phoneNumber,
      email: this.email,
      address: this.address,
      address1: this.address1,
      city: this.city,
      state: this.state,
      zip_code: this.zipCode,
      equipment: this.equipments,
      has_lighting_setup: this.hasLightingSetup,
      years_of_experience: this.yearsOfExperience,
      social_media_links: this.socialMediaLinks,
      available_dates: this.availableDates,
      group_size: this.groupSize,
      comedy_style: this.comedyStyle,
      dance_style: this.danceStyle,
      hosting_style: this.hostingStyle,
    }
  }

  static fromFirestore(doc) {
    return new TalentModel(doc.data(), doc.id)
  }
}

// Matches Flutter CommentModel (comment_model.dart)
export class CommentUser {
  constructor(data = {}) {
    this.id = data.id || ''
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

  static fromMap(data) {
    return new CommentUser(data)
  }
}

export class CommentModel {
  constructor(data = {}) {
    this.comment = data.comment || ''
    this.user = data.user ? CommentUser.fromMap(data.user) : new CommentUser()
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  static fromMap(data) {
    return new CommentModel(data)
  }
}
