import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom'
import { getPerson, usersRequested } from '../state/people'
import { FavoriteToggle, Missing, Notice } from '../widgets'

export default function Person() {
  const { userId } = useParams()
  const dispatch = useDispatch()
  const person = useSelector(state => getPerson(state, userId))
  const { status, error } = useSelector(state => state.users)
  if (!person && (status === 'idle' || status === 'loading')) return <p>Получаем участника...</p>
  if (!person && error) return <Notice error={error} retry={() => dispatch(usersRequested())} />
  if (!person) return <Missing text="Участник не существует" />

  return <>
    <div className="person-header">
      <div className="avatar" aria-hidden="true">{person.name.split(' ').map(part => part[0]).join('')}</div>
      <div><h2>{person.name}</h2><small>{person.email}</small></div>
      <FavoriteToggle id={person.id} />
    </div>
    <nav className="tabs"><NavLink end to={'/users/' + person.id}>Сведения</NavLink><NavLink to={'/users/' + person.id + '/tasks'}>Работа</NavLink></nav>
    {status === 'loading' && <p role="status">Обновляем участника...</p>}
    {error && <Notice error={error} retry={() => dispatch(usersRequested())} />}
    <Outlet key={person.id} context={person} />
  </>
}

export function Profile() {
  const person = useOutletContext()
  return <div className="box"><h3>Контакты</h3><dl><dt>Участник</dt><dd>{person.name}</dd><dt>Почта</dt><dd>{person.email}</dd><dt>ID</dt><dd>{person.id}</dd></dl><Link to={'/users/' + person.id + '/tasks'}>Перейти к работе участника</Link></div>
}
