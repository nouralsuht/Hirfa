import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { fetchCurrentUser } from './features/auth/authSlice'
import AppRoutes from './routes/AppRoutes'

export default function App() {
  const dispatch = useDispatch()
  const { isInitialized, error, user } = useSelector((state) => state.auth)
  useEffect(() => { dispatch(fetchCurrentUser()) }, [dispatch])
  if (!isInitialized) return <main className="center-page" role="status">Loading your session…</main>
  if (error && !user) return <main className="center-page"><h1>Connection unavailable</h1><p>{error}</p><button onClick={() => dispatch(fetchCurrentUser())}>Try again</button></main>
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
