import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AppHeader from '../components/common/AppHeader'

const descriptions = {
  student: 'Your learning space is ready. Courses you join will appear here.',
  instructor: 'Your teaching space is ready.',
  admin: 'Manage instructor applications from this space.',
}

export default function DashboardPage({ title }) {
  const user = useSelector((state) => state.auth.user)

  return (
    <div className="app-page">
      <AppHeader />
      <main className="page-container">
        <section className="dashboard-hero">
          <p className="role-label">{user.role}</p>
          <h1>{title}</h1>
          <p>Welcome, {user.name}.</p>
        </section>
        <section className="dashboard-section">
          <h2>Your studio</h2>
          <div className="empty-panel">
            <p>{descriptions[user.role]}</p>
            {user.role === 'admin' && <Link className="primary-button button-link" to="/admin/instructor-applications">Review instructor applications</Link>}
          </div>
        </section>
      </main>
    </div>
  )
}
