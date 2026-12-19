// 760 seconds -> "12:40"
export function clock(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0))
  const minutes = Math.floor(total / 60)
  return `${String(minutes).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

// 7500 seconds -> "2h 05m", 480 -> "8m"
export function duration(seconds) {
  const minutes = Math.round((seconds || 0) / 60)
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

// "https://www.youtube.com/watch?v=abc" -> "abc". Other links give null.
export function youtubeId(url = '') {
  return (url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/)?.[1] || null
}

// The backend sends dates as "2026-12-18T10:00:00.000000Z" or as "2026-12-18 10:00:00" (UTC).
export function toDate(value) {
  if (!value) return null
  const date = new Date(typeof value === 'string' && !value.includes('T') ? `${value.replace(' ', 'T')}Z` : value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function longDate(value) {
  const date = toDate(value)
  return date ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
}

export function shortDate(value) {
  const date = toDate(value)
  return date ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

export const levelNames = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

export const questionTypes = {
  multiple_choice: 'Multiple Choice',
  true_false: 'True or False',
  short_answer: 'Short Answer',
  essay: 'Essay',
}

export function isWritten(type) {
  return type === 'short_answer' || type === 'essay'
}

// 4.50 -> "4.5", 80.00 -> "80"
export function number(value) {
  return String(Math.round(Number(value) * 10) / 10)
}
