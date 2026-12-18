import { Link } from 'react-router-dom'

export default function TermsPage({ instructor = false }) {
  return <main className="content-page"><span className="brand">Hirfa</span><article className="content-card"><p className="eyebrow">Draft for review</p><h1>{instructor ? 'Instructor Terms and Conditions' : 'Terms and Conditions'}</h1><p>Placeholder terms. Final legal text will replace this page before production use.</p><p>By using Hirfa, you agree to use the platform respectfully, provide accurate information, and protect your account credentials.</p>{instructor && <p>Instructor applicants agree to submit authentic qualifications and work samples. Applications are reviewed before teaching access is granted.</p>}<Link to={instructor ? '/instructor/pending' : '/register'}>Back</Link></article></main>
}
