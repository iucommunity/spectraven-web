export class VenueModel {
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
    this.pricePerEvent = data.price_per_event || 0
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
    this.pricePerPerson = data.price || data.price_per_person || 0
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
    this.pricePerEvent = data.price || data.price_per_event || 0
    this.imageUrls = data.image_urls || []
  }

  static fromFirestore(doc) {
    return new DecorationModel(doc.data(), doc.id)
  }
}
