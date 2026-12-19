import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, ListState, Notice, PageHead, Pager, StatCard, Tabs } from '../../components/admin/ui'
import { priceLabel } from '../../components/landing/price'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { usePages } from '../../features/admin/usePages'
import { instructorService } from '../../features/instructor/instructorService'
import { levelNames } from '../../features/learning/format'
import { fileUrl } from '../../features/learning/learningService'

const sorts = {
  recent: (a, b) => new Date(b.updated_at) - new Date(a.updated_at),
  students: (a, b) => b.enrollments_count - a.enrollments_count,
  title: (a, b) => a.title.localeCompare(b.title),
}

// Every course of the instructor, published or not, each opening its own details page.
export default function InstructorCoursesPage() {
  const location = useLocation()
  const list = useLoad('courses', instructorService.courses)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [sort, setSort] = useState('recent')
  const [notice, setNotice] = useState(location.state?.notice || null)

  const courses = list.data || []
  const categories = [...new Map(courses.filter((course) => course.category).map((course) => [course.category.id, course.category])).values()]
  const of = (wanted) => courses.filter((course) => course.status === wanted).length
  const shown = courses
    .filter((course) => !status || course.status === status)
    .filter((course) => !categoryId || String(course.category?.id) === categoryId)
    .filter((course) => [course.title, course.description, course.category?.name]
      .some((value) => value?.toLowerCase().includes(search.trim().toLowerCase())))
    .sort(sorts[sort])

  const { visible, pages, setPage } = usePages(shown, `${status}|${search}|${categoryId}|${sort}`, 9)

  return (
    <div className="ad-page">
      <PageHead
        eyebrow="Instructor Studio"
        heading="My Courses"
        lead="All published and draft craft courses in your studio. Open any course in the Course Builder to edit lessons or add new sections."
      >
        <Link to="/instructor/courses/new" className="pill-button">
          <AdminIcon name="plus" size={18} />
          Add New Course
        </Link>
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {!list.data ? (
        <ListState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <section className="ad-stats is-four" aria-label="Course numbers">
            <StatCard label="Total Courses" icon="book" value={count(courses.length)} />
            <StatCard label="Published" icon="check" value={count(of('published'))} note="Live for enrollment" />
            <StatCard label="Drafts" icon="edit" value={count(of('draft'))} note="In the Course Builder" />
            <StatCard label="Total Enrolled" icon="users" value={count(courses.reduce((sum, course) => sum + course.enrollments_count, 0))} note="Across all your courses" />
          </section>

          <div className="in-filter-panel">
            <Tabs
              label="Course status"
              value={status}
              onChange={setStatus}
              tabs={[
                { value: '', label: 'All', count: courses.length },
                { value: 'published', label: 'Published', count: of('published') },
                { value: 'draft', label: 'Draft', count: of('draft') },
                ...(of('archived') ? [{ value: 'archived', label: 'Archived', count: of('archived') }] : []),
              ]}
            />
            <InstructorFilters
              label="Course filters"
              search={search}
              onSearch={setSearch}
              placeholder="Search courses…"
              shown={shown.length}
              total={courses.length}
              noun="courses"
              onClear={() => { setStatus(''); setSearch(''); setCategoryId(''); setSort('recent') }}
            >
              <label className="ad-select">
                <span className="visually-hidden">Category</span>
                <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                  <option value="">Category: All</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="ad-select">
                <span className="visually-hidden">Sort courses</span>
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="recent">Sort: Recently updated</option>
                  <option value="students">Sort: Most students</option>
                  <option value="title">Sort: Title A–Z</option>
                </select>
              </label>
            </InstructorFilters>
          </div>

          {shown.length === 0 ? (
            <div className="ad-card">
              <ListState empty={courses.length === 0 ? 'You have no courses yet. Add your first course to start building it.' : 'No courses match these filters.'} />
            </div>
          ) : (
            <>
            <section className="in-courses">
              {visible.map((course) => (
                <article key={course.id} className="ad-card">
                  <div className="in-course-cover">
                    {course.thumbnail ? <img src={fileUrl(course.thumbnail)} alt="" loading="lazy" /> : <AdminIcon name="book" size={40} />}
                    <Badge status={course.status} />
                  </div>
                  <div className="in-course-body">
                    <p className="ad-eyebrow">{course.category?.name || 'No category'} · {levelNames[course.level] || course.level}</p>
                    <h2><Link to={`/instructor/courses/${course.id}`}>{course.title}</Link></h2>
                    <p className="in-course-text">{course.description || ''}</p>
                    <p className="ad-muted">
                      {count(course.enrollments_count)} {course.enrollments_count === 1 ? 'student' : 'students'} · {priceLabel(course.price)}
                    </p>
                    <Link to={`/instructor/courses/${course.id}`} className="pill-button is-outline">
                      <AdminIcon name="eye" size={18} />
                      Open Course
                    </Link>
                  </div>
                </article>
              ))}
            </section>
            <div className="ad-card in-pager"><Pager list={pages} noun="courses" onChange={setPage} /></div>
            </>
          )}
        </>
      )}
    </div>
  )
}
