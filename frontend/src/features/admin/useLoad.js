import { useEffect, useRef, useState } from 'react'
import { messageOf } from './adminService'
import { loadCache } from './loadCache'

// Runs load() again whenever key changes, and gives back the result.
//   const list = useLoad(JSON.stringify(filters), () => adminService.users(filters))
//   list.data, list.loading, list.error, list.reload()
// The data of a key that was loaded before is given at once (see loadCache.js),
// and replaced when the fresh data arrives.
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
        loadCache.set(key, data)
        if (active) setResult({ key: current, data, error: '' })
      },
      (error) => {
        if (active) setResult({ key: current, data: null, error: messageOf(error, 'Could not load this page.') })
      },
    )

    return () => {
      active = false
    }
    // "key" is part of "current", so the effect already runs when it changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  const loading = result.key !== current

  // While loading: what was loaded for this key before, else what is on screen now.
  const data = loading && loadCache.has(key) ? loadCache.get(key) : result.data

  return {
    data,
    loading,
    error: loading ? '' : result.error,
    reload: () => setAttempt((value) => value + 1),
  }
}
