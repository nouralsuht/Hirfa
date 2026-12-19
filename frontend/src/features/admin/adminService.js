import api from '../../api/axios'

// Empty filters ("" or null) are left out of the query string.
function clean(params = {}) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null && value !== false))
}

const get = (url, params) => api.get(url, { params: clean(params) }).then((response) => response.data)
const post = (url, body) => api.post(url, body).then((response) => response.data)

// Every call of the admin area. All of them need a logged in admin.
export const adminService = {
  dashboard: () => get('/api/admin/dashboard'),
  reports: () => get('/api/admin/reports'),

  users: (params) => get('/api/admin/users', params),
  user: (id) => get(`/api/admin/users/${id}`),
  suspendUser: (id) => post(`/api/admin/users/${id}/suspend`),
  reactivateUser: (id) => post(`/api/admin/users/${id}/reactivate`),

  applications: (params) => get('/api/admin/instructor-applications', params),
  application: (id) => get(`/api/admin/instructor-applications/${id}`),
  approveApplication: (id) => post(`/api/admin/instructor-applications/${id}/approve`),
  rejectApplication: (id, reason) => post(`/api/admin/instructor-applications/${id}/reject`, { rejection_reason: reason }),

  courses: (params) => get('/api/admin/courses', params),
  course: (id) => get(`/api/admin/courses/${id}`),
  archiveCourse: (id) => post(`/api/admin/courses/${id}/archive`),
  restoreCourse: (id) => post(`/api/admin/courses/${id}/restore`),

  categories: () => get('/api/admin/categories'),
  createCategory: (details) => post('/api/admin/categories', details),
  updateCategory: (id, details) => api.put(`/api/admin/categories/${id}`, details).then((response) => response.data),
  deleteCategory: (id) => api.delete(`/api/admin/categories/${id}`).then((response) => response.data),

  payments: (params) => get('/api/admin/payments', params),
}

// The first validation message, or the server's message, or a plain fallback.
export function messageOf(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  const firstField = data?.errors && Object.values(data.errors)[0]
  if (firstField?.[0]) return firstField[0]
  if (error?.response?.status === 409) return 'This was already reviewed by someone else. Reload to see the latest state.'
  if (data?.message) return data.message
  return error?.response ? fallback : 'Could not connect to the server.'
}

export const documentUrl = (id) => `${api.defaults.baseURL}/api/instructor-documents/${id}`
