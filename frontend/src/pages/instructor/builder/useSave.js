import { useRef, useState } from 'react'
import { messageOf } from '../../../features/admin/adminService'

// Runs one save at a time and keeps its "busy" flag and error message.
//   const save = useSave()
//   const result = await save.run(() => instructorService.updateLesson(id, details))
//   result is null when the save failed (save.error then holds the reason).
export function useSave() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const busyRef = useRef(false)

  async function run(action) {
    if (busyRef.current) return null
    busyRef.current = true
    setBusy(true)
    setError('')
    setErrors({})
    try {
      return (await action()) ?? true
    } catch (requestError) {
      setError(messageOf(requestError, 'Could not save. Please try again.'))
      setErrors(requestError?.response?.data?.errors || {})
      return null
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return { busy, error, errors, run }
}
