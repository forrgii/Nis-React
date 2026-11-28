import { createSelector, createSlice } from '@reduxjs/toolkit'
import { getPeople } from './people.js'

function savedIds() {
  try {
    const value = JSON.parse(localStorage.getItem('plan-favorites'))
    return Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string' && id.trim()))] : []
  } catch {
    return []
  }
}

const favorites = createSlice({
  name: 'favorites',
  initialState: { favoriteUserIds: savedIds() },
  reducers: {
    toggleFavorite(state, { payload: id }) {
      if (typeof id !== 'string' || !id.trim()) return
      const ids = state.favoriteUserIds
      state.favoriteUserIds = ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id]
    },
  },
})

export const { toggleFavorite } = favorites.actions
export const favoritesReducer = favorites.reducer
export const getFavoriteIds = state => state.ui.favoriteUserIds
export const getFavorites = createSelector([getPeople, getFavoriteIds], (users, ids) => users.filter(user => ids.includes(user.id)))
export const getFavoriteTotal = createSelector([getFavoriteIds], ids => ids.length)
