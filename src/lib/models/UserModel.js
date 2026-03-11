export class UserModel {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.firstName = data.first_name || ''
    this.lastName = data.last_name || ''
    this.email = data.email || ''
    this.phoneNumber = data.phone_number || ''
    this.onboardingFinished = data.onboarding_finished || false
    this.profileCompleted = data.profile_completed || false
    this.state = data.state || ''
    this.city = data.city || ''
    this.country = data.country || ''
    this.address = data.address || ''
    this.address1 = data.address1 || ''
    this.fullAddress = data.full_address || ''
    this.zipCode = data.zip_code || ''
    this.latitude = data.latitude || 0
    this.longitude = data.longitude || 0
    this.stripeAccountId = data.stripe_account_id || ''
    this.walletAddress = data.wallet_address || ''
    this.virtualWalletAddress = data.virtual_wallet_address || ''
    this.avatarUrl = data.avatar_url || ''
    this.isVendor = data.is_vendor || false
  }

  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim()
  }

  get initials() {
    return `${this.firstName?.[0] || ''}${this.lastName?.[0] || ''}`.toUpperCase()
  }

  static fromFirestore(doc) {
    return new UserModel(doc.data(), doc.id)
  }
}
