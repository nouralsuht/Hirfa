import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchOutline, selectOutline } from './learningSlice'

// Loads the outline of a course into the store and returns it.
// data is null until the outline of this course has arrived.
export function useOutline(courseId) {
  const dispatch = useDispatch()
  const outline = useSelector(selectOutline)

  useEffect(() => {
    dispatch(fetchOutline(courseId))
  }, [dispatch, courseId])

  const isThisCourse = outline.courseId === String(courseId)

  return {
    data: isThisCourse ? outline.data : null,
    error: isThisCourse ? outline.error : null,
    reload: () => dispatch(fetchOutline(courseId)),
  }
}
