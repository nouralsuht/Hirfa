import api from '../../api/axios'

export const authService = {
  async login(credentials) {
    await api.get('/sanctum/csrf-cookie')
    const { data } = await api.post('/login', credentials)
    return data
  },
  async register(details) {
    await api.get('/sanctum/csrf-cookie')
    const { data } = await api.post('/register', details)
    return data
  },
  async currentUser() {
    const { data } = await api.get('/api/user')
    return data
  },
  async logout() {
    await api.post('/logout')
  },
}
