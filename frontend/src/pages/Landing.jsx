import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ceramicsPhoto from '../assets/hero-ceramics.jpg'
import craftsVideo from '../assets/hero-crafts.mp4'
import crochetPhoto from '../assets/hero-crochet.jpg'
import paintingPhoto from '../assets/hero-painting.jpg'
import potteryPhoto from '../assets/hero-pottery.jpg'
import workbenchPhoto from '../assets/stitch-crafts.jpg'
import ClassCard from '../components/landing/ClassCard'
import CraftIcon from '../components/landing/CraftIcon'
import SiteFooter from '../components/site/SiteFooter'
import SiteHeader from '../components/site/SiteHeader'
import { destinationFor, selectUser } from '../features/auth/authSelectors'
import {
  clearFilters,
  fetchCategories,
  fetchCourses,
  selectCatalogReady,
  selectCategories,
  selectCourses,
  selectCoursesStatus,
  selectFilters,
  selectIsSample,
  setFilter,
} from '../features/catalog/catalogSlice'
import './Landing.css'

const benefits = [
  'Step-by-step video lessons, from beginner to advanced.',
  'Taught by makers who are approved before they teach.',
  'Quizzes and guided projects, with feedback from your instructor.',
  'A certificate to celebrate every course you finish.',
]

const journey = [
  {
    photo: crochetPhoto,
    alt: 'Hands crocheting a beige piece next to balls of yarn',
    title: 'Watch and learn',
    text: 'Follow each lesson at your own pace. Pause, replay, and pick up where you left off.',
  },
  {
    photo: potteryPhoto,
    alt: 'Hands painting leaves and flowers on a clay pot',
    title: 'Make your project',
    text: 'See the materials you need, check yourself with quizzes, and build a real piece stage by stage.',
  },
  {
    photo: workbenchPhoto,
    alt: 'A crocheted bag, yarn, embroidery hoops and pottery on a workbench',
    title: 'Share your work',
    text: 'Submit your finished project, get feedback from your instructor, and earn your certificate.',
  },
]

const crafts = [
  { photo: crochetPhoto, alt: 'Hands crocheting with beige yarn', title: 'Fiber and yarn', text: 'Crochet, knitting, embroidery and macramé' },
  { photo: ceramicsPhoto, alt: 'A potter painting a small vase', title: 'Clay and ceramics', text: 'Hand-building, wheel throwing and glazing' },
  { photo: paintingPhoto, alt: 'An artist painting at an easel', title: 'Paint and colour', text: 'Painting, decorating and finishing by hand' },
]

const reasons = [
  { title: 'Learn at your pace', text: 'Lessons are short videos you can pause and replay. Your progress is saved, so you can stop mid-row and come back later.' },
  { title: 'Know before you start', text: 'Every course lists its level, its price and the materials you will need, so there are no surprises after you enrol.' },
  { title: 'Feedback on real work', text: 'You do not just watch. You submit your project in stages and your instructor reviews what you actually made.' },
  { title: 'Something to show for it', text: 'Finish a course and you leave with a handmade piece and a certificate with your name on it.' },
]

const questions = [
  {
    question: 'What is Hirfa?',
    answer: 'Hirfa is an online learning platform for handmade crafts. Makers teach courses in crafts such as crochet, pottery, embroidery, candle making and jewelry, and students learn by following video lessons and making real projects.',
  },
  {
    question: 'What is included in a course?',
    answer: 'Each course has video lessons, a list of the materials you need, quizzes to check what you learned, and a project you submit for feedback. When you finish, you receive a certificate.',
  },
  {
    question: 'How much do courses cost?',
    answer: 'Each course has its own price in JOD, shown on the course before you enrol. Some courses are free. Creating an account costs nothing.',
  },
  {
    question: 'Can I teach on Hirfa?',
    answer: 'Yes. Apply as an instructor with your specialisation. Once your application is approved, you can build courses with lessons, material lists, quizzes and projects, and review your students’ work.',
  },
]

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  )
}

