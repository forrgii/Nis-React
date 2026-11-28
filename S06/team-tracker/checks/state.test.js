import test from 'node:test'
import assert from 'node:assert/strict'
import { configureStore } from '@reduxjs/toolkit'
import { peopleReducer, usersFetchMiddleware, usersRequested, usersLoading, usersLoaded } from '../src/state/people.js'
import { favoritesReducer } from '../src/state/favorites.js'
import { service } from '../src/state/taskService.js'

const makeStore = () => configureStore({ reducer: { users: peopleReducer, ui: favoritesReducer, [service.reducerPath]: service.reducer }, middleware: defaults => defaults().concat(usersFetchMiddleware, service.middleware) })
async function until(check) {
  for (let i = 0; i < 100; i++) {
    if (check()) return
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  assert.fail('Ожидание результата запроса')
}

test('middleware: next, один параллельный запрос, ошибка и повтор, старый ответ', async () => {
  const value = Promise.resolve('ok')
  assert.equal(usersFetchMiddleware({})(() => value)({ type: 'other' }), value)
  const previous = globalThis.fetch
  const store = makeStore()
  let finish
  let calls = 0
  globalThis.fetch = () => { calls++; return new Promise(resolve => { finish = resolve }) }
  try {
    store.dispatch(usersRequested())
    store.dispatch(usersRequested())
    assert.equal(calls, 1)
    finish(new Response('Нет связи', { status: 503 }))
    await until(() => store.getState().users.status === 'failed')
    globalThis.fetch = async () => Response.json([{ id: 'u1', name: 'Имя', email: 'a@example.com' }])
    store.dispatch(usersRequested())
    await until(() => store.getState().users.status === 'succeeded')
    assert.equal(store.getState().users.items.length, 1)
    store.dispatch(usersLoading({ requestId: 'fresh' }))
    store.dispatch(usersLoaded({ requestId: 'old', items: [] }))
    assert.equal(store.getState().users.items.length, 1)
    assert.equal(store.getState().users.status, 'loading')
  } finally {
    store.dispatch(service.util.resetApiState())
    globalThis.fetch = previous
  }
})

test('RTK Query: смена статуса обновляет оба фильтра и детали только нужного участника', async () => {
  const previous = globalThis.fetch
  const store = makeStore()
  const counts = { u1: 0, u2: 0 }
  let tasks = [{ id: 't1', userId: 'u1', title: 'Задача', status: 'todo' }]
  let rejectUpdate = false
  globalThis.fetch = async request => {
    const url = new URL(request.url)
    if (request.method === 'PATCH') {
      if (rejectUpdate) return Response.json({ message: 'Не сохранено' }, { status: 500 })
      tasks[0] = { ...tasks[0], ...await request.json() }
      return Response.json(tasks[0])
    }
    if (url.pathname === '/tasks/t1') return Response.json(tasks[0])
    const userId = url.searchParams.get('userId')
    const status = url.searchParams.get('status')
    counts[userId]++
    return Response.json(tasks.filter(task => task.userId === userId && (!status || task.status === status)))
  }
  const queries = []
  const todo = { userId: 'u1', status: 'todo' }
  const done = { userId: 'u1', status: 'done' }
  try {
    for (const params of [todo, done, { userId: 'u2' }]) {
      const query = store.dispatch(service.endpoints.getTasks.initiate(params))
      queries.push(query)
      await query.unwrap()
    }
    const detail = store.dispatch(service.endpoints.getTask.initiate('t1'))
    queries.push(detail)
    await detail.unwrap()
    await store.dispatch(service.endpoints.updateTask.initiate({ id: 't1', title: 'Готово', status: 'done' })).unwrap()
    await until(() => service.endpoints.getTasks.select(todo)(store.getState()).data?.length === 0 && service.endpoints.getTasks.select(done)(store.getState()).data?.[0]?.status === 'done' && service.endpoints.getTask.select('t1')(store.getState()).data?.title === 'Готово')
    assert.equal(counts.u2, 1)
    assert.equal(counts.u1, 4)
    rejectUpdate = true
    await assert.rejects(store.dispatch(service.endpoints.updateTask.initiate({ id: 't1', title: 'Не записать' })).unwrap())
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(counts.u1, 4)
    assert.equal(service.endpoints.getTask.select('t1')(store.getState()).data.title, 'Готово')
  } finally {
    queries.forEach(query => query.unsubscribe())
    store.dispatch(service.util.resetApiState())
    globalThis.fetch = previous
  }
})
