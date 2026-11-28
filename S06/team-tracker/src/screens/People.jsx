import { useDispatch, useSelector } from 'react-redux'
import { getPeople, usersRequested } from '../state/people'
import { Notice, PeopleList } from '../widgets'

export default function People() {
  const dispatch = useDispatch()
  const rows = useSelector(getPeople)
  const { status, error } = useSelector(state => state.users)
  const reload = () => dispatch(usersRequested())
  return <>
    <div className="heading"><h2>Участники проекта</h2><button className="plain" onClick={reload} disabled={status === 'loading'}>Загрузить заново</button></div>
    {(status === 'idle' || status === 'loading') && <p role="status">{rows.length ? 'Обновляем список...' : 'Получаем команду...'}</p>}
    {error && <Notice error={error} retry={reload} />}
    {status === 'succeeded' && !rows.length && <p>В команде пока никого нет</p>}
    <PeopleList rows={rows} />
  </>
}
