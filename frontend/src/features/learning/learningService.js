import api from '../../api/axios'

async function get(url) {
  const { data } = await api.get(url)
  return data
}

async function send(method, url, body) {
  const { data } = await api[method](url, body)
  return data
}

// The student routes of the backend (routes/api.php, "student" group).
export const learningService = {
  // dashboard
  myCourses: () => get('/api/student/courses'),
  certificates: () => get('/api/student/certificates'),
  certificate: (id) => get(`/api/student/certificates/${id}`),

  // enrolling (free courses)
  enroll: (courseId) => send('post', `/api/student/courses/${courseId}/enroll`),

  // buying paid courses with Stripe: startCheckout answers { url }, the Stripe page to go to.
  // Back on the site, confirmCheckout asks if it was paid and answers { courses } (now enrolled).
  startCheckout: (courseIds) => send('post', '/api/student/checkout', { course_ids: courseIds }),
  confirmCheckout: (sessionId) => send('post', '/api/student/checkout/confirm', { session_id: sessionId }),

  // course player
  outline: (courseId) => get(`/api/student/courses/${courseId}/learn`),
  lesson: (lessonId) => get(`/api/student/lessons/${lessonId}`),
  saveProgress: (lessonId, seconds) => send('put', `/api/student/lessons/${lessonId}/progress`, { last_position: seconds }),
  completeLesson: (lessonId) => send('post', `/api/student/lessons/${lessonId}/complete`),

  // AI helper of a course. messages: [{ role: 'user' | 'assistant', text }], the whole conversation.
  // Answers { reply }. The backend route does not exist yet.
  askCoach: (courseId, lessonId, messages) => send('post', `/api/student/courses/${courseId}/chat`, { lesson_id: lessonId, messages }),

  // quizzes
  quizzes: (courseId) => get(`/api/student/courses/${courseId}/quizzes`),
  startQuiz: (quizId) => send('post', `/api/student/quizzes/${quizId}/attempts`),
  submitQuiz: (attemptId, answers) => send('post', `/api/student/quiz-attempts/${attemptId}/submit`, { answers }),
  attempt: (attemptId) => get(`/api/student/quiz-attempts/${attemptId}`),

  // projects
  projects: (courseId) => get(`/api/student/courses/${courseId}/projects`),
  project: (projectId) => get(`/api/student/projects/${projectId}`),
  submitStage(projectId, stage, photo, description) {
    const form = new FormData()
    form.append('photo', photo)
    if (description) form.append('description', description)
    return send('post', `/api/student/projects/${projectId}/stages/${stage}`, form)
  },
  shareProject: (projectId) => send('post', `/api/student/projects/${projectId}/share`),
  unshareProject: (projectId) => send('delete', `/api/student/projects/${projectId}/share`),

  // reviews
  courseDetails: (courseId) => get(`/api/courses/${courseId}`), // public route
  review: (courseId, review) => send('post', `/api/student/courses/${courseId}/review`, review),
}

// Files saved by the backend come as a full URL or as a path on the backend.
export function fileUrl(path) {
  if (!path) return null
  if (/^https?:\/\//.test(path)) return path
  return `${api.defaults.baseURL}${path.startsWith('/') ? '' : '/'}${path}`
}

export function submissionPhotoUrl(submissionId) {
  return `${api.defaults.baseURL}/api/submissions/${submissionId}/photo`
}

// The message of a failed request, in words a student can read.
export function messageOf(error) {
  return error?.response?.data?.message || 'Something went wrong. Please try again in a moment.'
}
