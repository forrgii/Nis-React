import { createSlice } from '@reduxjs/toolkit'
import { API_URL } from '../settings.js'

const people = createSlice({
  name: 'people',
  initialState: { items: [], status: 'idle', error: null, requestId: null },
  reducers: {
    usersRequested() {},
    usersLoading(state, { payload }) {
      state.status = 'loading'
      state.error = null
      state.requestId = payload.requestId
    },
    usersLoaded(state, { payload }) {
      if (state.requestId !== payload.requestId) return
      state.items = payload.items
      state.status = 'succeeded'
    },
    usersFailed(state, { payload }) {
      if (state.requestId !== payload.requestId) return
      state.status = 'failed'
      state.error = payload.message
    },
  },
})

export const { usersRequested, usersLoading, usersLoaded, usersFailed } = people.actions
export const peopleReducer = people.reducer
export const getPeople = state => state.users.items
export const getPerson = (state, id) => state.users.items.find(person => person.id === id)

async function fetchPeople(dispatch) {
  const requestId = crypto.randomUUID()
  dispatch(usersLoading({ requestId }))
  try {
    const response = await fetch(API_URL + '/users')
    if (!response.ok) throw new Error('Ошибка HTTP ' + response.status)
    const items = await response.json()
    if (!Array.isArray(items) || !items.every(item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.email === 'string')) {
      throw new Error('API вернул неверный список участников')
    }
    dispatch(usersLoaded({ requestId, items }))
  } catch (error) {
    let message = error.message || 'Не удалось загрузить участников'
    if (error instanceof TypeError) message = 'Нет связи с API. Запустите сервер и повторите запрос.'
    if (error instanceof SyntaxError) message = 'API вернул некорректный JSON'
    dispatch(usersFailed({ requestId, message }))
  }
}

export const usersFetchMiddleware = api => next => action => {
  const result = next(action)
  if (usersRequested.match(action) && api.getState().users.status !== 'loading') {
    void fetchPeople(api.dispatch)
  }
  return result
}
