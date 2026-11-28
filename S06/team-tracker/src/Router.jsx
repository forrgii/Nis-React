import { lazy, Suspense, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { usersRequested } from './state/people'
import { getFavoriteTotal } from './state/favorites'
import People from './screens/People'
import Favorites from './screens/Favorites'
import Person, { Profile } from './screens/Person'
import Work from './screens/Work'
import { Missing } from './widgets'

const Task = lazy(() => import('./screens/Task'))

export default function Router() {
  const dispatch = useDispatch()
  const status = useSelector(state => state.users.status)
  const total = useSelector(getFavoriteTotal)
  useEffect(() => { if (status === 'idle') dispatch(usersRequested()) }, [status, dispatch])

  return <div className="app">
    <aside><h1>Планёрка</h1><p>Командные задачи</p><nav><NavLink to="/users">Все участники</NavLink><NavLink to="/favorites">Сохранённые ({total})</NavLink></nav></aside>
    <main><Routes>
      <Route path="/" element={<Navigate to="/users" replace />} />
      <Route path="/users" element={<People />} />
      <Route path="/users/:userId" element={<Person />}>
        <Route index element={<Profile />} />
        <Route path="tasks" element={<Work />} />
      </Route>
      <Route path="/tasks/:taskId" element={<Suspense fallback={<p>Открываем страницу...</p>}><Task /></Suspense>} />
      <Route path="/favorites" element={<Favorites />} />
      <Route path="*" element={<Missing />} />
    </Routes></main>
  </div>
}
