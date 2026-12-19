import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { learningService, messageOf } from './learningService'

export const fetchMyCourses = createAsyncThunk('learning/fetchMyCourses', async (_, { rejectWithValue }) => {
  try {
    return await learningService.myCourses()
  } catch (error) {
    return rejectWithValue(messageOf(error))
  }
})

export const fetchCertificates = createAsyncThunk('learning/fetchCertificates', async (_, { rejectWithValue }) => {
  try {
    return await learningService.certificates()
  } catch (error) {
    return rejectWithValue(messageOf(error))
  }
})

// Everything the pages of one course share: its sections and lessons with the
// student's progress, its quizzes and its projects.
export const fetchOutline = createAsyncThunk('learning/fetchOutline', async (courseId, { rejectWithValue }) => {
  try {
    const [learn, quizzes, projects] = await Promise.all([
      learningService.outline(courseId),
      learningService.quizzes(courseId),
      learningService.projects(courseId),
    ])
    return { ...learn, quizzes, projects }
  } catch (error) {
    return rejectWithValue(messageOf(error))
  }
})

const initialState = {
  myCourses: { items: [], status: 'idle', error: null },
  certificates: { items: [], status: 'idle' },
  outline: { courseId: null, data: null, status: 'idle', error: null },
}

const learningSlice = createSlice({
  name: 'learning',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyCourses.pending, (state) => {
        state.myCourses.status = 'loading'
        state.myCourses.error = null
      })
      .addCase(fetchMyCourses.fulfilled, (state, action) => {
        state.myCourses.status = 'succeeded'
        state.myCourses.items = action.payload
      })
      .addCase(fetchMyCourses.rejected, (state, action) => {
        state.myCourses.status = 'failed'
        state.myCourses.error = action.payload
      })
      .addCase(fetchCertificates.fulfilled, (state, action) => {
        state.certificates.status = 'succeeded'
        state.certificates.items = action.payload
      })
      .addCase(fetchOutline.pending, (state, action) => {
        const courseId = String(action.meta.arg)
        // Keep what is on screen while the same course is loaded again.
        if (state.outline.courseId !== courseId) state.outline.data = null
        state.outline.courseId = courseId
        state.outline.status = 'loading'
        state.outline.error = null
      })
      .addCase(fetchOutline.fulfilled, (state, action) => {
        if (state.outline.courseId !== String(action.meta.arg)) return
        state.outline.status = 'succeeded'
        state.outline.data = action.payload
      })
      .addCase(fetchOutline.rejected, (state, action) => {
        if (state.outline.courseId !== String(action.meta.arg)) return
        state.outline.status = 'failed'
        state.outline.error = action.payload
      })
  },
})

export default learningSlice.reducer

export const selectMyCourses = (state) => state.learning.myCourses
export const selectCertificates = (state) => state.learning.certificates.items
export const selectOutline = (state) => state.learning.outline
