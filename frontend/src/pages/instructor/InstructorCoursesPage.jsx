import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, ListState, Notice, PageHead, Pager, StatCard, Tabs } from '../../components/admin/ui'
import { priceLabel } from '../../components/landing/price'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { useInstructorListParams } from '../../features/instructor/useInstructorListParams'
import { levelNames } from '../../features/learning/format'
import { fileUrl } from '../../features/learning/learningService'

// Every course of the instructor, published or not, each opening its own details page.
export default function InstructorCoursesPage() {
  const location = useLocation()
  const filters = useInstructorListParams()
  const list = useLoad(`courses-${filters.params}`, () => instructorService.courseList(Object.fromEntries(filters.params)))
  const [notice, setNotice] = useState(location.state?.notice || null)

  const response = list.loading ? null : list.data
  const courses = response?.items.data || []
  const summary = response?.summary
  const categories = response?.categories || []
  const status = filters.get('status')
  const search = filters.get('search')
  const categoryId = filters.get('category_id')
  const sort = filters.get('sort', 'recent')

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

      {!response ? (
        <ListState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <section className="ad-stats is-four" aria-label="Course numbers">
            <StatCard label="Total Courses" icon="book" value={count(summary.total)} />
            <StatCard label="Published" icon="check" value={count(summary.published)} note="Live for enrollment" />
            <StatCard label="Drafts" icon="edit" value={count(summary.draft)} note="In the Course Builder" />
            <StatCard label="Total Enrolled" icon="users" value={count(summary.enrollments)} note="Across all your courses" />
          </section>

          <div className="in-filter-panel">
            <Tabs
              label="Course status"
              value={status}
              onChange={(value) => filters.set('status', value)}
              tabs={[
                { value: '', label: 'All', count: summary.total },
                { value: 'published', label: 'Published', count: summary.published },
                { value: 'draft', label: 'Draft', count: summary.draft },
                ...(summary.archived ? [{ value: 'archived', label: 'Archived', count: summary.archived }] : []),
              ]}
            />
            <InstructorFilters
              label="Course filters"
              search={search}
              onSearch={(value) => filters.set('search', value)}
              placeholder="Search courses…"
              shown={response.items.total}
              total={summary.total}
              noun="courses"
              onClear={filters.clear}
              debounce
              perPage={filters.get('per_page', '10')}
              onPerPageChange={(value) => filters.set('per_page', value)}
            >
              <label className="ad-select">
                <span className="visually-hidden">Category</span>
                <select value={categoryId} onChange={(event) => filters.set('category_id', event.target.value)}>
                  <option value="">Category: All</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="ad-select">
                <span className="visually-hidden">Sort courses</span>
                <select value={sort} onChange={(event) => filters.set('sort', event.target.value)}>
                  <option value="recent">Sort: Recently updated</option>
                  <option value="students">Sort: Most students</option>
                  <option value="title">Sort: Title A–Z</option>
                </select>
              </label>
            </InstructorFilters>
          </div>

          {response.items.total === 0 ? (
            <div className="ad-card">
              <ListState empty={summary.total === 0 ? 'You have no courses yet. Add your first course to start building it.' : 'No courses match these filters.'} />
            </div>
          ) : (
            <>
            <section className="in-courses">
              {courses.map((course) => (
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
            <div className="ad-card in-pager"><Pager list={response.items} noun="courses" onChange={(page) => filters.set('page', page)} /></div>
            </>
          )}
        </>
      )}
    </div>
  )
}
