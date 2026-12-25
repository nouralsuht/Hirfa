import { Link } from 'react-router-dom'
import BrandMark from '../components/common/BrandMark'

export default function TermsPage({ instructor = false }) {
  return (
    <div className="app-page">
      <header className="site-header">
        <div className="site-header-inner"><span className="brand-mark"><BrandMark size={40} /> <span className="brand-word">Hirfa</span></span></div>
      </header>
      <main className="page-container terms-page">
        <article className="detail-panel">
          <p className="status-tag">Draft for review</p>
          <h1>{instructor ? 'Instructor Terms and Conditions' : 'Terms and Conditions'}</h1>
          <p>Placeholder terms. Final legal text will replace this page before production use.</p>
          <p>By using Hirfa, you agree to use the platform respectfully, provide accurate information, and protect your account credentials.</p>
          {instructor && <p>Instructor applicants agree to submit authentic qualifications and work samples. Applications are reviewed before teaching access is granted.</p>}
          <Link className="back-link" to={instructor ? '/instructor/pending' : '/register'}>Back</Link>
        </article>
      </main>
    </div>
  )
}
