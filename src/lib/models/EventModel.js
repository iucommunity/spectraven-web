export class Ticket {
  constructor(data = {}) {
    this.price = data.price || 0
    this.quantity = data.quantity || 0
    this.description = data.description || ''
  }

  toMap() {
    return { price: this.price, quantity: this.quantity, description: this.description }
  }

  static fromMap(data) {
    return new Ticket(data)
  }
}

// Matches Flutter RecentAttendee (event_model.dart)
export class RecentAttendee {
  constructor(data = {}) {
    this.id = data.id || ''
    this.avatarUrl = data.avatar_url || ''
    this.firstName = data.first_name || ''
  }

  static fromMap(data) {
    return new RecentAttendee(data)
  }
}

export class TaskModel {
  constructor(data = {}) {
    this.name = data.name || ''
    this.isDone = data.is_done || false
  }

  toMap() {
    return { name: this.name, is_done: this.isDone }
  }

  static fromMap(data) {
    return new TaskModel(data)
  }
}

export class ExpenseModel {
  constructor(data = {}) {
    this.name = data.name || ''
    this.amount = data.amount || 0
  }

  toMap() {
    return { name: this.name, amount: this.amount }
  }

  static fromMap(data) {
    return new ExpenseModel(data)
  }
}

export class Collaborator {
  constructor(data = {}) {
    this.firstName = data.first_name || ''
    this.lastName = data.last_name || ''
    this.email = data.email || ''
    this.permission = data.permission || ''
  }

  toMap() {
    return {
      first_name: this.firstName,
      last_name: this.lastName,
      email: this.email,
      permission: this.permission,
    }
  }

  static fromMap(data) {
    return new Collaborator(data)
  }
}

export class EventModel {
  constructor(data = {}, id = '') {
    this.id = id || data.id || ''
    this.userId = data.user_id || ''
    this.eventId = data.event_id || ''
    this.category = data.category || ''
    this.visibility = data.visibility || 'public'
    this.name = data.name || ''
    this.description = data.description || ''
    this.status = data.status || 'editable'
    this.budget = data.budget || 0
    this.isCustomVenue = data.is_custom_venue || false
    this.payType = data.pay_type || 'Free'
    this.maxTicketsPerUser = data.max_tickets_per_user || null
    this.venueId = data.venue_id || ''
    this.venueTitle = data.venue_title || ''
    this.cateringId = data.catering_id || ''
    this.cateringIndex = data.catering_index ?? null
    this.decorationId = data.decoration_id || ''
    this.decorationPackIndex = data.decoration_pack_index ?? null
    this.fullAddress = data.full_address || ''
    this.latitude = data.latitude || null
    this.longitude = data.longitude || null
    this.contractAddress = data.contract_address || ''

    // Parse timestamps
    const startData = data.start
    if (startData?.seconds) {
      this.start = new Date(startData.seconds * 1000)
    } else if (startData instanceof Date) {
      this.start = startData
    } else if (typeof startData === 'number') {
      this.start = new Date(startData * 1000)
    } else {
      this.start = new Date()
    }

    const endData = data.end
    if (endData?.seconds) {
      this.end = new Date(endData.seconds * 1000)
    } else if (endData instanceof Date) {
      this.end = endData
    } else if (typeof endData === 'number') {
      this.end = new Date(endData * 1000)
    } else {
      this.end = new Date()
    }

    this.imageUrls = data.image_urls || []
    this.tickets = (data.tickets || []).map(t => Ticket.fromMap(t))
    this.expenses = (data.expenses || []).map(e => ExpenseModel.fromMap(e))
    this.tasks = (data.tasks || []).map(t => TaskModel.fromMap(t))
    this.collaborators = (data.collaborators || []).map(c => Collaborator.fromMap(c))
    this.attendeeCount = data.attendee_count || 0
    this.recentAttendees = (data.recent_attendees || []).map(a => RecentAttendee.fromMap(a))
  }

  get isEditable() {
    return this.status === 'editable'
  }

  get isPaid() {
    return this.payType === 'USD' || this.payType === 'USDC' || this.payType === 'Both'
  }

  get isPublic() {
    return this.visibility === 'public'
  }

  get totalExpenses() {
    return this.expenses.reduce((sum, e) => sum + e.amount, 0)
  }

  get budgetProgress() {
    if (this.budget <= 0) return 0
    return Math.min((this.totalExpenses / this.budget) * 100, 100)
  }

  get completedTasks() {
    return this.tasks.filter(t => t.isDone).length
  }

  toMap() {
    return {
      user_id: this.userId,
      event_id: this.eventId,
      category: this.category,
      visibility: this.visibility,
      name: this.name,
      description: this.description,
      status: this.status,
      budget: this.budget,
      is_custom_venue: this.isCustomVenue,
      pay_type: this.payType,
      max_tickets_per_user: this.maxTicketsPerUser,
      venue_id: this.venueId,
      venue_title: this.venueTitle,
      catering_id: this.cateringId,
      catering_index: this.cateringIndex,
      decoration_id: this.decorationId,
      decoration_pack_index: this.decorationPackIndex,
      full_address: this.fullAddress,
      latitude: this.latitude,
      longitude: this.longitude,
      contract_address: this.contractAddress,
      start: { seconds: Math.floor(this.start.getTime() / 1000) },
      end: { seconds: Math.floor(this.end.getTime() / 1000) },
      image_urls: this.imageUrls,
      tickets: this.tickets.map(t => t.toMap()),
      expenses: this.expenses.map(e => e.toMap()),
      tasks: this.tasks.map(t => t.toMap()),
      collaborators: this.collaborators.map(c => c.toMap()),
    }
  }

  static fromFirestore(doc) {
    return new EventModel(doc.data(), doc.id)
  }
}
