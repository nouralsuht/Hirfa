import { useEffect } from 'react'

// Ask before refreshing or closing a page with unsaved form edits.
export function useUnsavedWarning(hasChanges) {
  useEffect(() => {
    if (!hasChanges) return
    function warn(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasChanges])
}