function Landing() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const user = useSelector(selectUser)
  const category = useSelector(selectFilters).category
  const categories = useSelector(selectCategories)
  const courses = useSelector(selectCourses)
  const coursesStatus = useSelector(selectCoursesStatus)
  const isSample = useSelector(selectIsSample)
  const ready = useSelector(selectCatalogReady)
  const [saved, setSaved] = useState([])
  const [open, setOpen] = useState([0])

  // The home page starts from the plain, unfiltered catalog.
  useEffect(() => {
    dispatch(clearFilters())
    dispatch(fetchCategories())
  }, [dispatch])

  // The craft tabs above the course grid set the category filter.
  useEffect(() => {
    dispatch(fetchCourses())
  }, [dispatch, category])

  // Links such as /#faq scroll to their section.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [location.hash, ready])

  // There is no course page yet, so a course leads to sign up (or the dashboard).
  const courseLink = user ? destinationFor(user) : '/register'
  const loading = !ready || (coursesStatus === 'loading' && !isSample)
  const courseCount = categories.reduce((sum, item) => sum + (item.courses_count || 0), 0)

  const stats = [
    { value: ready ? categories.length : '–', label: 'Craft Categories', text: 'From clay to thread' },
    courseCount > 0
      ? { value: courseCount, label: courseCount === 1 ? 'Course' : 'Courses', text: 'Step-by-step video workshops' }
      : { value: 'New', label: 'Courses', text: 'The first workshops are on their way' },
    { value: '3', label: 'Skill Levels', text: 'Beginner, intermediate and advanced' },
    { value: '24/7', label: 'Self-Paced', text: 'Learn whenever it suits you' },
  ]

  function browse(slug) {
    dispatch(setFilter({ name: 'category', value: slug }))
    navigate('/courses')
    window.scrollTo(0, 0)
  }

  function pickTab(slug) {
    dispatch(setFilter({ name: 'category', value: slug }))
  }

  function startSignUp(event) {
    event.preventDefault()
    navigate('/register', { state: { email: new FormData(event.currentTarget).get('email').trim() } })
  }

  function toggle(list, setList, item) {
    setList(list.includes(item) ? list.filter((other) => other !== item) : [...list, item])
  }

  return (
    <div className="site landing">
      <SiteHeader />

      <main>
        {/* 1. headline, sign-up card and photo collage */}
        <section className="site-container hero">
          <div className="hero-text">
            <div className="hero-copy">
              <p className="eyebrow">The art of learning by hand</p>
              <h1>Creative classes taught by makers who love their craft</h1>
              <p className="hero-lead">
                Join Hirfa for free. Learn crochet, pottery, painting and more through video lessons and hands-on
                projects.
              </p>
            </div>

            {user ? (
              <div className="signup-card">
                <Link to={destinationFor(user)} className="pill-button is-large">
                  {user.role === 'student' ? 'Continue Learning' : 'Go to My Dashboard'}
                </Link>
                <Link to="/courses" className="signup-option">
                  Explore Courses
                </Link>
              </div>
            ) : (
              <div className="signup-card">
                <Link to="/register" className="signup-option">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="8.5" r="3.5" />
                    <path d="M5 19.5c1-3.3 3.7-5 7-5s6 1.7 7 5" />
                  </svg>
                  Sign up as a Student
                </Link>
                <Link to="/instructor/register" className="signup-option">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 20l1-4L16 5l3 3L8 19z" />
                    <path d="M14 7l3 3" />
                  </svg>
                  Apply as an Instructor
                </Link>
                <p className="signup-or">
                  <span>or</span>
                </p>
                <form onSubmit={startSignUp}>
                  <input type="email" name="email" required placeholder="Enter your email address" aria-label="Email address" autoComplete="email" />
                  <button type="submit" className="pill-button is-large">
                    Start Learning for Free
                  </button>
                </form>
                <p className="signup-terms">
                  By signing up you agree to Hirfa&apos;s <Link to="/terms">Terms of Service</Link>.
                </p>
              </div>
            )}
          </div>

          <div className="mosaic">
            <div className="mosaic-column">
              <figure className="mosaic-tile is-wide">
                {/* The photo stays under the video: it shows while the video loads,
                    and instead of it for visitors who asked for less motion. */}
                <img src={workbenchPhoto} alt="A crocheted bag, yarn, embroidery hoops and pottery on a workbench" />
                <video src={craftsVideo} poster={workbenchPhoto} autoPlay muted loop playsInline preload="metadata" aria-label="Hands crocheting, then shaping a clay bowl on a pottery wheel" />
                <figcaption>Made by Hand</figcaption>
              </figure>
              <div className="mosaic-pair">
                <figure className="mosaic-tile">
                  <img src={potteryPhoto} alt="Hands painting leaves and flowers on a clay pot" />
                  <figcaption>Pottery</figcaption>
                </figure>
                <figure className="mosaic-tile">
                  <img src={ceramicsPhoto} alt="A potter painting coloured shapes on a small vase" />
                  <figcaption>Ceramics</figcaption>
                </figure>
              </div>
            </div>
            <div className="mosaic-column">
              <figure className="mosaic-tile is-short">
                <img src={paintingPhoto} alt="An artist painting at an easel in her studio" />
                <figcaption>Painting</figcaption>
              </figure>
              <Link to="/courses" className="mosaic-tile is-feature">
                <img src={crochetPhoto} alt="Hands crocheting a beige piece next to balls of yarn" />
                <span>
                  <small>Start today</small>
                  <strong>Find your first course</strong>
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. category strip */}
        {ready && categories.length > 0 && (
          <section className="site-container category-strip" aria-label="Craft categories">
            {/* The line moves by itself. The list is there twice, one after the other,
                so the movement can loop without a jump; the copy is hidden from
                screen readers and from the Tab key. */}
            <div className="category-track" style={{ '--strip-time': `${categories.length * 5}s` }}>
              {[false, true].map((copy) => (
                <ul key={String(copy)} aria-hidden={copy || undefined}>
                  {categories.map((item) => (
                    <li key={item.id}>
                      <button type="button" tabIndex={copy ? -1 : undefined} onClick={() => browse(item.slug)}>
                        <span>{item.image ? <img src={item.image} alt="" /> : <CraftIcon slug={item.slug} size={22} />}</span>
                        {item.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </section>
        )}

        {/* 3. what you get, and four figures */}
        <section className="site-container band">
          <div className="easy-panel">
            <div>
              <h2 className="headline">Creative learning made easy</h2>
              <ul className="check-list">
                {benefits.map((benefit) => (
                  <li key={benefit}>
                    <span>
                      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                      </svg>
                    </span>
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>

            <ul className="stat-grid">
              {stats.map((stat) => (
                <li key={stat.label}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                  <small>{stat.text}</small>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4. courses, filtered by the craft tabs */}
        <section className="site-container band is-small" id="explore-courses">
          <div className="section-head">
            <h2 className="headline">Explore inspiring online courses</h2>
            <Link to="/courses" className="text-link" onClick={() => window.scrollTo(0, 0)}>
              Browse All Classes <Arrow />
            </Link>
          </div>

          <div className="course-tabs" role="group" aria-label="Filter courses by craft">
            <button type="button" aria-pressed={!category} onClick={() => pickTab('')}>
              Featured
            </button>
            {(ready ? categories : []).slice(0, 7).map((item) => (
              <button key={item.id} type="button" aria-pressed={category === item.slug} onClick={() => pickTab(item.slug)}>
                {item.name}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="class-grid" aria-hidden="true">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="course-skeleton" />
              ))}
            </div>
          ) : courses.length > 0 ? (
            <div className="class-grid">
              {courses.slice(0, 8).map((course) => (
                <ClassCard
                  key={course.id}
                  course={course}
                  to={isSample ? courseLink : `/courses/${course.id}`}
                  saved={saved.includes(course.id)}
                  onToggleSaved={() => toggle(saved, setSaved, course.id)}
                />
              ))}
            </div>
          ) : (
            <p className="grid-empty">
              {coursesStatus === 'failed'
                ? 'The courses could not be loaded right now. Please try again in a moment.'
                : 'There are no courses in this craft yet. Try another one.'}
            </p>
          )}

          {isSample && <p className="sample-note">Sample courses, shown until the first real course is published.</p>}
        </section>

        {/* 5. dark panel: how learning works */}
        <section className="site-container band" id="how-it-works">
          <div className="dark-panel">
            <div className="section-head">
              <div>
                <p className="eyebrow">How Hirfa works</p>
                <h2 className="headline">From first lesson to finished piece</h2>
              </div>
              <Link to={user ? '/courses' : '/register'} className="pill-button is-light">
                {user ? 'Explore Courses' : 'Join Hirfa'}
              </Link>
            </div>

            <ol className="journey-grid">
              {journey.map((step) => (
                <li key={step.title}>
                  <img src={step.photo} alt={step.alt} loading="lazy" />
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. tall photo cards */}
        <section className="site-container band is-small">
          <div className="section-intro">
            <h2 className="headline">Learn from creative experts</h2>
            <p>
              Hirfa instructors are working makers. Each one applies with their specialisation and is approved before
              they teach, so you learn from people who practise the craft.
            </p>
          </div>

          <div className="craft-grid">
            {crafts.map((craft) => (
              <Link key={craft.title} to="/courses" className="craft-card" onClick={() => window.scrollTo(0, 0)}>
                <img src={craft.photo} alt={craft.alt} loading="lazy" />
                <span>
                  <small>Explore</small>
                  <strong>{craft.title}</strong>
                  {craft.text}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 7. four reasons */}
        <section className="site-container band">
          <h2 className="headline reasons-title">Why learn with Hirfa</h2>

          <ul className="reason-grid">
            {reasons.map((reason) => (
              <li key={reason.title}>
                <p>{reason.text}</p>
                <strong>{reason.title}</strong>
              </li>
            ))}
          </ul>
        </section>

        {/* 8. become an instructor */}
        <section className="site-container band is-last" id="teach">
          <div className="teach-panel">
            <div>
              <p className="eyebrow">For makers who teach</p>
              <h2 className="headline">Teach your craft on Hirfa</h2>
              <p>
                Apply with your specialisation. Once approved, build courses with lessons, material lists, quizzes and
                projects, and review your students&apos; work.
              </p>
              <Link to="/instructor/register" className="pill-button is-large">
                Become an Instructor
              </Link>
            </div>
            <img src={ceramicsPhoto} alt="A potter painting a small vase in her studio" loading="lazy" />
          </div>
        </section>

        {/* 9. questions */}
        <section className="site-container band is-last" id="faq">
          <div className="faq">
            <h2 className="headline">Frequently asked questions</h2>

            {questions.map((item, index) => {
              const isOpen = open.includes(index)

              return (
                <div key={item.question} className="faq-item">
                  <h3>
                    <button type="button" aria-expanded={isOpen} aria-controls={`faq-${index}`} onClick={() => toggle(open, setOpen, index)}>
                      {item.question}
                      <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 8l5 5 5-5" />
                      </svg>
                    </button>
                  </h3>
                  <p id={`faq-${index}`} hidden={!isOpen}>
                    {item.answer}
                  </p>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

export default Landing
