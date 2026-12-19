import { useState } from 'react'
import { Badge, ListState, PageHead, Pager, Person, SearchBox, StatCard } from '../../components/admin/ui'
import { adminService } from '../../features/admin/adminService'
import { count, money, title } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { shortDate } from '../../features/learning/format'

export default function AdminPaymentsPage() {
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [missing, setMissing] = useState(false)
  const [page, setPage] = useState(1)

  const filters = { status: missing ? '' : status, search, missing_enrollment: missing ? 1 : '', page }
  const list = useLoad(JSON.stringify(filters), () => adminService.payments(filters))
  const summary = list.data?.summary
  const payments = list.data?.payments.data || []

  function filter(change) {
    change()
    setPage(1)
  }

  return (
    <div className="ad-page">
      <PageHead
        eyebrow="Finance"
        heading="Payments"
        lead="Follow course purchases and find the payments that look wrong."
      />

      {summary && (
        <section className="ad-stats is-four" aria-label="Payment numbers">
          <StatCard label="Revenue" icon="card" value={money(summary.revenue)} note="Completed payments" />
          <StatCard label="Pending" icon="refresh" value={count(summary.pending)} />
          <StatCard label="Failed" icon="block" value={count(summary.failed)} />
          <StatCard label="Paid, No Access" icon="warning" value={count(summary.missing_enrollment)} note="Completed payments without an enrollment" />
        </section>
      )}

      <section className="ad-toolbar">
        <SearchBox value={search} onSearch={(value) => filter(() => setSearch(value))} placeholder="Search by transaction ID…" />
        <label className="ad-select">
          <span className="visually-hidden">Filter by status</span>
          <select value={missing ? '' : status} disabled={missing} onChange={(event) => filter(() => setStatus(event.target.value))}>
            <option value="">All Statuses</option>
            <option value="completed">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </label>
        <label className="ad-check">
          <input type="checkbox" checked={missing} onChange={(event) => filter(() => setMissing(event.target.checked))} />
          Paid but no access
        </label>
      </section>

      <section className="ad-card is-table">
        {list.loading || list.error || payments.length === 0 ? (
          <ListState loading={list.loading} error={list.error} onRetry={list.reload} empty="No payments match these filters." />
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>Student</th><th>Course</th><th>Transaction</th><th>Method</th><th>Date</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td><Person name={payment.student?.name || 'Deleted user'} detail={payment.student?.email} /></td>
                    <td>{payment.course?.title || '–'}</td>
                    <td><code>{payment.transaction_id || '–'}</code></td>
                    <td>{payment.payment_method ? title(payment.payment_method) : '–'}</td>
                    <td className="ad-nowrap">{shortDate(payment.paid_at || payment.created_at)}</td>
                    <td className="ad-number">{money(payment.amount, payment.currency)}</td>
                    <td><Badge status={payment.status} label={payment.status === 'completed' ? 'Paid' : undefined} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!list.loading && <Pager list={list.data?.payments} noun="payments" onChange={setPage} />}
      </section>
    </div>
  )
}
