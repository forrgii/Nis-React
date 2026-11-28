import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeApi } from '../api/server.js'

test('REST API: создание, фильтры, изменение, перезапуск и удаление', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'team-api-'))
  const file = join(folder, 'store.json')
  let server
  let base

  async function start() {
    server = makeApi(file).listen(0, '127.0.0.1')
    await once(server, 'listening')
    base = 'http://127.0.0.1:' + server.address().port
  }

  async function stop() {
    if (!server) return
    const current = server
    server = null
    await new Promise((resolve, reject) => current.close(error => error ? reject(error) : resolve()))
  }

  async function request(method, url, body) {
    const response = await fetch(base + url, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    return { status: response.status, data: text ? JSON.parse(text) : null }
  }

  t.after(async () => {
    await stop()
    rmSync(folder, { recursive: true, force: true })
  })
  await start()

  const users = await request('GET', '/users')
  const tasks = await request('GET', '/tasks')
  assert.equal(users.status, 200)
  assert.equal(users.data.length, 4)
  assert.equal(tasks.data.length, 8)
  assert.ok([...users.data, ...tasks.data].every(item => typeof item.id === 'string'))

  const made = await request('POST', '/tasks', { userId: 'u1', title: '  Новая работа  ', status: 'todo' })
  assert.equal(made.status, 201)
  assert.equal(made.data.title, 'Новая работа')
  const id = made.data.id
  assert.equal(typeof id, 'string')
  assert.deepEqual((await request('GET', '/tasks/' + id)).data, made.data)

  let list = await request('GET', '/tasks?userId=u1&status=todo')
  assert.ok(list.data.some(task => task.id === id))
  assert.ok(list.data.every(task => task.userId === 'u1' && task.status === 'todo'))
  const changed = await request('PATCH', '/tasks/' + id, { title: 'Переименованная работа', status: 'doing' })
  assert.equal(changed.status, 200)
  assert.equal(changed.data.title, 'Переименованная работа')
  assert.equal(changed.data.status, 'doing')
  list = await request('GET', '/tasks?userId=u1&status=todo')
  assert.ok(!list.data.some(task => task.id === id))
  assert.ok((await request('GET', '/tasks?userId=u1&status=doing')).data.some(task => task.id === id))

  await stop()
  await start()
  assert.deepEqual((await request('GET', '/tasks/' + id)).data, changed.data)
  const disk = JSON.parse(readFileSync(file, 'utf8'))
  disk.tasks.find(task => task.id === id).title = 'Записано отдельно'
  writeFileSync(file, JSON.stringify(disk))
  assert.equal((await request('GET', '/tasks/' + id)).data.title, 'Записано отдельно')

  assert.equal((await request('DELETE', '/tasks/' + id)).status, 204)
  await stop()
  await start()
  assert.equal((await request('GET', '/tasks/' + id)).status, 404)

  for (const body of [
    { userId: 'u1', title: '   ', status: 'todo' },
    { userId: 'unknown', title: 'Работа', status: 'todo' },
    { userId: 'u1', title: 'Работа', status: 'wrong' },
  ]) assert.equal((await request('POST', '/tasks', body)).status, 400)
  assert.equal((await request('PATCH', '/tasks/t1', { title: '' })).status, 400)
  assert.equal((await request('PATCH', '/tasks/t1', { status: 'wrong' })).status, 400)
  assert.equal((await request('GET', '/tasks?status=wrong')).status, 400)
  assert.equal((await request('GET', '/tasks?userId=unknown')).status, 404)
  assert.equal((await request('PATCH', '/tasks/unknown', { title: 'Работа' })).status, 404)
  assert.equal((await request('DELETE', '/tasks/unknown')).status, 404)

  const invalid = await fetch(base + '/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{broken' })
  assert.equal(invalid.status, 400)
  assert.equal(typeof (await invalid.json()).message, 'string')
  assert.equal((await request('GET', '/tasks')).data.length, 8)
})
