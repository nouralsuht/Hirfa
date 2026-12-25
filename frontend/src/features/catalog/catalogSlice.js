import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import { catalogService } from './catalogService'
import { sampleCategories, sampleCourses } from './sampleCatalog'

// price: '' | 'free' | 'under-20' | '20-40' | 'over-40' (JOD).  rating: '' | '3' | '4' | '4.5' (at least).
const emptyFilters = { category: '', level: '', search: '', price: '', rating: '' }

export function inPriceBand(price, band) {
  const value = Number(price) || 0
  if (band === 'free') return value === 0
  if (band === 'under-20') return value > 0 && value < 20
  if (band === '20-40') return value >= 20 && value <= 40
  if (band === 'over-40') return value > 40
  return true
}

const hasFilters = (filters) => Boolean(filters.category || filters.level || filters.search || filters.price || filters.rating)

const failure = (error) =>
  error.response ? 'The server could not load this right now.' : 'Could not connect to the server.'

export const fetchCategories = createAsyncThunk('catalog/categories', async (_, { rejectWithValue }) => {
  try { return await catalogService.categories() }
  catch (error) { return rejectWithValue(failure(error)) }
})

// Loads the courses that match the filters currently in the store.
export const fetchCourses = createAsyncThunk(
  'catalog/courses',
  async (_, { getState, rejectWithValue }) => {
    const { filters, page } = getState().catalog
    try {
      const result = await catalogService.courses(filters, page)
      return {
        items: result.data,
        total: result.total,
        lastPage: result.last_page,
        // true only for the plain first page, the one that tells us if the catalog is empty
        unfiltered: !hasFilters(filters) && page === 1,
      }
    } catch (error) {
      return rejectWithValue(failure(error))
    }
  },
  // The sample catalog is filtered in the browser, so there is nothing to fetch.
  { condition: (_, { getState }) => !getState().catalog.isSample },
)

export const fetchGallery = createAsyncThunk('catalog/gallery', async (_, { rejectWithValue }) => {
  try { return (await catalogService.gallery()).data }
  catch (error) { return rejectWithValue(failure(error)) }
})

const initialState = {
  categories: { items: [], status: 'idle' },
  // query / loadedQuery: the filters and page that are being loaded, and the ones the items belong to
  courses: { items: [], total: 0, lastPage: 1, status: 'idle', error: null, requestId: null, query: null, loadedQuery: null },
  gallery: { items: [], status: 'idle' },
  filters: emptyFilters,
  page: 1,
  // true when the backend has no published courses yet (see sampleCatalog.js)
  isSample: false,
}

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    // payload: { name: 'category' | 'level' | 'search' | 'price' | 'rating', value }
    setFilter(state, action) {
      state.filters[action.payload.name] = action.payload.value
      state.page = 1
    },
    clearFilters(state) {
      state.filters = emptyFilters
      state.page = 1
    },
    setPage(state, action) {
      state.page = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      // Loaded before: keep showing them while they are refreshed.
      .addCase(fetchCategories.pending, (state) => { if (state.categories.status !== 'succeeded') state.categories.status = 'loading' })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories.items = action.payload
        state.categories.status = 'succeeded'
      })
      .addCase(fetchCategories.rejected, (state) => { state.categories.status = 'failed' })

      .addCase(fetchCourses.pending, (state, action) => {
        state.courses.requestId = action.meta.requestId
        state.courses.query = JSON.stringify([state.filters, state.page])
        // Coming back to the same list: keep it on screen while it is refreshed.
        const same = state.courses.status === 'succeeded' && state.courses.query === state.courses.loadedQuery
        if (!same) state.courses.status = 'loading'
        state.courses.error = null
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        // Ignore a slow response if the filters changed after it was sent.
        if (state.courses.requestId !== action.meta.requestId) return
        state.courses.items = action.payload.items
        state.courses.total = action.payload.total
        state.courses.lastPage = action.payload.lastPage
        state.courses.status = 'succeeded'
        state.courses.loadedQuery = state.courses.query
        if (action.payload.unfiltered && action.payload.total === 0) state.isSample = true
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        if (state.courses.requestId !== action.meta.requestId) return
        state.courses.status = 'failed'
        state.courses.error = action.payload || 'Could not load the courses.'
      })

      .addCase(fetchGallery.pending, (state) => { state.gallery.status = 'loading' })
      .addCase(fetchGallery.fulfilled, (state, action) => {
        state.gallery.items = action.payload
        state.gallery.status = 'succeeded'
      })
      .addCase(fetchGallery.rejected, (state) => { state.gallery.status = 'failed' })
  },
})

export const { setFilter, clearFilters, setPage } = catalogSlice.actions
export default catalogSlice.reducer

// selectors
export const selectFilters = (state) => state.catalog.filters
export const selectIsSample = (state) => state.catalog.isSample
export const selectCoursesStatus = (state) => state.catalog.courses.status
export const selectCoursesTotal = (state) => state.catalog.courses.total
export const selectPage = (state) => state.catalog.page
export const selectLastPage = (state) => (state.catalog.isSample ? 1 : state.catalog.courses.lastPage)
export const selectCoursesError =(state) => state.catalog.courses.error
export const selectGallery = (state) => state.catalog.gallery.items
export const selectHasFilters = (state) => hasFilters(state.catalog.filters)

// The landing page waits for both requests before it draws the catalog,
// so real and sample content never flash one after the other.
export const selectCatalogReady = (state) => {
  const { categories, courses, isSample } = state.catalog
  const done = (status) => status === 'succeeded' || status === 'failed'
  return isSample || (done(categories.status) && done(courses.status))
}

export const selectCategories = (state) =>
  state.catalog.isSample ? sampleCategories : state.catalog.categories.items

export const selectCourses = createSelector(
  [(state) => state.catalog.courses.items, selectFilters, selectIsSample],
  (items, filters, isSample) => {
    if (!isSample) return items

    const search = filters.search.trim().toLowerCase()
    return sampleCourses.filter((course) => {
      if (filters.category && course.category.slug !== filters.category) return false
      if (filters.level && course.level !== filters.level) return false
      if (!inPriceBand(course.price, filters.price)) return false
      if (filters.rating && Number(course.reviews_avg_course_rating || 0) < Number(filters.rating)) return false
      return !search || course.title.toLowerCase().includes(search)
    })
  },
)
