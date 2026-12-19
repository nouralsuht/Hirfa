import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, ListState } from '../../components/admin/ui'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { number, shortDate } from '../../features/learning/format'
import { submissionPhotoUrl } from '../../features/learning/learningService'
import { FormError } from './builder/parts'
import { useSave } from './builder/useSave'

function Review({ submission, queue, reloadQueue }) {
  const navigate = useNavigate()
  const dashboard = useOutletContext()
  const save = useSave()
  const [grade, setGrade] = useState('')
  const [feedback, setFeedback] = useState('')
  const [decision, setDecision] = useState('')

  const project = submission.project
  const waiting = submission.status === 'submitted'

  // Where this stage is in the list of waiting work, and which one comes next.
  const position = queue.findIndex((entry) => entry.id === submission.id)
  const next = queue.find((entry) => entry.id !== submission.id)

  async function decide(choice) {
    setDecision(choice)
    const result = await save.run(() =>
      instructorService.reviewSubmission(submission.id, {
        decision: choice,
        grade: choice === 'approve' && grade !== '' ? Number(grade) : null,
        feedback: feedback.trim() || null,
      }),
    )
    if (!result) return

    dashboard.reload()
    reloadQueue()
    const text = choice === 'approve' ? `Stage approved for ${submission.student.name}.` : `Revision requested from ${submission.student.name}.`
    if (next) navigate(`/instructor/grading/submissions/${next.id}`, { replace: true })
    else navigate('/instructor/grading', { state: { notice: { tone: 'good', text: `${text} Nothing else is waiting.` } } })
  }

  return (
    <div className="ad-page">
      <header className="cb-top">
        <Link to="/instructor/grading" className="ad-back">
          <AdminIcon name="arrowLeft" size={18} />
          Back to Grading
        </Link>
        <div className="cb-top-title">
          <strong>Submission Grading · {submission.student.name}</strong>
          {waiting && position >= 0 && <span className="ad-chip">{position + 1} of {queue.length} Pending</span>}
        </div>
      </header>

      <div className="gr-layout">
        <section className="ad-card">
          <div>
            <h2>{project.title} · Stage {submission.stage_number} of {project.total_stages}</h2>
            <p className="ad-muted">Submitted {shortDate(submission.submitted_at)} · {submission.student.name}</p>
          </div>

          <a href={submissionPhotoUrl(submission.id)} target="_blank" rel="noreferrer" className="in-photo gr-photo" title="Open the full photo">
            <img src={submissionPhotoUrl(submission.id)} alt={`Stage ${submission.stage_number} photo by ${submission.student.name}`} />
          </a>

          <div>
            <h3 className="ad-eyebrow">Student Studio Notes</h3>
            <p className="ad-prose">{submission.description ? `"${submission.description}"` : 'The student did not add notes.'}</p>
          </div>
        </section>

        <aside className="ad-card gr-review">
          <div>
            <p className="ad-eyebrow">Instructor Review</p>
            <h2>Grade & Feedback</h2>
          </div>

          {waiting ? (
            <>
              <label className="ad-field">
                <span>Stage Score (optional)</span>
                <div className="gr-score">
                  <input type="number" min="0" max={project.max_grade} step="any" value={grade} onChange={(event) => setGrade(event.target.value)} aria-describedby="score-max" />
                  <span id="score-max">/ {project.max_grade} points max</span>
                </div>
                <small>Passing grade: {project.passing_grade}</small>
              </label>

              {submission.ai_feedback && (
                <div className="gr-suggestion">
                  <div>
                    <strong>
                      <AdminIcon name="spark" size={16} />
                      AI Suggested Feedback
                    </strong>
                    <button type="button" className="cb-link" onClick={() => setFeedback(submission.ai_feedback)}>Use suggestion</button>
                  </div>
                  <p>{submission.ai_feedback}</p>
                </div>
              )}

              <label className="ad-field">
                <span>Instructor Feedback</span>
                <textarea rows={6} maxLength={5000} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="What went well, and what to fix…" />
                <small>Needed when you request a revision, so the student knows what to change.</small>
              </label>

              <FormError error={save.error} />

              <div className="gr-actions">
                <button type="button" className="pill-button is-outline" disabled={save.busy || !feedback.trim()} onClick={() => decide('revision')}>
                  <AdminIcon name="edit" size={18} />
                  {save.busy && decision === 'revision' ? 'Saving…' : 'Request revision'}
                </button>
                <button type="button" className="pill-button" disabled={save.busy} onClick={() => decide('approve')}>
                  <AdminIcon name="check" size={18} />
                  {save.busy && decision === 'approve' ? 'Saving…' : 'Approve'}
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                <Badge status={submission.status === 'graded' ? 'approved' : 'rejected'} label={submission.status === 'graded' ? 'Approved' : 'Revision requested'} />
              </p>
              <p className="ad-muted">Reviewed {shortDate(submission.graded_at)}. This stage was already reviewed, so it cannot be changed here.</p>
              {submission.grade !== null && <p><strong>Score:</strong> {number(submission.grade)} / {project.max_grade}</p>}
              {submission.feedback && <p className="ad-prose">{submission.feedback}</p>}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

// Grade one project stage: the photo and notes on the left, the review on the right.
export default function SubmissionGradingPage() {
  const { submissionId } = useParams()
  const details = useLoad(`submission-${submissionId}`, () => instructorService.submission(submissionId))
  const pending = useLoad('submissions', instructorService.submissions)

  // While the next submission loads, the old one is still in "data".
  const submission = String(details.data?.id) === submissionId ? details.data : null

  if (!submission || !pending.data) {
    const source = !submission ? details : pending
    return (
      <div className="ad-page">
        <ListState loading={source.loading} error={source.error} onRetry={source.reload} />
      </div>
    )
  }

  return <Review key={submission.id} submission={submission} queue={pending.data.data} reloadQueue={pending.reload} />
}
