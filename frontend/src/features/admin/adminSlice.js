import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { adminService, messageOf } from './adminService'

// The numbers of the dashboard, the latest payments and the applications that
// wait for a review. The sidebar and several pages read their counts from here.
export const fetchOverview = createAsyncThunk('admin/fetchOverview', async (_, { rejectWithValue }) => {
  try {
    const [dashboard, payments, applications] = await Promise.all([
      adminService.dashboard(),
      adminService.payments(),
      adminService.applications({ status: 'pending' }),
    ])

    return {
      ...dashboard,
      recent_payments: payments.payments.data.slice(0, 5),
      pending_applications: applications.data.slice(0, 4),
    }
  } catch (error) {
    return rejectWithValue(messageOf(error, 'Could not load the dashboard.'))
  }
})

const adminSlice = createSlice({
  name: 'admin',
  initialState: { overview: null, isLoading: false, error: '' },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOverview.pending, (state) => {
        state.isLoading = true
        state.error = ''
      })
      .addCase(fetchOverview.fulfilled, (state, action) => {
        state.overview = action.payload
        state.isLoading = false
      })
      .addCase(fetchOverview.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload || 'Could not load the dashboard.'
      })
  },
})

export const selectOverview = (state) => state.admin.overview
export const selectOverviewState = (state) => state.admin
export const selectPendingCount = (state) => state.admin.overview?.instructor_applications.pending || 0

export default adminSlice.reducer
