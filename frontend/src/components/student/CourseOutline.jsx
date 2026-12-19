import { Link } from 'react-router-dom'
import { clock, duration, number } from '../../features/learning/format'
import Icon from './Icon'

// The "Course content" column: sections with their lessons, then quizzes and projects.
// outline: what useOutline returns.  current: { type: 'lesson' | 'quiz' | 'project', id }.
export default function CourseOutline({ courseId, outline, current }) {
  const base = `/student/courses/${courseId}`
  const isCurrent = (type, id) => current?.type === type && String(current.id) === String(id)
  const { progress } = outline

  return (
    <aside className="st-outline" aria-label="Course content">
      <div className="st-outline-head">
        <h2>Course content</h2>
        <span>
          {progress.completed_lessons} / {progress.total_lessons}
        </span>
      </div>

      {outline.sections.map((section, index) => {
        const done = section.lessons.filter((lesson) => lesson.is_completed).length
        const seconds = section.lessons.reduce((sum, lesson) => sum + (lesson.duration || 0), 0)
        const holdsCurrent = section.lessons.some((lesson) => isCurrent('lesson', lesson.id))
        const holdsNext = section.lessons.some((lesson) => lesson.id === outline.resume_lesson_id)

        return (
          <details key={section.id} open={holdsCurrent || (current?.type !== 'lesson' && holdsNext)}>
            <summary>
              <span>
                <strong>
                  {index + 1}. {section.title}
                </strong>
                <small>
                  {done} / {section.lessons.length}
                  {seconds > 0 && ` · ${duration(seconds)}`}
                </small>
              </span>
              <Icon name="chevron" size={18} />
            </summary>

            <ul>
              {section.lessons.map((lesson, lessonIndex) => {
                const label = `${index + 1}.${lessonIndex + 1} ${lesson.title}`
                const time = lesson.duration > 0 && <small>{clock(lesson.duration)}</small>

                if (lesson.is_locked) {
                  return (
                    <li key={lesson.id} className="is-locked">
                      <Icon name="lock" size={18} />
                      <span>
                        {label}
                        <span className="visually-hidden"> (locked)</span>
                      </span>
                      {time}
                    </li>
                  )
                }

                const active = isCurrent('lesson', lesson.id)

                return (
                  <li key={lesson.id} className={active ? 'is-current' : undefined}>
                    <Link to={`${base}/learn/${lesson.id}`} aria-current={active ? 'page' : undefined}>
                      <Icon name={lesson.is_completed ? 'checkCircle' : active ? 'play' : 'circle'} size={18} />
                      <span>
                        {label}
                        {lesson.is_completed && <span className="visually-hidden"> (completed)</span>}
                      </span>
                      {time}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}

      {outline.quizzes.length > 0 && (
        <div className="st-outline-group">
          <h3>Quizzes</h3>
          <ul>
            {outline.quizzes.map((quiz) => {
              const active = isCurrent('quiz', quiz.id)
              const state = quiz.is_passed
                ? `Passed · ${number(quiz.best_score)}%`
                : quiz.attempts_used > 0
                  ? `${quiz.attempts_used} of ${quiz.max_attempts} attempts used`
                  : `${quiz.questions_count} questions${quiz.time_limit > 0 ? ` · ${quiz.time_limit}m` : ''}`

              return (
                <li key={quiz.id} className={active ? 'is-current' : undefined}>
                  <Link to={`${base}/quizzes/${quiz.id}`} aria-current={active ? 'page' : undefined}>
                    <Icon name={quiz.is_passed ? 'checkCircle' : 'quiz'} size={18} />
                    <span>
                      {quiz.title}
                      <em>
                        {state}
                        {!quiz.is_required && ' · optional'}
                      </em>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {outline.projects.length > 0 && (
        <div className="st-outline-group">
          <h3>Projects</h3>
          <ul>
            {outline.projects.map(({ project, stages }) => {
              const active = isCurrent('project', project.id)
              const approved = stages.filter((stage) => stage.status === 'graded').length
              const isDone = approved === stages.length

              return (
                <li key={project.id} className={active ? 'is-current' : undefined}>
                  <Link to={`${base}/projects/${project.id}`} aria-current={active ? 'page' : undefined}>
                    <Icon name={isDone ? 'checkCircle' : 'edit'} size={18} />
                    <span>
                      {project.title}
                      <em>
                        {approved} of {stages.length} stages approved
                        {!project.is_required && ' · optional'}
                      </em>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </aside>
  )
}
