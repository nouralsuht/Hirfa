import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import AppHeader from '../components/common/AppHeader'

export default function AdminApplicationsPage() {
  const [status, setStatus] = useState('')
  const [applications, setApplications] = useState([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    api.get('/api/admin/instructor-applications', {
      params: { ...(status ? { status } : {}), page },
    }).then(({ data }) => {
      if (!active) return
      setApplications(data.data)
      setLastPage(data.last_page)
    }).catch(() => {
      if (active) setError('Could not load applications. Please try again.')
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => { active = false }
  }, [status, page])

  function changeStatus(event) {
    setStatus(event.target.value)
    setPage(1)
    setLoading(true)
    setError('')
  }

  function changePage(nextPage) {
    setPage(nextPage)
    setLoading(true)
    setError('')
  }

  return (
    <div className="app-page">
      <AppHeader />
      <main className="page-container content-page">
        <Link className="back-link" to="/admin/dashboard">← Admin dashboard</Link>
        <div className="page-title-row">
          <div><h1>Instructor applications</h1><p>Review submitted portfolios and teaching experience.</p></div>
          <label className="filter-control">Status
            <select value={status} onChange={changeStatus}>
              <option value="">All applications</option>
              <option value="pending">Under review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
        </div>

        {loading && <p role="status" className="empty-panel">Loading applications…</p>}
        {error && <p role="alert" className="form-error">{error}</p>}
        {!loading && !error && applications.length === 0 && <p className="empty-panel">No applications found.</p>}
        {!loading && !error && applications.length > 0 && (
          <ul className="application-list">
            {applications.map((profile) => (
              <li key={profile.id}>
                <div><Link to={`/admin/instructor-applications/${profile.id}`}>{profile.user.name}</Link><p>{profile.specialization}</p></div>
                <span className="status-tag">{profile.approval_status}</span>
              </li>
            ))}
          </ul>
        )}

        {lastPage > 1 && <nav className="pagination" aria-label="Application pages">
          <button type="button" disabled={page === 1 || loading} onClick={() => changePage(page - 1)}>Previous</button>
          <span>Page {page} of {lastPage}</span>
          <button type="button" disabled={page === lastPage || loading} onClick={() => changePage(page + 1)}>Next</button>
        </nav>}
      </main>
    </div>
  )
}
