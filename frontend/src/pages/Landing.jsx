import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import YarnBall3D from '../components/YarnBall3D'
import './Landing.css'

const crafts = [
  { name: 'Pottery', text: 'Hand-building, wheel throwing and glazing.', color: 'terracotta' },
  { name: 'Crochet & knitting', text: 'From your first chain to a finished piece.', color: 'sand' },
  { name: 'Embroidery', text: 'Simple stitches that turn into detailed work.', color: 'olive' },
  { name: 'Macramé', text: 'Wall hangings and plant hangers from knots.', color: 'rose' },
  { name: 'Candle making', text: 'Pouring, scenting and setting your own candles.', color: 'maroon' },
  { name: 'Jewelry', text: 'Beads, wire and clay pieces you can wear.', color: 'sand' },
]

const steps = [
  {
    title: 'Choose a course',
    text: 'Every course lists the materials you need and what they cost, so you can gather everything before the first lesson.',
  },
  {
    title: 'Learn lesson by lesson',
    text: 'Follow video lessons you can pause and replay. Your progress is saved, so you continue where you stopped.',
  },
  {
    title: 'Make the project',
    text: 'Submit your work stage by stage, get feedback from your instructor, and earn a certificate when you finish.',
  },
]

function Landing() {
  return (
    <div className="landing">
      <Navbar />

      <main>
        <section className="hero">
          <div className="container hero-inner">
            <div className="hero-text">
              <p className="eyebrow">Online craft courses</p>
              <h1>Learn a craft with your own hands.</h1>
              <p className="hero-lead">
                Hirfa is where makers teach pottery, crochet, embroidery and more. Follow the lessons at your own
                pace, make a real project, and get feedback on it.
              </p>
              <div className="hero-buttons">
                <Link to="/register" className="btn btn-primary">
                  Start learning
                </Link>
                <a href="#teach" className="btn btn-outline">
                  Teach on Hirfa
                </a>
              </div>
            </div>

            <div className="hero-art">
              <YarnBall3D />
            </div>
          </div>
        </section>

        <section className="crafts" id="crafts">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Crafts</p>
              <h2>Pick up something new</h2>
            </div>

            <div className="crafts-grid">
              {crafts.map((craft) => (
                <article key={craft.name} className={'craft-card craft-' + craft.color}>
                  <h3>{craft.name}</h3>
                  <p>{craft.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="steps" id="how-it-works">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2>From first lesson to finished piece</h2>
            </div>

            <ol className="steps-list">
              {steps.map((step, index) => (
                <li key={step.title} className="step">
                  <span className="step-number">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="teach" id="teach">
          <div className="container teach-inner">
            <div>
              <p className="eyebrow">For instructors</p>
              <h2>Good at a craft? Teach it.</h2>
            </div>
            <div className="teach-text">
              <p>
                Apply as an instructor and tell us what you specialise in. Once your profile is approved, you can
                build courses with lessons, material lists, quizzes and projects.
              </p>
              <Link to="/register" className="btn btn-light">
                Apply to teach
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <p className="footer-logo">Hirfa</p>
          <nav className="footer-links">
            <a href="#crafts">Crafts</a>
            <a href="#how-it-works">How it works</a>
            <a href="#teach">Teach</a>
            <Link to="/login">Log in</Link>
          </nav>
          <p className="footer-copy">© 2026 Hirfa</p>
        </div>
      </footer>
    </div>
  )
}

export default Landing
