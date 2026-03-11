// Matches Flutter VendorProfileModel (vendor_profile_model.dart)
export class VendorProfileModel {
  constructor(data = {}, id = '') {
    this.id = id || ''
    this.businessName = data.business_name || ''
    this.phone = data.phone || ''
    this.email = data.email || ''
    this.address = data.address || ''
    this.city = data.city || ''
    this.state = data.state || ''
    this.country = data.country || ''
    this.category = data.category || '' // "catering", "venue", "decoration"
    this.commissionRate = data.commission_rate != null ? Number(data.commission_rate) : 0.05
    this.status = data.status || 'pending' // "pending", "verified"
    this.createdAt = data.created_at?.seconds
      ? new Date(data.created_at.seconds * 1000)
      : new Date()
  }

  toMap() {
    return {
      business_name: this.businessName,
      phone: this.phone,
      email: this.email,
      address: this.address,
      city: this.city,
      state: this.state,
      country: this.country,
      category: this.category,
      commission_rate: this.commissionRate,
      status: this.status,
    }
  }

  static fromFirestore(doc) {
    return new VendorProfileModel(doc.data(), doc.id)
  }
}
