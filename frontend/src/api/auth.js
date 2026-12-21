import api from './axios'

// Laravel needs a CSRF cookie before any login or register request.
function getCsrfCookie() {
  return api.get('/sanctum/csrf-cookie')
}

// data: { name, email, password, password_confirmation, role, specialization }
// specialization is only needed when role is "instructor".
export async function register(data) {
  await getCsrfCookie()
  const response = await api.post('/register', data)
  return response.data // { user, redirect_to }
}

// data: { email, password }
export async function login(data) {
  await getCsrfCookie()
  const response = await api.post('/login', data)
  return response.data // { user, redirect_to }
}

export async function logout() {
  await api.post('/logout')
}

// Returns { user, redirect_to }, or null when nobody is logged in.
export async function getUser() {
  try {
    const response = await api.get('/api/user')
    return response.data
  } catch (error) {
    if (error.response?.status === 401) { //unauthenticated
      return null
    }
    throw error
  }
}
