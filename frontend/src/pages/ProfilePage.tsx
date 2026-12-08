import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { bookingsApi, favoritesApi } from '../api/endpoints'
import type { ActivityListItem, BookingResponse } from '../api/types'
import ActivityCard from '../components/ActivityCard'
import { Empty, Spinner } from '../components/State'
import { useAuth } from '../auth/AuthContext'

export default function ProfilePage() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [favorites, setFavorites] = useState<ActivityListItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([bookingsApi.mine(), favoritesApi.list()])
      .then(([b, f]) => {
        setBookings(b)
        setFavorites(f)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function cancel(id: number) {
    await bookingsApi.cancel(id)
    setBookings((list) => list.map((b) => (b.id === id ? { ...b, status: 'CANCELLED' } : b)))
  }

  const statusLabel: Record<string, string> = {
    PENDING: 'Ожидает',
    CONFIRMED: 'Подтверждена',
    CANCELLED: 'Отменена',
    COMPLETED: 'Завершена',
  }

  if (loading) return <Spinner />

  return (
    <div className="profile-page">
      <h1>Профиль</h1>
      {user && (
        <div className="profile-info">
          <div>
            {user.firstName || user.lastName
              ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim()
              : 'Пользователь'}
          </div>
          <div className="muted">{user.email}</div>
          <div className="muted">Роль: {user.role}</div>
        </div>
      )}

      <h2 className="section-title">Мои записи</h2>
      {bookings.length === 0 ? (
        <Empty text="Записей пока нет" />
      ) : (
        <div className="bookings-list">
          {bookings.map((b) => (
            <div key={b.id} className="booking-row">
              <div className="booking-info">
                <Link to={`/activities/${b.activityId}`} className="booking-title">
                  {b.activityTitle}
                </Link>
                <div className="muted">
                  {b.scheduleStartTime ? `Начало: ${b.scheduleStartTime}` : 'Без конкретного слота'} ·{' '}
                  {statusLabel[b.status] ?? b.status}
                </div>
              </div>
              {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                <button className="btn-secondary" onClick={() => cancel(b.id)}>
                  Отменить
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <h2 className="section-title">Избранное</h2>
      {favorites.length === 0 ? (
        <Empty text="В избранном пусто" />
      ) : (
        <div className="cards">
          {favorites.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      )}
    </div>
  )
}
