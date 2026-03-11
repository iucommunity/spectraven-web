// Matches Flutter BookingModel (booking_model.dart)
export class BookingModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.vendorId = data.vendor_id || ''
    this.customerId = data.customer_id || ''
    this.eventId = data.event_id || ''
    this.listingId = data.listing_id || ''
    this.listingType = data.listing_type || ''
    this.listingTitle = data.listing_title || ''
    this.price = data.price != null ? Number(data.price) : 0
    this.commissionAmount = data.commission_amount != null ? Number(data.commission_amount) : 0
    this.vendorPayout = data.vendor_payout != null ? Number(data.vendor_payout) : 0
    this.status = data.status || 'pending' // "pending", "confirmed", "completed", "cancelled"
    this.paymentIntentId = data.payment_intent_id || null
    this.notes = data.notes || null
    this.eventDate = data.event_date?.seconds
      ? new Date(data.event_date.seconds * 1000)
      : null
    this.persons = data.persons ?? null
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
    this.updatedAt = data.updated_at?.seconds
      ? new Date(data.updated_at.seconds * 1000)
      : new Date()
  }

  toMap() {
    const map = {
      vendor_id: this.vendorId,
      customer_id: this.customerId,
      event_id: this.eventId,
      listing_id: this.listingId,
      listing_type: this.listingType,
      listing_title: this.listingTitle,
      price: this.price,
      commission_amount: this.commissionAmount,
      vendor_payout: this.vendorPayout,
      status: this.status,
    }
    if (this.paymentIntentId) map.payment_intent_id = this.paymentIntentId
    if (this.notes) map.notes = this.notes
    if (this.eventDate) map.event_date = { seconds: Math.floor(this.eventDate.getTime() / 1000) }
    if (this.persons != null) map.persons = this.persons
    return map
  }

  static fromFirestore(doc) {
    return new BookingModel(doc.data(), doc.id)
  }
}
