import axios from 'axios'
import { loadCache } from '../features/admin/loadCache'

// One Axios instance for every request to the Laravel backend.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  withCredentials: true, // send the session cookie with every request
  withXSRFToken: true, // send the CSRF token that Laravel gives us in a cookie
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: { Accept: 'application/json' },
})

// If the session ended or the account got suspended, go back to the login page.
api.interceptors.response.use(
  (response) => {
    // Something was changed on the backend: what the pages loaded before may be old.
    if (response.config.method !== 'get') loadCache.clear()

    return response
  },
  (error) => {
    const status = error.response?.status
    const loggedOut = status === 401 && error.config?.url !== '/api/user'
    const suspended = status === 403 && error.response?.data?.suspended

    if ((loggedOut || suspended) && window.location.pathname !== '/login') {
      window.location.href = '/login'
    }

    return Promise.reject(error)
  },
)

export default api
