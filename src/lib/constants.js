// Environment keys matching Flutter .env
export const ENV = {
  STRIPE_PUBLISHABLE_KEY: 'pk_test_51ObYiFKHISp6VLspTxoTuRnqwUJppLLguqrpFKYXruqaQPHvcm5fTBsDtEneghuTgLMtCQYzp3EZaQgYtOZZ8wtY000oJ5Crro',
  STRIPE_MERCHANT_ID: 'merchant.flutter.stripe.test',
  APPKIT_PROJECT_ID: '920e0875cc336fecffb6414b432a8676',
  ALGOLIA_APP_ID: 'GO99W1ZYJT',
  ALGOLIA_SEARCH_KEY: '79f3b91aafb6947c108cb6f3ae3929d2',
  CHAIN_ID: '80002',
  GOOGLE_API_KEY: 'AIzaSyBNJ5cn-obddoeGpuTiKAMlF1Q0w65beSg',
}

// UI Colors matching Flutter UIConstants
export const COLORS = {
  primaryBlue: '#5669FF',
  primaryPurple: '#9F03FF',
  background: '#FBFBFB',
  green: '#26EF76',
  red: '#F40F39',
  hint: '#747688',
  typo: '#120D26',
  inputBorder: '#E4DFDF',
  white: '#FFFFFF',
}

// Regex matching Flutter AppConstants
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/

export const EVENT_CATEGORIES = [
  'Music & Concerts',
  'Sports & Fitness',
  'Food & Drink',
  'Arts & Exhibitions',
  'Workshops & Networking',
]

export const PAY_TYPES = {
  FREE: 'Free',
  PAID: 'Paid',
  CRYPTO: 'Crypto',
  BOTH: 'Both',
}

export const VISIBILITY = {
  PUBLIC: 'public',
  PRIVATE: 'private',
}

export const ATTENDING_STATUS = {
  PENDING: 'Pending',
  ATTENDING: 'Attending',
  NOT_ATTENDING: 'Not Attending',
}

export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  FILE: 'file',
}
