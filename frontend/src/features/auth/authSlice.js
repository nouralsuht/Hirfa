import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { authService } from './authService'
import { destinationFor } from './authSelectors'

const failure = (error) => {
  const status = error.response?.status
  const messages = {
    401: 'Your session has ended. Please sign in again.',
    403: error.response?.data?.message || 'Access is restricted.',
    419: 'The security token expired. Please try again.',
    422: 'Please check your details and try again.',
    429: 'Too many attempts. Please wait and try again.',
  }
  return {
    status: status || 0,
    message: messages[status] || (status ? 'The server could not complete the request.' : 'Could not connect to the server.'),
    validationErrors: error.response?.data?.errors || {},
  }
}

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try { return await authService.login(credentials) }
  catch (error) { return rejectWithValue(failure(error)) }
})

export const register = createAsyncThunk('auth/register', async (details, { rejectWithValue }) => {
  try { return await authService.register(details) }
  catch (error) { return rejectWithValue(failure(error)) }
})

export const fetchCurrentUser = createAsyncThunk('auth/currentUser', async (_, { rejectWithValue }) => {
  try { return await authService.currentUser() }
  catch (error) { return rejectWithValue(failure(error)) }
})

export const logout = createAsyncThunk('auth/logout', async (_, { rejectWithValue }) => {
  try { await authService.logout() }
  catch (error) {
    if (error.response?.status !== 401) return rejectWithValue(failure(error))
  }
})

const initialState = {
  user: null, redirectTo: null, isInitialized: false, isLoading: false,
  error: null, initializationError: null, validationErrors: {}, requestId: null,
}

const authSlice = createSlice({
  name: 'auth', initialState,
  reducers: {
    clearAuthError(state) { state.error = null; state.validationErrors = {} },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state, action) => {
        state.requestId = action.meta.requestId
        state.isLoading = true
        state.error = null
        state.initializationError = null
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        // A slow session response must not overwrite a newer sign-in attempt.
        if (state.requestId !== action.meta.requestId) return
        state.user = action.payload.user
        state.redirectTo = destinationFor(action.payload.user)
        state.isInitialized = true
        state.isLoading = false
        state.error = null
        state.initializationError = null
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        if (action.payload?.status === 401) {
          state.user = null
          state.redirectTo = null
        } else {
          state.initializationError = action.payload?.message
        }
        state.isInitialized = true
        state.isLoading = false
      })
      .addCase(login.pending, (state, action) => {
        state.requestId = action.meta.requestId
        state.isLoading = true
        state.error = null
        state.validationErrors = {}
      })
      .addCase(login.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.user = action.payload.user
        state.redirectTo = destinationFor(action.payload.user)
        state.isInitialized = true
        state.isLoading = false
      })
      .addCase(login.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.error = action.payload?.message
        state.validationErrors = action.payload?.validationErrors || {}
        state.isLoading = false
      })
      .addCase(register.pending, (state, action) => {
        state.requestId = action.meta.requestId
        state.isLoading = true
        state.error = null
        state.validationErrors = {}
      })
      .addCase(register.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.user = action.payload.user
        state.redirectTo = destinationFor(action.payload.user)
        state.isInitialized = true
        state.isLoading = false
      })
      .addCase(register.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.error = action.payload?.message
        state.validationErrors = action.payload?.validationErrors || {}
        state.isLoading = false
      })
      .addCase(logout.pending, (state, action) => {
        state.requestId = action.meta.requestId
        state.isLoading = true
        state.error = null
      })
      .addCase(logout.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        Object.assign(state, initialState, { isInitialized: true })
      })
      .addCase(logout.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.isLoading = false
        state.error = action.payload?.message
      })
  },
})

export const { clearAuthError } = authSlice.actions
export default authSlice.reducer
