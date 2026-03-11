// Matches Flutter ServiceListingModel (service_listing_model.dart)
export class ServiceListingModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.vendorId = data.vendor_id || ''
    this.listingType = data.listing_type || '' // "venue", "catering", "decoration"
    this.title = data.title || ''
    this.description = data.description || ''
    this.imageUrls = data.image_urls || []
    this.availability = data.availability || ''
    this.priceType = data.price_type || 'perEvent' // "perPerson" or "perEvent"
    this.price = data.price ?? data.price_per_event ?? data.price_per_person ?? 0
    this.capacity = data.capacity ?? null
    this.websiteUrl = data.website_url || ''
    this.instagramUrl = data.instagram_url || ''
    this.tiktokUrl = data.tiktok_url || ''
    this.phoneNumber = data.phone_number || ''
    this.email = data.email || ''
    this.fullAddress = data.full_address || ''
    this.latitude = data.latitude || 0
    this.longitude = data.longitude || 0
    this.averageRating = data.average_rating != null ? Number(data.average_rating) : 0
    this.reviewAmount = data.review_amount || 0
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  toMap() {
    const map = {
      vendor_id: this.vendorId,
      listing_type: this.listingType,
      title: this.title,
      description: this.description,
      image_urls: this.imageUrls,
      availability: this.availability,
      price_type: this.priceType,
      price: this.price,
      website_url: this.websiteUrl,
      instagram_url: this.instagramUrl,
      tiktok_url: this.tiktokUrl,
      phone_number: this.phoneNumber,
      email: this.email,
      full_address: this.fullAddress,
      latitude: this.latitude,
      longitude: this.longitude,
      average_rating: this.averageRating,
      review_amount: this.reviewAmount,
      type: this.listingType,
    }
    if (this.priceType === 'perPerson') map.price_per_person = this.price
    if (this.priceType === 'perEvent') map.price_per_event = this.price
    if (this.capacity != null) map.capacity = this.capacity
    return map
  }

  static fromFirestore(doc) {
    return new ServiceListingModel(doc.data(), doc.id)
  }
}
