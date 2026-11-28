import { configureStore } from '@reduxjs/toolkit'
import { peopleReducer, usersFetchMiddleware } from './people.js'
import { favoritesReducer, getFavoriteIds } from './favorites.js'
import { service } from './taskService.js'

export const store = configureStore({
  reducer: { users: peopleReducer, ui: favoritesReducer, [service.reducerPath]: service.reducer },
  middleware: defaults => defaults().concat(usersFetchMiddleware, service.middleware),
})

let previous = getFavoriteIds(store.getState())
store.subscribe(() => {
  const ids = getFavoriteIds(store.getState())
  if (ids === previous) return
  previous = ids
  try { localStorage.setItem('plan-favorites', JSON.stringify(ids)) } catch {}
})
