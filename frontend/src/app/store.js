import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/auth/authSlice'
import catalogReducer from '../features/catalog/catalogSlice'
import learningReducer from '../features/learning/learningSlice'
import adminReducer from '../features/admin/adminSlice'
import cartReducer, { saveCartOnChange } from '../features/cart/cartSlice'

export const store = configureStore({ reducer: { auth: authReducer, catalog: catalogReducer, learning: learningReducer, admin: adminReducer, cart: cartReducer } })

saveCartOnChange(store)
