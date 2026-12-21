import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { fetchCurrentUser } from './features/auth/authSlice'
import AppRoutes from './routes/AppRoutes'

export default function App() {
  const dispatch = useDispatch()
  const { isInitialized, initializationError, user } = useSelector((state) => state.auth)
  useEffect(() => { dispatch(fetchCurrentUser()) }, [dispatch])
  // Wait for session recovery so a refresh on a protected page does not redirect to login.
  if (!isInitialized) return <main className="center-page" role="status">Loading your session…</main>
  if (initializationError && !user) return <main className="center-page"><h1>Connection unavailable</h1><p>{initializationError}</p><button onClick={() => dispatch(fetchCurrentUser())}>Try again</button></main>
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
