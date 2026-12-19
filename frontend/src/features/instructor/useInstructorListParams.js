import { useSearchParams } from 'react-router-dom'

// Keep list filters in the URL so they survive navigation and browser refreshes.
export function useInstructorListParams() {
  const [params, setParams] = useSearchParams()

  function get(name, fallback = '') {
    return params.get(name) || fallback
  }

  function set(name, value) {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value === '' || value === null) next.delete(name)
      else next.set(name, String(value))
      if (name === 'course_id') next.delete('course')
      if (name !== 'page') next.delete('page')
      return next
    }, { replace: name === 'search' })
  }

  function clear() {
    setParams({})
  }

  return { params, get, set, clear }
}
