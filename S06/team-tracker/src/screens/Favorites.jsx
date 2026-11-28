import { useDispatch, useSelector } from 'react-redux'
import { getFavorites } from '../state/favorites'
import { usersRequested } from '../state/people'
import { Notice, PeopleList } from '../widgets'

export default function Favorites() {
  const dispatch = useDispatch()
  const rows = useSelector(getFavorites)
  const { status, error } = useSelector(state => state.users)
  return <>
    <h2>Сохранённые участники</h2>
    {(status === 'idle' || status === 'loading') && <p role="status">Получаем команду...</p>}
    {error && <Notice error={error} retry={() => dispatch(usersRequested())} />}
    {status === 'succeeded' && !rows.length && <p className="box">Здесь появятся сохранённые участники</p>}
    <PeopleList rows={rows} />
  </>
}
