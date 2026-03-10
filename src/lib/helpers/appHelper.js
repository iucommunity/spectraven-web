import { EMAIL_REGEX, PASSWORD_REGEX } from '../constants'
import { format, formatDistanceToNow } from 'date-fns'

export const appHelper = {
  isValidEmail(email) {
    return EMAIL_REGEX.test(email)
  },

  checkPassword(password) {
    return PASSWORD_REGEX.test(password)
  },

  formatDateTime(date) {
    if (!date) return ''
    return format(new Date(date), 'dd MMM yyyy hh:mm a')
  },

  formatDate(date) {
    if (!date) return ''
    return format(new Date(date), 'MMM d, yyyy')
  },

  formatTime(date) {
    if (!date) return ''
    return format(new Date(date), 'hh:mm a')
  },

  formatDateShort(date) {
    if (!date) return ''
    return format(new Date(date), 'dd.MM.yyyy')
  },

  formatRelativeTime(date) {
    if (!date) return ''
    return formatDistanceToNow(new Date(date), { addSuffix: true })
  },

  formatNotificationTime(start, end) {
    if (!start) return ''
    const startDate = new Date(start)
    const endDate = end ? new Date(end) : null

    const startStr = format(startDate, 'MMM d, yyyy')
    const startTime = format(startDate, 'hh:mm a')

    if (!endDate) return `${startStr} at ${startTime}`

    const endStr = format(endDate, 'MMM d, yyyy')
    const endTime = format(endDate, 'hh:mm a')

    if (startStr === endStr) {
      return `${startStr} ${startTime} - ${endTime}`
    }
    return `${startStr} ${startTime} - ${endStr} ${endTime}`
  },

  priceToString(price, isUSD = true) {
    if (isUSD) {
      return `$${(price / 100).toFixed(2)}`
    }
    return `${price} USDC`
  },

  priceToStringByType(price, payType) {
    if (payType === 'USD') return this.priceToString(price, true)
    if (payType === 'USDC') return this.priceToString(price, false)
    if (payType === 'Both') return `${this.priceToString(price, true)} / ${this.priceToString(price, false)}`
    return 'Free'
  },

  formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  },

  formatDouble(num) {
    if (num === Math.floor(num)) return num.toString()
    return num.toFixed(2)
  },

  combineStringsAlphabetically(str1, str2) {
    return [str1, str2].sort().join('_')
  },

  getInitials(name) {
    if (!name) return '?'
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  },

  splitSignature(signedData) {
    const r = signedData.slice(0, 66)
    const s = '0x' + signedData.slice(66, 130)
    const v = parseInt(signedData.slice(130, 132), 16)
    return { r, s, v }
  },
}
