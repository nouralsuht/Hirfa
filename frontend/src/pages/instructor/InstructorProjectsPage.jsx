import { useState } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Confirm, ListState, Notice, PageHead, Pager, StatCard } from '../../components/admin/ui'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { useInstructorListParams } from '../../features/instructor/useInstructorListParams'
import { useSave } from './builder/useSave'

// Every hands-on project of the instructor, across all courses.
// A project opens in the project editor.
export default function InstructorProjectsPage() {
  const location = useLocation()
  const filters = useInstructorListParams()
  const list = useLoad(`projects-${filters.params}`, () => instructorService.projectList(Object.fromEntries(filters.params)))
  const remove = useSave()
  const [notice, setNotice] = useState(location.state?.notice || null)
  const [asking, setAsking] = useState(null) // the project about to be deleted

  const response = list.loading ? null : list.data
  const projects = response?.items.data || []
  const summary = response?.summary
  const courses = response?.courses || []
  const search = filters.get('search')
  const courseId = filters.get('course_id')
  const sort = filters.get('sort', 'recent')
  // How many stage photos wait for a grade (the same number as in the sidebar).
  const waiting = useOutletContext()?.data?.stats.pending_submissions || 0


  async function deleteProject() {
    const project = asking
    const result = await remove.run(() => instructorService.deleteProject(project.id))
    setAsking(null)
    if (result) {
      setNotice({ tone: 'good', text: `"${project.title}" is deleted.` })
      list.reload()
    } else {
      setNotice({ tone: 'bad', text: `Could not delete "${project.title}". Please try again.` })
    }
  }

  return (
    <div className="ad-page">
      <PageHead eyebrow="Instructor Studio" heading="Projects" lead="Hands-on craft assignments across your courses. Students send a photo for each stage, one stage after the other.">
        <Link to="/instructor/grading?work=projects" className="pill-button is-outline">
          <AdminIcon name="review" size={18} />
          Grade Projects{waiting > 0 ? ` (${count(waiting)})` : ''}
        </Link>
        <Link to="/instructor/projects/new" className="pill-button">
          <AdminIcon name="plus" size={18} />
          Create Project
        </Link>
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {response && (
        <section className="ad-stats is-four" aria-label="Project numbers">
          <StatCard label="Total Projects" icon="hammer" value={count(summary.total)} />
          <StatCard label="Courses" icon="book" value={count(summary.courses)} note="With a project" />
          <StatCard label="Submissions" icon="image" value={count(summary.submissions)} />
          <StatCard label="Waiting for Review" icon="review" value={count(summary.waiting)} />
        </section>
      )}

      {!response ? (
        <ListState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : summary.total === 0 ? (
        <div className="ad-card qe-empty">
          <AdminIcon name="hammer" size={40} />
          <h2>No Projects Yet</h2>
          <p className="ad-muted">Add a hands-on assignment to one of your courses. Guide students through its stages with an example photo and a clear passing grade.</p>
          <Link to="/instructor/projects/new" className="pill-button">
            <AdminIcon name="plus" size={18} />
            Create Project
          </Link>
        </div>
      ) : (
        <>
          <InstructorFilters
            label="Project filters"
            search={search}
            onSearch={(value) => filters.set('search', value)}
            placeholder="Search projects…"
            shown={response.items.total}
            total={summary.total}
            noun="projects"
            onClear={filters.clear}
            debounce
            perPage={filters.get('per_page', '10')}
            onPerPageChange={(value) => filters.set('per_page', value)}
          >
            <label className="ad-select">
              <span className="visually-hidden">Course</span>
              <select value={courseId} onChange={(event) => filters.set('course_id', event.target.value)}>
                <option value="">Course: All courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Sort projects</span>
              <select value={sort} onChange={(event) => filters.set('sort', event.target.value)}>
                <option value="recent">Sort: Recently created</option>
                <option value="submissions">Sort: Most submissions</option>
                <option value="title">Sort: Title A–Z</option>
              </select>
            </label>
          </InstructorFilters>

          <div className="ad-card">
            {response.items.total === 0 ? (
              <ListState empty="No projects match these filters." />
            ) : (
              <div className="ad-table-wrap">
                <table className="ad-table gr-table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Course</th>
                      <th>Stages</th>
                      <th>Passing / Max</th>
                      <th>Completion</th>
                      <th>Submissions</th>
                      <th className="ad-actions-head">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((project) => (
                      <tr key={project.id}>
                        <td>
                          <Link to={`/instructor/projects/${project.id}`} className="pj-title">{project.title}</Link>
                        </td>
                        <td>
                          <Link to={`/instructor/courses/${project.course.id}`}>{project.course.title}</Link>
                        </td>
                        <td className="ad-nowrap">{project.total_stages} {project.total_stages === 1 ? 'stage' : 'stages'}</td>
                        <td className="ad-nowrap">{project.passing_grade} / {project.max_grade}</td>
                        <td>
                          <span className={`ad-badge ${project.is_required ? 'is-good' : 'is-plain'}`}>{project.is_required ? 'Required' : 'Optional'}</span>
                        </td>
                        <td className="ad-nowrap">
                          {count(project.submissions_count)}
                          {project.waiting_count > 0 && <small className="pj-waiting"> · {count(project.waiting_count)} to review</small>}
                        </td>
                        <td>
                          <div className="ad-actions">
                            <Link to="/instructor/grading?work=projects" className="ad-icon-button" aria-label={`View submissions of ${project.title}`} title="View submissions">
                              <AdminIcon name="eye" />
                            </Link>
                            <Link to={`/instructor/projects/${project.id}`} className="ad-icon-button" aria-label={`Edit ${project.title}`} title="Edit">
                              <AdminIcon name="edit" />
                            </Link>
                            <button type="button" className="ad-icon-button is-bad" onClick={() => setAsking(project)} aria-label={`Delete ${project.title}`} title="Delete">
                              <AdminIcon name="trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager list={response.items} noun="projects" onChange={(page) => filters.set('page', page)} />
          </div>
        </>
      )}

      {asking && (
        <Confirm
          danger
          heading="Delete this project?"
          text={
            asking.submissions_count > 0
              ? `"${asking.title}" will be removed together with the ${count(asking.submissions_count)} stage ${asking.submissions_count === 1 ? 'photo' : 'photos'} and grades students already have for it. This cannot be undone.`
              : `"${asking.title}" will be removed from "${asking.course.title}". This cannot be undone.`
          }
          action="Delete project"
          busy={remove.busy}
          onConfirm={deleteProject}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  )
}
