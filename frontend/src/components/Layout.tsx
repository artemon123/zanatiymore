import { Link, NavLink, useNavigate } from 'react-router-dom'
import { MapPin, ChevronDown, Plus } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <div className="brand-mark">✳</div>
          <span>
            занятия<span className="brand-dot">.</span>
          </span>
        </Link>
        <div className="location">
          <MapPin size={16} />
          <span>Санкт-Петербург</span>
          <ChevronDown size={14} />
        </div>
        <div className="top-actions">
          <Link to="/organizer" className="text-button">
            Для организаторов
          </Link>
          {user ? (
            <>
              <Link to="/profile" className="text-button">
                {user.firstName || user.email}
              </Link>
              <button className="login" onClick={onLogout}>
                Выйти
              </button>
            </>
          ) : (
            <Link to="/login" className="login">
              Войти
            </Link>
          )}
        </div>
      </header>

      <main>{children}</main>

      <nav className="mobile-nav">
        <NavLink to="/" className={({ isActive }) => (isActive ? 'nav-active' : '')}>
          ⌕<span>Поиск</span>
        </NavLink>
        <NavLink to="/favorites" className={({ isActive }) => (isActive ? 'nav-active' : '')}>
          ♡<span>Избранное</span>
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => (isActive ? 'nav-active' : '')}>
          ☻<span>Профиль</span>
        </NavLink>
      </nav>
    </div>
  )
}

export function AddActivityButton() {
  return (
    <Link to="/organizer/activities/new" className="organizer">
      <Plus size={17} /> Добавить занятие
    </Link>
  )
}
