import { ENV } from '../constants'

export const locationService = {
  async getCoordinates(address) {
    const encoded = encodeURIComponent(address)
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encoded}&key=${ENV.GOOGLE_API_KEY}`
    )
    const data = await res.json()
    if (data.results && data.results.length > 0) {
      const result = data.results[0]
      return {
        latitude: result.geometry.location.lat,
        longitude: result.geometry.location.lng,
        fullAddress: result.formatted_address,
      }
    }
    throw new Error('No results found')
  },

  // Haversine formula for distance (in miles) - matching Flutter
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 3959 // Earth radius in miles
    const dLat = toRad(lat2 - lat1)
    const dLon = toRad(lon2 - lon1)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  },
}

function toRad(deg) {
  return deg * (Math.PI / 180)
}
