import api from '../../api/axios'

const get = (url, params) => api.get(url, { params }).then((response) => response.data)
const post = (url, body) => api.post(url, body).then((response) => response.data)

// The calls of the instructor dashboard. All of them need an approved instructor.
export const instructorService = {
  dashboard: () => get('/api/instructor/dashboard'),

  publishCourse: (id) => post(`/api/instructor/courses/${id}/publish`),
  unpublishCourse: (id) => post(`/api/instructor/courses/${id}/unpublish`),

  // project stages that wait for a review, oldest first
  submissions: () => get('/api/instructor/submissions'),
  submission: (id) => get(`/api/instructor/submissions/${id}`),
  // review: { decision: 'approve' | 'revision', grade, feedback }
  reviewSubmission: (id, review) => post(`/api/instructor/submissions/${id}/review`, review),

  // quiz attempts with written answers that wait for grading
  quizAttempts: () => get('/api/instructor/quiz-attempts'),
}
