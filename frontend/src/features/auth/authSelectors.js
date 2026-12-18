export const selectUser = (state) => state.auth.user
export const selectIsAuthenticated = (state) => Boolean(state.auth.user)
export const selectRole = (state) => state.auth.user?.role
export const selectApprovalStatus = (state) => state.auth.user?.approval_status
export const selectAuthLoading = (state) => state.auth.isLoading
export const selectAuthError = (state) => state.auth.error

export const destinationFor = (user) => {
  if (user?.role === 'student') return '/student/dashboard'
  if (user?.role === 'admin') return '/admin/dashboard'
  if (user?.role === 'instructor') {
    if (user.approval_status === 'approved') return '/instructor/dashboard'
    if (user.approval_status === 'rejected') return '/instructor/rejected'
    return '/instructor/pending'
  }
  return '/login'
}

export const loginFor = (role) => ({
  student: '/login', instructor: '/instructor/login', admin: '/admin/login',
})[role] || '/login'
