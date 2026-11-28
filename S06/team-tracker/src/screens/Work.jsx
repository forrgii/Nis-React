import { useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { useAddTaskMutation, useGetTasksQuery } from '../state/taskService'
import { phases } from '../settings'
import { Notice } from '../widgets'
import TaskForm from '../TaskForm'

export default function Work() {
  const person = useOutletContext()
  const [params, setParams] = useSearchParams()
  const phase = Object.hasOwn(phases, params.get('status')) ? params.get('status') : null
  const query = useGetTasksQuery({ userId: person.id, ...(phase ? { status: phase } : {}) })
  const [add, mutation] = useAddTaskMutation()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')

  function filter(value) {
    setParams(old => {
      const next = new URLSearchParams(old)
      if (value) next.set('status', value)
      else next.delete('status')
      return next
    })
  }

  async function save(fields) {
    setNote('')
    try {
      await add({ userId: person.id, ...fields }).unwrap()
      setNote('Добавлено')
      return true
    } catch { return false }
  }

  return <>
    <div className="heading"><h3>Работа участника</h3><button className="plain" onClick={query.refetch} disabled={query.isFetching}>Проверить обновления</button></div>
    <div className="filters" role="group" aria-label="Фильтр задач">
      <button aria-pressed={!phase} onClick={() => filter(null)}>Все</button>
      {Object.entries(phases).map(([value, name]) => <button key={value} aria-pressed={phase === value} onClick={() => filter(value)}>{name}</button>)}
    </div>
    {query.isFetching && <p role="status">{query.currentData ? 'Проверяем изменения...' : 'Получаем задачи...'}</p>}
    {query.error && <Notice error={query.error} retry={query.refetch} />}
    {query.currentData?.length === 0 && <p className="box">Здесь пока нет задач.</p>}
    <ul className="jobs">{query.currentData?.map(task => <li key={task.id}><Link to={'/tasks/' + task.id}>{task.title}</Link><span className={'badge ' + task.status}>{phases[task.status]}</span></li>)}</ul>
    <button className="plain" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Закрыть форму' : 'Добавить задачу'}</button>
    {open && <div className="box"><h3>Новая запись</h3><TaskForm save={save} pending={mutation.isLoading} />{mutation.error && <Notice error={mutation.error} />}{note && <p role="status">{note}</p>}</div>}
  </>
}
