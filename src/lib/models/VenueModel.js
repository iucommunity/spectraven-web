export class VenueModel {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.type = data.type || ''
    this.title = data.title || ''
    this.description = data.description || ''
    this.phoneNumber = data.phone_number || ''
    this.email = data.email || ''
    this.websiteUrl = data.website_url || ''
    this.instagramUrl = data.instagram_url || ''
    this.tiktokUrl = data.tiktok_url || ''
    this.averageRating = data.average_rating || 0
    this.reviewAmount = data.review_amount || 0
    this.fullAddress = data.full_address || ''
    this.latitude = data.latitude || 0
    this.longitude = data.longitude || 0
    this.pricePerEvent = data.price_per_event != null ? Number(data.price_per_event) : 0
    this.pricePerPerson = data.price_per_person != null ? Number(data.price_per_person) : null
    this.capacity = data.capacity != null ? Number(data.capacity) : null
    this.priceType = data.price_type || 'perEvent'
    this.imageUrls = data.image_urls || []
  }

  static fromFirestore(doc) {
    return new VenueModel(doc.data(), doc.id)
  }
}

export class CateringModel {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.type = data.type || ''
    this.title = data.title || ''
    this.description = data.description || ''
    this.phoneNumber = data.phone_number || ''
    this.email = data.email || ''
    this.websiteUrl = data.website_url || ''
    this.averageRating = data.average_rating || 0
    this.reviewAmount = data.review_amount || 0
    this.fullAddress = data.full_address || ''
    this.latitude = data.latitude || 0
    this.longitude = data.longitude || 0
    this.pricePerPerson = (data.price_per_person ?? data.price) != null ? Number(data.price_per_person ?? data.price) : 0
    this.pricePerEvent = data.price_per_event != null ? Number(data.price_per_event) : null
    this.priceType = data.price_type || 'perPerson'
    this.imageUrls = data.image_urls || []
  }

  static fromFirestore(doc) {
    return new CateringModel(doc.data(), doc.id)
  }
}

export class DecorationModel {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.type = data.type || ''
    this.title = data.title || ''
    this.description = data.description || ''
    this.phoneNumber = data.phone_number || ''
    this.email = data.email || ''
    this.websiteUrl = data.website_url || ''
    this.averageRating = data.average_rating || 0
    this.reviewAmount = data.review_amount || 0
    this.fullAddress = data.full_address || ''
    this.latitude = data.latitude || 0
    this.longitude = data.longitude || 0
    this.pricePerEvent = (data.price_per_event ?? data.price) != null ? Number(data.price_per_event ?? data.price) : 0
    this.pricePerPerson = data.price_per_person != null ? Number(data.price_per_person) : null
    this.priceType = data.price_type || 'perEvent'
    this.imageUrls = data.image_urls || []
  }

  static fromFirestore(doc) {
    return new DecorationModel(doc.data(), doc.id)
  }
}
