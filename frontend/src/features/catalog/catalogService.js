import api from '../../api/axios'

// The public catalog routes: no account needed.
export const catalogService = {
  async categories() {
    const { data } = await api.get('/api/categories')
    return data
  },

  // filters: { category, level, search, price, rating }. Empty ones are left out.
  async courses(filters, page = 1) {
    const params = { page }
    if (filters.category) params.category = filters.category
    if (filters.level) params.level = filters.level
    if (filters.search) params.search = filters.search
    if (filters.price) params.price = filters.price
    if (filters.rating) params.min_rating = filters.rating

    const { data } = await api.get('/api/courses', { params })
    return data // a Laravel paginator: { data, total, ... }
  },

  async gallery() {
    const { data } = await api.get('/api/gallery')
    return data
  },
}

export function galleryPhotoUrl(submissionId) {
  return `${api.defaults.baseURL}/api/gallery/${submissionId}/photo`
}
