import { createSlice } from '@reduxjs/toolkit'

// The cart lives in the browser: it is kept in localStorage, so it is still
// there after a refresh and for a visitor who has not signed in yet.
const STORAGE_KEY = 'hirfa-cart'

function readSaved() {
  try {
    // Storage access can fail in restricted browsers, and older entries may contain invalid JSON.
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

// Only what the cart page shows is kept, not the whole course.
function summaryOf(course) {
  return {
    id: course.id,
    title: course.title,
    price: Number(course.price) || 0,
    thumbnail: course.thumbnail || null,
    level: course.level,
    category: course.category ? { name: course.category.name, slug: course.category.slug } : null,
    instructor: course.instructor?.name || null,
  }
}

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: readSaved() },
  reducers: {
    addToCart(state, action) {
      const course = summaryOf(action.payload)
      if (!state.items.some((item) => item.id === course.id)) state.items.push(course)
    },
    removeFromCart(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload)
    },
    clearCart(state) {
      state.items = []
    },
  },
})

export const { addToCart, removeFromCart, clearCart } = cartSlice.actions
export default cartSlice.reducer

export const selectCartItems = (state) => state.cart.items
export const selectCartCount = (state) => state.cart.items.length
export const selectCartTotal = (state) => state.cart.items.reduce((sum, item) => sum + item.price, 0)
export const selectInCart = (courseId) => (state) => state.cart.items.some((item) => String(item.id) === String(courseId))

// Called once by the store: writes the cart to localStorage whenever it changes.
export function saveCartOnChange(store) {
  let last = store.getState().cart.items

  store.subscribe(() => {
    const items = store.getState().cart.items
    if (items === last) return
    last = items
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Storage can be full or blocked; the cart then only lasts until a refresh.
    }
  })
}
