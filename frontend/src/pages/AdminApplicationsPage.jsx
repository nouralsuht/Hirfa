import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

export default function AdminApplicationsPage() {
  const [status, setStatus] = useState('')
  const [applications, setApplications] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)

  useEffect(() => {
    let active = true
    api.get('/api/admin/instructor-applications', { params: { ...(status ? { status } : {}), page } })
      .then(({ data }) => { if (active) { setApplications(data.data); setLastPage(data.last_page) } })
      .catch(() => { if (active) setError('Could not load applications.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [status, page])

  return <main className="content-page"><Link to="/admin/dashboard">← Admin dashboard</Link><section className="content-card"><h1>Instructor applications</h1><label>Status <select value={status} onChange={(event) => { setLoading(true); setError(''); setPage(1); setStatus(event.target.value) }}><option value="">All</option><option value="pending">Under review</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
    {loading ? <p role="status">Loading applications…</p> : error ? <p role="alert">{error}</p> : applications.length ? <ul className="application-list">{applications.map((profile) => <li key={profile.id}><Link to={`/admin/instructor-applications/${profile.id}`}>{profile.user.name}</Link><span>{profile.specialization}</span><strong>{profile.approval_status}</strong></li>)}</ul> : <p>No applications found.</p>}
    {lastPage > 1 && <nav className="pagination" aria-label="Application pages"><button disabled={page === 1 || loading} onClick={() => { setLoading(true); setPage(page - 1) }}>Previous</button><span>Page {page} of {lastPage}</span><button disabled={page === lastPage || loading} onClick={() => { setLoading(true); setPage(page + 1) }}>Next</button></nav>}</section></main>
}
