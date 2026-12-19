import api from '../../api/axios'

const get = (url, params) => api.get(url, { params }).then((response) => response.data)
const post = (url, body) => api.post(url, body).then((response) => response.data)
const put = (url, body) => api.put(url, body).then((response) => response.data)
const remove = (url) => api.delete(url).then((response) => response.data)

// The calls of the instructor dashboard. All of them need an approved instructor.
export const instructorService = {
  dashboard: () => get('/api/instructor/dashboard'),

  // the instructor's own account and craft profile
  profile: () => get('/api/instructor/profile'),
  updateProfile: (details) => put('/api/instructor/profile', details),

  publishCourse: (id) => post(`/api/instructor/courses/${id}/publish`),
  unpublishCourse: (id) => post(`/api/instructor/courses/${id}/unpublish`),

  // ----- course builder -----
  courses: () => get('/api/instructor/courses'),
  courseList: (params) => get('/api/instructor/courses', { ...params, paginated: 1 }),
  course: (id) => get(`/api/instructor/courses/${id}`), // with sections, lessons, materials, quizzes, projects
  createCourse: (details) => post('/api/instructor/courses', details),
  updateCourse: (id, details) => put(`/api/instructor/courses/${id}`, details),
  courseStats: (id) => get(`/api/instructor/courses/${id}/stats`), // numbers and reviews of one course
  courseStudents: (id, limit) => get(`/api/instructor/courses/${id}/students`, limit ? { limit } : undefined),
  studentList: (params) => get('/api/instructor/students', params),
  // one student in a course: progress, quiz attempts and project stages
  courseStudent: (courseId, studentId) => get(`/api/instructor/courses/${courseId}/students/${studentId}`),
  courseSubmissions: (id) => get('/api/instructor/submissions', { course_id: id }), // waiting for review
  deleteCourse: (id) => remove(`/api/instructor/courses/${id}`),

  // Sends a picture, video or PDF and gives back { url }.
  upload(file) {
    const form = new FormData()
    form.append('file', file)
    return post('/api/instructor/uploads', form)
  },

  createSection: (courseId, details) => post(`/api/instructor/courses/${courseId}/sections`, details),
  updateSection: (id, details) => put(`/api/instructor/sections/${id}`, details),
  deleteSection: (id) => remove(`/api/instructor/sections/${id}`),

  createLesson: (sectionId, details) => post(`/api/instructor/sections/${sectionId}/lessons`, details),
  reorderLessons: (sectionId, lessonIds) => put(`/api/instructor/sections/${sectionId}/lessons/order`, { lesson_ids: lessonIds }),
  updateLesson: (id, details) => put(`/api/instructor/lessons/${id}`, details),
  deleteLesson: (id) => remove(`/api/instructor/lessons/${id}`),

  createMaterial: (courseId, details) => post(`/api/instructor/courses/${courseId}/materials`, details),
  updateMaterial: (id, details) => put(`/api/instructor/materials/${id}`, details),
  deleteMaterial: (id) => remove(`/api/instructor/materials/${id}`),

  quizzes: () => get('/api/instructor/quizzes'), // of every course, with attempt numbers
  quizList: (params) => get('/api/instructor/quizzes', { ...params, paginated: 1 }),
  quiz: (id) => get(`/api/instructor/quizzes/${id}`), // with its course and questions
  createQuiz: (courseId, details) => post(`/api/instructor/courses/${courseId}/quizzes`, details),
  updateQuiz: (id, details) => put(`/api/instructor/quizzes/${id}`, details),
  deleteQuiz: (id) => remove(`/api/instructor/quizzes/${id}`),

  createQuestion: (quizId, details) => post(`/api/instructor/quizzes/${quizId}/questions`, details),
  updateQuestion: (id, details) => put(`/api/instructor/questions/${id}`, details),
  deleteQuestion: (id) => remove(`/api/instructor/questions/${id}`),

  // the AI writes a draft quiz: { topics, question_count, difficulty, question_types }
  generateQuiz: (courseId, details) => post(`/api/instructor/courses/${courseId}/quizzes/generate`, details),
  projects: () => get('/api/instructor/projects'), // of all courses, with submissions_count and waiting_count
  projectList: (params) => get('/api/instructor/projects', { ...params, paginated: 1 }),
  project: (id) => get(`/api/instructor/projects/${id}`),
  createProject: (courseId, details) => post(`/api/instructor/courses/${courseId}/projects`, details),
  updateProject: (id, details) => put(`/api/instructor/projects/${id}`, details),
  deleteProject: (id) => remove(`/api/instructor/projects/${id}`),

  // project stages that wait for a review, oldest first
  submissions: () => get('/api/instructor/submissions'),
  submission: (id) => get(`/api/instructor/submissions/${id}`),
  // review: { decision: 'approve' | 'revision', grade, feedback }
  reviewSubmission: (id, review) => post(`/api/instructor/submissions/${id}/review`, review),

  // quiz attempts with written answers that wait for grading
  quizAttempts: () => get('/api/instructor/quiz-attempts'),
  quizAttempt: (id) => get(`/api/instructor/quiz-attempts/${id}`), // with every answer and its question
  // grades: { answers: [{ id, points_earned, feedback }] }, one for every written answer
  gradeQuizAttempt: (id, grades) => post(`/api/instructor/quiz-attempts/${id}/grade`, grades),

  // one row per student in a course, with grades and waiting work
  gradebook: () => get('/api/instructor/gradebook'),
  gradebookList: (params) => get('/api/instructor/gradebook', { ...params, paginated: 1 }),
}
