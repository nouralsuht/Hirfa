import { useEffect, useRef, useState } from 'react'
import { messageOf } from './adminService'

// Runs load() again whenever key changes, and gives back the result.
//   const list = useLoad(JSON.stringify(filters), () => adminService.users(filters))
//   list.data, list.loading, list.error, list.reload()
export function useLoad(key, load) {
  const [result, setResult] = useState({ key: null, data: null, error: '' })
  const [attempt, setAttempt] = useState(0)
  const latestLoad = useRef(load)
  const current = `${key}#${attempt}`

  useEffect(() => {
    latestLoad.current = load
  })

  useEffect(() => {
    let active = true

    latestLoad.current().then(
      (data) => {
        if (active) setResult({ key: current, data, error: '' })
      },
      (error) => {
        if (active) setResult({ key: current, data: null, error: messageOf(error, 'Could not load this page.') })
      },
    )

    return () => {
      active = false
    }
  }, [current])

  const loading = result.key !== current

  return {
    data: result.data,
    loading,
    error: loading ? '' : result.error,
    reload: () => setAttempt((value) => value + 1),
  }
}
