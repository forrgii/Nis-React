import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useGetTaskQuery, useUpdateTaskMutation, useDeleteTaskMutation } from '../state/taskService'
import { phases } from '../settings'
import { Missing, Notice } from '../widgets'
import TaskForm from '../TaskForm'

function Editing({ task }) {
  const [update, changing] = useUpdateTaskMutation()
  const [remove, deleting] = useDeleteTaskMutation()
  const [note, setNote] = useState('')
  const navigate = useNavigate()

  async function save(fields) {
    setNote('')
    try {
      await update({ id: task.id, ...fields }).unwrap()
      setNote('Изменения записаны')
      return true
    } catch { return false }
  }

  async function erase() {
    setNote('')
    try {
      await remove({ id: task.id, userId: task.userId }).unwrap()
      navigate('/users/' + task.userId + '/tasks')
    } catch {}
  }

  return <div className="box">
    <TaskForm task={task} save={save} pending={changing.isLoading || deleting.isLoading} />
    {changing.error && <Notice error={changing.error} />}
    {note && <p role="status">{note}</p>}
    <button className="danger" onClick={erase} disabled={changing.isLoading || deleting.isLoading}>Удалить запись</button>
    {deleting.error && <Notice error={deleting.error} />}
  </div>
}

export default function Task() {
  const { taskId } = useParams()
  const query = useGetTaskQuery(taskId)
  const task = query.currentData
  if (query.error?.status === 404) return <Missing text="Задача не существует" />
  if (!task) return query.error ? <Notice error={query.error} retry={query.refetch} /> : <p>Получаем задачу...</p>

  return <>
    <div className="heading"><h2>Карточка задачи</h2><button className="plain" onClick={query.refetch} disabled={query.isFetching}>Проверить обновления</button></div>
    <div className="box"><h3>{task.title}</h3><p>На сервере: {phases[task.status]}</p><Link to={'/users/' + task.userId + '/tasks'}>Вернуться к списку</Link></div>
    {query.isFetching && <p role="status">Проверяем изменения...</p>}
    {query.error && <Notice error={query.error} retry={query.refetch} />}
    <Editing key={task.id} task={task} />
  </>
}
