import express from 'express'
import { randomUUID } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(import.meta.url)
const allowed = ['todo', 'doing', 'done']

function check(task, users) {
  if (typeof task.title !== 'string' || !task.title.trim()) return 'Введите название задачи'
  if (!users.some(user => user.id === task.userId)) return 'Участник не существует'
  if (!allowed.includes(task.status)) return 'Некорректный статус'
  return ''
}

export function makeApi(file = process.env.DATA_FILE || join(dirname(here), 'data.json')) {
  file = resolve(file)
  mkdirSync(dirname(file), { recursive: true })
  if (!existsSync(file)) copyFileSync(join(dirname(here), 'initial.json'), file)
  const read = () => JSON.parse(readFileSync(file, 'utf8'))
  const write = data => {
    writeFileSync(file + '.new', JSON.stringify(data, null, 2))
    renameSync(file + '.new', file)
  }
  const api = express()

  api.use((req, res, next) => {
    res.set({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Cache-Control': 'no-store',
    })
    if (req.method === 'OPTIONS') return res.status(204).end()
    next()
  })
  api.use(express.json())

  api.get('/users', (_req, res) => res.json(read().users))

  api.get('/tasks', (req, res) => {
    const data = read()
    const { userId, status } = req.query
    if (userId !== undefined && !data.users.some(user => user.id === userId)) return res.status(404).json({ message: 'Участник не найден' })
    if (status !== undefined && !allowed.includes(status)) return res.status(400).json({ message: 'Некорректный статус' })
    res.json(data.tasks.filter(task => (userId === undefined || task.userId === userId) && (status === undefined || task.status === status)))
  })

  api.get('/tasks/:id', (req, res) => {
    const task = read().tasks.find(task => task.id === req.params.id)
    if (!task) return res.status(404).json({ message: 'Задача не найдена' })
    res.json(task)
  })

  api.post('/tasks', (req, res) => {
    const data = read()
    const body = req.body || {}
    const task = { id: 't-' + randomUUID(), userId: body.userId, title: body.title, status: body.status === undefined ? 'todo' : body.status }
    const error = check(task, data.users)
    if (error) return res.status(400).json({ message: error })
    task.title = task.title.trim()
    data.tasks.push(task)
    write(data)
    res.status(201).json(task)
  })

  api.patch('/tasks/:id', (req, res) => {
    const data = read()
    const index = data.tasks.findIndex(task => task.id === req.params.id)
    if (index === -1) return res.status(404).json({ message: 'Задача не найдена' })
    const old = data.tasks[index]
    const body = req.body || {}
    const task = { ...old, title: body.title === undefined ? old.title : body.title, status: body.status === undefined ? old.status : body.status }
    const error = check(task, data.users)
    if (error) return res.status(400).json({ message: error })
    task.title = task.title.trim()
    data.tasks[index] = task
    write(data)
    res.json(task)
  })

  api.delete('/tasks/:id', (req, res) => {
    const data = read()
    if (!data.tasks.some(task => task.id === req.params.id)) return res.status(404).json({ message: 'Задача не найдена' })
    data.tasks = data.tasks.filter(task => task.id !== req.params.id)
    write(data)
    res.status(204).end()
  })

  api.use((_req, res) => res.status(404).json({ message: 'Такого адреса API нет' }))
  api.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Некорректный JSON' })
    console.error(error)
    res.status(500).json({ message: 'Ошибка работы с данными' })
  })
  return api
}

if (process.argv[1] && resolve(process.argv[1]) === here) {
  const port = Number(process.env.PORT || 3010)
  makeApi().listen(port, () => console.log(`API готов: http://localhost:${port}`))
}
