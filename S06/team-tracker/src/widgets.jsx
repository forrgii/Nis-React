import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { getFavoriteIds, toggleFavorite } from './state/favorites'

export function Notice({ error, retry }) {
  const text = typeof error === 'string' ? error : error?.data?.message || 'Нет ответа от API. Проверьте, запущен ли сервер.'
  return <div role="alert" className="notice"><p>{text}</p>{retry && <button className="plain" onClick={retry}>Ещё раз</button>}</div>
}

export function Missing({ text = 'Такой страницы нет' }) {
  return <div className="box"><h2>404</h2><p>{text}</p><Link to="/users">Вернуться к участникам</Link></div>
}

export function FavoriteToggle({ id }) {
  const dispatch = useDispatch()
  const checked = useSelector(getFavoriteIds).includes(id)
  return <button className="plain" aria-pressed={checked} onClick={() => dispatch(toggleFavorite(id))}>{checked ? 'Сохранён' : 'Сохранить участника'}</button>
}

export function PeopleList({ rows }) {
  return <div className="people">
    {rows.map(person => <article className="person-row" key={person.id}>
      <div><h3><Link to={'/users/' + person.id}>{person.name}</Link></h3><small>{person.email}</small></div>
      <Link to={'/users/' + person.id + '/tasks'}>Открыть задачи</Link>
      <FavoriteToggle id={person.id} />
    </article>)}
  </div>
}
