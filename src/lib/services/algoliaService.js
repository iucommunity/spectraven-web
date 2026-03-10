import { liteClient as algoliasearch } from 'algoliasearch/lite'
import { ENV } from '../constants'

const client = algoliasearch(ENV.ALGOLIA_APP_ID, ENV.ALGOLIA_SEARCH_KEY)

export const algoliaService = {
  async searchEvents(searchQuery, { page = 0, hitsPerPage = 10, filters = '' } = {}) {
    const results = await client.search([{
      indexName: 'events_index',
      query: searchQuery,
      params: {
        hitsPerPage,
        page,
        filters,
        restrictSearchableAttributes: ['name', 'description'],
      },
    }])
    return results.results[0]
  },

  async searchVenues(searchQuery, { page = 0, hitsPerPage = 10 } = {}) {
    const results = await client.search([{
      indexName: 'venues_index',
      query: searchQuery,
      params: { hitsPerPage, page },
    }])
    return results.results[0]
  },

  async searchCaterings(searchQuery, { page = 0, hitsPerPage = 10 } = {}) {
    const results = await client.search([{
      indexName: 'caterings_index',
      query: searchQuery,
      params: { hitsPerPage, page },
    }])
    return results.results[0]
  },

  async searchDecorations(searchQuery, { page = 0, hitsPerPage = 10 } = {}) {
    const results = await client.search([{
      indexName: 'decorations_index',
      query: searchQuery,
      params: { hitsPerPage, page },
    }])
    return results.results[0]
  },

  async searchUsers(searchQuery, { page = 0, hitsPerPage = 10, excludeUserId = '' } = {}) {
    const filters = excludeUserId
      ? `profile_completed:true AND NOT objectID:${excludeUserId}`
      : 'profile_completed:true'
    const results = await client.search([{
      indexName: 'users',
      query: searchQuery,
      params: {
        hitsPerPage,
        page,
        filters,
        restrictSearchableAttributes: ['first_name', 'last_name'],
      },
    }])
    return results.results[0]
  },
}
