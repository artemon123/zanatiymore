import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Users, Clock3, Heart } from 'lucide-react'
import { activitiesApi, bookingsApi, favoritesApi } from '../api/endpoints'
import type { ActivityDetail, ScheduleResponse } from '../api/types'
import { ErrorBox, Spinner } from '../components/State'
import { categoryColor, categoryIcon, formatAge, formatPrice } from '../utils/format'
import { useAuth } from '../auth/AuthContext'

export default function ActivityPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [activity, setActivity] = useState<ActivityDetail | null>(null)
  const [schedules, setSchedules] = useState<ScheduleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bookingMessage, setBookingMessage] = useState('')
  const [favorited, setFavorited] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    activitiesApi
      .get(Number(id))
      .then(setActivity)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
    activitiesApi.schedule(Number(id)).then(setSchedules).catch(() => {})
    if (user) {
      favoritesApi
        .list()
        .then((list) => setFavorited(list.some((a) => a.id === Number(id))))
        .catch(() => {})
    }
  }, [id, user])

  async function book(scheduleId?: number) {
    if (!activity) return
    try {
      await bookingsApi.create({ activityId: activity.id, scheduleId })
      setBookingMessage('Заявка отправлена! Организатор свяжется с вами.')
    } catch (e) {
      setBookingMessage((e as Error).message)
    }
  }

  async function toggleFavorite() {
    if (!activity) return
    try {
      if (favorited) {
        await favoritesApi.remove(activity.id)
        setFavorited(false)
      } else {
        await favoritesApi.add(activity.id)
        setFavorited(true)
      }
    } catch (e) {
      setBookingMessage((e as Error).message)
    }
  }

  if (loading) return <Spinner />
  if (error) return <ErrorBox text={error} />
  if (!activity) return <ErrorBox text="Занятие не найдено" />

  const org = {
    slug: activity.organizationSlug,
    name: activity.organizationName,
  }

  return (
    <div className="detail-page">
      <div className="detail-card">
        <div className="detail-color" style={{ background: categoryColor(activity.color) }}>
          {categoryIcon(activity)}
        </div>
        <div className="detail-main">
          <div className="detail-top">
            <span className="detail-type">{activity.type || activity.primaryCategory || 'Занятие'}</span>
            <button className="heart" onClick={toggleFavorite}>
              <Heart size={18} fill={favorited ? '#397e65' : 'none'} color={favorited ? '#397e65' : '#aab0b7'} />
            </button>
          </div>
          <h1>{activity.title}</h1>
          <div className="detail-meta">
            {activity.address && (
              <span>
                <MapPin size={14} />
                {activity.address}
              </span>
            )}
            <span>
              <Users size={14} />
              {formatAge(activity)}
            </span>
          </div>
          <div className="detail-price">{formatPrice(activity.price)}</div>
          {activity.description && <p className="detail-desc">{activity.description}</p>}

          <div className="detail-tags">
            {activity.taxonomies.map((t) => (
              <span key={t.id} className="tag">
                {t.icon ?? ''} {t.name}
              </span>
            ))}
          </div>

          <Link to={`/organizations/${org.slug}`} className="org-link">
            {org.name} →
          </Link>

          {schedules.length > 0 && (
            <div className="schedule-block">
              <h3>
                <Clock3 size={15} /> Расписание
              </h3>
              <div className="schedule-list">
                {schedules.map((s) => (
                  <div key={s.id} className="schedule-row">
                    <div className="schedule-time">
                      {s.startTime}–{s.endTime}
                    </div>
                    <div className="schedule-desc">
                      {s.type === 'ONE_TIME' ? (s.date ?? '') : 'Еженедельно'}
                    </div>
                    <div className="schedule-seats">
                      {s.seatsAvailable > 0 ? `${s.seatsAvailable} мест` : 'Нет мест'}
                    </div>
                    <button
                      className="btn-primary"
                      disabled={!user || s.seatsAvailable <= 0}
                      onClick={() => book(s.id)}
                    >
                      Записаться
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="booking-actions">
            <button className="btn-primary" disabled={!user} onClick={() => book()}>
              Оставить заявку
            </button>
            {!user && (
              <Link to="/login" className="btn-secondary">
                Войти, чтобы записаться
              </Link>
            )}
          </div>
          {bookingMessage && <div className="booking-message">{bookingMessage}</div>}
        </div>
      </div>
    </div>
  )
}
