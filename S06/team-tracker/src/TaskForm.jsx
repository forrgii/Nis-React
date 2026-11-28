import { useState } from 'react'
import { phases } from './settings'

export default function TaskForm({ task, save, pending }) {
  const [values, setValues] = useState({ title: task?.title || '', status: task?.status || 'todo' })
  const [warning, setWarning] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    if (!values.title.trim()) return setWarning('Нужно название задачи')
    setWarning('')
    const ok = await save({ ...values, title: values.title.trim() })
    if (ok && !task) setValues({ title: '', status: 'todo' })
  }

  return <form onSubmit={submit}>
    <label>Что сделать<input value={values.title} onChange={event => { setValues({ ...values, title: event.target.value }); setWarning('') }} disabled={pending} /></label>
    <label>Состояние<select aria-label="Состояние" value={values.status} onChange={event => setValues({ ...values, status: event.target.value })} disabled={pending}>
      {Object.entries(phases).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select></label>
    <button disabled={pending}>{pending ? 'Подождите...' : task ? 'Записать изменения' : 'Добавить'}</button>
    {warning && <p role="alert" className="notice">{warning}</p>}
  </form>
}
