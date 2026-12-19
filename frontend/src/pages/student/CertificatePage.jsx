import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Logo } from '../../components/site/SiteHeader'
import Icon from '../../components/student/Icon'
import PageState from '../../components/student/PageState'
import StudentHeader from '../../components/student/StudentHeader'
import { longDate } from '../../features/learning/format'
import { learningService, messageOf } from '../../features/learning/learningService'

export default function CertificatePage() {
  const { certificateId } = useParams()
  const [state, setState] = useState(null) // the certificate, or { error }
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let ignore = false

    learningService
      .certificate(certificateId)
      .then((data) => !ignore && setState(data))
      .catch((error) => !ignore && setState({ error: messageOf(error) }))

    return () => {
      ignore = true
    }
  }, [certificateId])

  if (!state || state.error) {
    return (
      <div className="site student">
        <StudentHeader active="certificates" />
        <PageState error={state?.error} />
      </div>
    )
  }

  const certificate = state

  async function copyId() {
    try {
      await navigator.clipboard.writeText(certificate.certificate_code)
      setToast('Certificate ID copied to the clipboard.')
    } catch {
      setToast(`Your certificate ID is ${certificate.certificate_code}.`)
    }
  }

  return (
    <div className="site student">
      <StudentHeader active="certificates">
        <Link to="/student/dashboard" className="pill-button is-outline">
          <Icon name="arrowLeft" size={18} />
          Back to My Learning
        </Link>
      </StudentHeader>

      <main className="st-certificate-page">
        <section className="st-page-head st-no-print">
          <div>
            <span className="st-chip is-caps">
              <Icon name="checkCircle" size={15} />
              Certificate of completion
            </span>
            <h1 className="headline">Your certificate</h1>
            <p className="st-muted">
              Awarded for completing <strong>{certificate.course_title}</strong>.
            </p>
          </div>
          <div className="st-actions">
            <button type="button" className="pill-button is-outline is-large" onClick={copyId}>
              <Icon name="copy" size={18} />
              Copy ID
            </button>
            <button type="button" className="pill-button is-large" onClick={() => window.print()}>
              <Icon name="print" size={18} />
              Print or Save as PDF
            </button>
          </div>
        </section>

        {toast && (
          <div className="st-toast st-no-print" role="status">
            <span>{toast}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setToast(null)}>
              <Icon name="close" size={18} />
            </button>
          </div>
        )}

        <section className="st-certificate" aria-label="Certificate of completion">
          <div className="st-certificate-inner">
            <p className="logo">
              <Logo />
            </p>
            <p className="st-muted is-small">The art of learning by hand</p>
            <span className="st-rule" aria-hidden="true" />
            <p className="st-certificate-kind">Certificate of Completion</p>
            <p className="st-muted">This certifies that</p>
            <h2>{certificate.student_name}</h2>
            <p className="st-muted st-certificate-text">
              has successfully completed all lessons, required quizzes and hands-on projects of the course
            </p>
            <p className="st-certificate-course">{certificate.course_title}</p>

            <div className="st-certificate-foot">
              <div>
                <strong>{certificate.instructor_name}</strong>
                <span className="st-muted is-small">Course instructor</span>
              </div>
              <div>
                <span className="st-over">Issue date</span>
                <strong>{longDate(certificate.issued_at)}</strong>
              </div>
              <div>
                <span className="st-over">Certificate ID</span>
                <strong className="st-certificate-code">{certificate.certificate_code}</strong>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
